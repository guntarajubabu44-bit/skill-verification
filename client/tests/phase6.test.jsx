import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import i18n from '../src/i18n/i18n.js';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';

import AIResultPanel from '../src/components/ai/AIResultPanel.jsx';
import LocalizationOverlay from '../src/components/ai/LocalizationOverlay.jsx';
import AIHistoryList from '../src/components/ai/AIHistoryList.jsx';
import ClinicianDecisionPanel from '../src/components/clinical/ClinicianDecisionPanel.jsx';
import ScreeningDetailPage from '../src/pages/screening/ScreeningDetailPage.jsx';
import AIProvenancePage from '../src/pages/public/AIProvenancePage.jsx';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
    },
  });

const renderWithProviders = (
  ui,
  { route = '/screening/demo-001', queryClient = createTestQueryClient() } = {}
) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <ToastProvider>
            <MemoryRouter initialEntries={[route]}>
              {ui}
            </MemoryRouter>
          </ToastProvider>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

// Strict list of prohibited deterministic / clinical diagnostic terms
const BANNED_PHRASES = [
  'cancer detected',
  'cancer confirmed',
  'cancer ruled out',
  'no cancer',
  'benign confirmed',
  'malignancy confirmed',
  'diagnosed with cancer',
  'cancer free',
  'stage 1',
  'stage 2',
  'stage 3',
  'stage 4',
];

describe('PHASE 6: AI-Assisted Screening UI & Regulatory Guardrails', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    i18n.changeLanguage('en');
    vi.restoreAllMocks();
  });

  // =========================================================================
  // 1. Three Distinct AI Result States & Copy Verification
  // =========================================================================
  describe('1. Three Distinct AI Result States & Copy Verification', () => {
    it('State 1: IMAGE_INSUFFICIENT renders neutral copy, explanation, and one-tap recapture button', () => {
      const handleRecapture = vi.fn();
      const insufficientResult = {
        _id: 'ai-insuf-01',
        modelName: 'quality-gate-pre-filter',
        modelVersion: '1.0.0',
        timestamp: '2026-03-18T10:00:00.000Z',
        provider: 'demo',
        state: 'IMAGE_INSUFFICIENT',
        permittedUse: 'PRELIMINARY_TRIAGE_ONLY',
        structuredFindings: {
          qualityGatePassed: false,
          qualityNotes: 'Laplacian blur variance 24.5 (< 40.0 threshold)',
        },
        localization: null,
      };

      renderWithProviders(
        <AIResultPanel
          result={insufficientResult}
          onRecapture={handleRecapture}
        />
      );

      // Verify neutral copy
      expect(screen.getByText(/^Image insufficient$/i)).toBeInTheDocument();
      expect(
        screen.getByText(/did not meet sharp quality gate thresholds for clarity or contrast/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/Laplacian blur variance 24.5 \(< 40.0 threshold\)/i)
      ).toBeInTheDocument();

      // Verify one-tap recapture action
      const recaptureBtn = screen.getByRole('button', { name: /one-tap image recapture/i });
      expect(recaptureBtn).toBeInTheDocument();
      fireEvent.click(recaptureBtn);
      expect(handleRecapture).toHaveBeenCalledTimes(1);
    });

    it('State 2: SUSPICIOUS_FOR_CLINICAL_REVIEW renders neutral copy and observed mucosal features', () => {
      const suspiciousResult = {
        _id: 'ai-susp-01',
        modelName: 'aarogya-vision-demo-v1',
        modelVersion: '1.2.0',
        timestamp: '2026-03-18T10:15:00.000Z',
        provider: 'gemini',
        state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        permittedUse: 'PRELIMINARY_TRIAGE_ONLY',
        structuredFindings: {
          qualityGatePassed: true,
          morphology: ['White leukoplakic plaque', 'Erythematous border'],
        },
        localization: null,
      };

      renderWithProviders(<AIResultPanel result={suspiciousResult} />);

      expect(
        screen.getByText(/^Suspicious finding for clinical review$/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/oral mucosal feature requiring in-person clinical examination was detected/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/White leukoplakic plaque/i)).toBeInTheDocument();
      expect(screen.getByText(/Erythematous border/i)).toBeInTheDocument();
    });

    it('State 3: NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL renders neutral copy and routine observation notice', () => {
      const noFindingResult = {
        _id: 'ai-clear-01',
        modelName: 'aarogya-vision-demo-v1',
        modelVersion: '1.0.0',
        timestamp: '2026-03-18T10:30:00.000Z',
        provider: 'demo',
        state: 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
        permittedUse: 'PRELIMINARY_TRIAGE_ONLY',
        structuredFindings: {
          qualityGatePassed: true,
        },
        localization: null,
      };

      renderWithProviders(<AIResultPanel result={noFindingResult} />);

      expect(
        screen.getByText(/^No suspicious finding identified by demonstration model$/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/no high-risk oral mucosal lesions were detected by the demonstration algorithm/i)
      ).toBeInTheDocument();
      expect(
        screen.getByText(/physical examination by a healthcare provider remains essential/i)
      ).toBeInTheDocument();
    });

    it('Persistent high-contrast banner is always visible and states NOT FOR CLINICAL USE', () => {
      const dummyResult = {
        modelName: 'aarogya-vision-demo-v1',
        modelVersion: '1.0.0',
        timestamp: '2026-03-18T10:00:00.000Z',
        provider: 'demo',
        state: 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
      };

      renderWithProviders(<AIResultPanel result={dummyResult} />);

      const disclaimer = screen.getByTestId('mandatory-clinical-disclaimer');
      expect(disclaimer).toBeInTheDocument();
      expect(disclaimer.textContent).toContain('NOT FOR CLINICAL USE');
      expect(disclaimer.textContent).toContain('AI advisory only');
      expect(disclaimer.textContent).toContain('Does not replace clinical examination');
    });

    it('Displays model provenance meta bar: model name, version, timestamp, provider, permitted use, and link to /ai/provenance', () => {
      const dummyResult = {
        modelName: 'gemini-1.5-flash-preview',
        modelVersion: '2.1.0',
        timestamp: '2026-03-18T11:20:00.000Z',
        provider: 'gemini',
        state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        permittedUse: 'PRELIMINARY_TRIAGE_ONLY',
      };

      renderWithProviders(<AIResultPanel result={dummyResult} />);

      expect(screen.getByText('gemini-1.5-flash-preview')).toBeInTheDocument();
      expect(screen.getByText('v2.1.0')).toBeInTheDocument();
      expect(screen.getByText(/^gemini$/i)).toBeInTheDocument();
      expect(screen.getByText('PRELIMINARY_TRIAGE_ONLY')).toBeInTheDocument();

      const provenanceLink = screen.getByRole('link', { name: /model provenance & limits/i });
      expect(provenanceLink).toBeInTheDocument();
      expect(provenanceLink.getAttribute('href')).toBe('/ai/provenance');
    });
  });

  // =========================================================================
  // 2. Banned Phrases Lint / Guardrail Audit (Zero-Tolerance)
  // =========================================================================
  describe('2. Banned Phrases Lint / Guardrail Audit (Zero-Tolerance)', () => {
    const statesToAudit = [
      'IMAGE_INSUFFICIENT',
      'SUSPICIOUS_FOR_CLINICAL_REVIEW',
      'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
    ];

    statesToAudit.forEach((state) => {
      it(`Strictly contains ZERO banned deterministic phrases for state ${state}`, () => {
        const { container } = renderWithProviders(
          <AIResultPanel
            result={{
              modelName: 'aarogya-vision-demo-v1',
              modelVersion: '1.0.0',
              timestamp: '2026-03-18T10:00:00.000Z',
              provider: 'demo',
              state,
              structuredFindings: {
                qualityNotes: 'Blur threshold test',
                morphology: ['Plaque'],
              },
            }}
          />
        );

        const renderedText = container.textContent.toLowerCase();

        BANNED_PHRASES.forEach((banned) => {
          expect(renderedText).not.toContain(banned.toLowerCase());
        });
      });
    });
  });

  // =========================================================================
  // 3. Localization Overlay / Heatmap Integrity
  // =========================================================================
  describe('3. Localization Overlay / Heatmap Integrity', () => {
    it('When localization data is null, overlay layer is ABSENT and displays explicit "Localization not available for this model" note', () => {
      renderWithProviders(
        <LocalizationOverlay
          imageSrc="https://placehold.co/400x300.jpg"
          localization={null}
        />
      );

      // Overlay bounding box layer MUST NOT be rendered
      expect(screen.queryByTestId('localization-layer')).not.toBeInTheDocument();
      expect(screen.queryByTestId('localization-box')).not.toBeInTheDocument();

      // Mandatory note MUST be rendered
      const notice = screen.getByTestId('no-localization-notice');
      expect(notice).toBeInTheDocument();
      expect(notice.textContent).toContain('Localization not available for this model');
    });

    it('When localization data has real bounding boxes, renders calibrated overlay layer and toggles visibility', () => {
      const realLocalization = {
        boundingBoxes: [
          {
            x: 25,
            y: 30,
            width: 45,
            height: 35,
            label: 'Suspected Leukoplakic Plaque',
            confidence: 0.88,
          },
        ],
      };

      renderWithProviders(
        <LocalizationOverlay
          imageSrc="https://placehold.co/400x300.jpg"
          localization={realLocalization}
        />
      );

      // Bounding box layer MUST be rendered
      expect(screen.getByTestId('localization-layer')).toBeInTheDocument();
      const box = screen.getByTestId('localization-box');
      expect(box).toBeInTheDocument();
      expect(box.style.left).toBe('25%');
      expect(box.style.top).toBe('30%');
      expect(box.style.width).toBe('45%');
      expect(box.style.height).toBe('35%');

      // "Localization not available" note MUST NOT be shown
      expect(screen.queryByTestId('no-localization-notice')).not.toBeInTheDocument();

      // Toggle overlay button
      const toggleBtn = screen.getByRole('button', { name: /hide box/i });
      fireEvent.click(toggleBtn);

      // Box should now be hidden
      expect(screen.queryByTestId('localization-layer')).not.toBeInTheDocument();
    });
  });

  // =========================================================================
  // 4. AI Output History List (Append-Only Ordering)
  // =========================================================================
  describe('4. AI Output History List (Append-Only Ordering)', () => {
    it('Renders history in reverse chronological order (newest first) with latency and version tags', () => {
      const historyMock = [
        {
          _id: 'run-3',
          modelName: 'aarogya-vision-demo-v1',
          modelVersion: '1.2.0',
          timestamp: '2026-03-18T10:45:00.000Z',
          state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
          provenance: { inferenceLatencyMs: 310 },
        },
        {
          _id: 'run-2',
          modelName: 'aarogya-vision-demo-v1',
          modelVersion: '1.1.0',
          timestamp: '2026-03-18T10:20:00.000Z',
          state: 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
          provenance: { inferenceLatencyMs: 285 },
        },
        {
          _id: 'run-1',
          modelName: 'quality-gate-pre-filter',
          modelVersion: '1.0.0',
          timestamp: '2026-03-18T10:05:00.000Z',
          state: 'IMAGE_INSUFFICIENT',
          provenance: { inferenceLatencyMs: 14 },
        },
      ];

      renderWithProviders(<AIHistoryList history={historyMock} />);

      expect(screen.getByText('3 Run(s) Logged')).toBeInTheDocument();

      // Verify sequence labels #3, #2, #1
      expect(screen.getByText('#3')).toBeInTheDocument();
      expect(screen.getByText('#2')).toBeInTheDocument();
      expect(screen.getByText('#1')).toBeInTheDocument();

      // Verify version tags
      expect(screen.getByText(/v1.2.0/i)).toBeInTheDocument();
      expect(screen.getByText(/v1.1.0/i)).toBeInTheDocument();
      expect(screen.getByText(/v1.0.0/i)).toBeInTheDocument();

      // Verify latencies
      expect(screen.getByText(/Latency: 310ms/i)).toBeInTheDocument();
      expect(screen.getByText(/Latency: 285ms/i)).toBeInTheDocument();
    });

    it('Clicking a historical run item triggers onSelectRun callback', () => {
      const handleSelect = vi.fn();
      const historyMock = [
        {
          _id: 'run-10',
          modelName: 'aarogya-vision-demo-v1',
          timestamp: '2026-03-18T10:00:00.000Z',
          state: 'IMAGE_INSUFFICIENT',
        },
      ];

      renderWithProviders(
        <AIHistoryList history={historyMock} onSelectRun={handleSelect} />
      );

      const item = screen.getByText(/aarogya-vision-demo-v1/i);
      fireEvent.click(item);

      expect(handleSelect).toHaveBeenCalledWith(historyMock[0]);
    });
  });

  // =========================================================================
  // 5. Visual Separation: Clinician Decision vs AI Advisory
  // =========================================================================
  describe('5. Visual Separation: Clinician Decision vs AI Advisory', () => {
    it('Clinician decision panel is visually separated with distinct styling and clinician credentials', () => {
      const clinicianMock = {
        doctorName: 'Dr. V. S. Ramana, MBBS, MD',
        designation: 'Medical Officer (In-Charge)',
        registrationNumber: 'APMC/2018/48921',
        facility: 'PHC G. Madugula',
        signedAt: '2026-03-18T11:45:00.000Z',
        clinicalConclusion: 'Homogeneous leukoplakic lesion on right buccal mucosa.',
        recommendedAction: 'Order 4mm Punch Biopsy and KGH referral.',
        patientInstructions: 'Immediate tobacco cessation.',
      };

      renderWithProviders(<ClinicianDecisionPanel decision={clinicianMock} />);

      const panel = screen.getByTestId('clinician-decision-panel');
      expect(panel).toBeInTheDocument();

      // Must be clearly labeled "Clinician decision"
      expect(screen.getByText(/Clinician decision/i)).toBeInTheDocument();
      expect(screen.getByText(/Clinically Signed & Verified/i)).toBeInTheDocument();

      // Displays verified physician credentials
      expect(screen.getByText('Dr. V. S. Ramana, MBBS, MD')).toBeInTheDocument();
      expect(screen.getByText(/APMC\/2018\/48921/i)).toBeInTheDocument();
      expect(screen.getByText(/Order 4mm Punch Biopsy and KGH referral/i)).toBeInTheDocument();
    });
  });

  // =========================================================================
  // 6. Screening Detail Page Full Integration
  // =========================================================================
  describe('6. Screening Detail Page Full Integration', () => {
    it('Renders patient profile, AI advisory panel, AI history log, and separate clinician decision panel', () => {
      renderWithProviders(<ScreeningDetailPage />, { route: '/screening/demo-001' });

      // Patient Header
      expect(screen.getByText(/Screening Review: Korra Devudu/i)).toBeInTheDocument();
      expect(screen.getByText(/AD-GMAD-2026-0042/i)).toBeInTheDocument();

      // AI Advisory Panel
      expect(screen.getByTestId('ai-result-panel')).toBeInTheDocument();
      expect(screen.getAllByText(/AI advisory/i).length).toBeGreaterThan(0);

      // Clinician Decision Panel
      expect(screen.getByTestId('clinician-decision-panel')).toBeInTheDocument();
      expect(screen.getByText(/Clinician decision/i)).toBeInTheDocument();

      // Audit Log
      expect(screen.getByText(/Append-Only AI Inference Audit Log/i)).toBeInTheDocument();
    });
  });

  // =========================================================================
  // 7. AI Model Provenance & Limitations Page (/ai/provenance)
  // =========================================================================
  describe('7. AI Model Provenance & Limitations Page (/ai/provenance)', () => {
    it('Renders statutory disclaimer, quality gate thresholds, prohibited phrases filter, and clinical caveats', () => {
      renderWithProviders(<AIProvenancePage />, { route: '/ai/provenance' });

      expect(
        screen.getByText(/AI Model Provenance & Regulatory Limitations/i)
      ).toBeInTheDocument();

      // Intended use & statutory notice
      expect(
        screen.getByText(/STATUTORY DISCLAIMER & INTENDED USE NOTICE/i)
      ).toBeInTheDocument();

      // Quality gate thresholds
      expect(
        screen.getByText(/Pre-Inference Clinical Image Quality Gate/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/Var ≥ 40/i)).toBeInTheDocument();
      expect(screen.getByText(/Lum ≥ 45 \/ 255/i)).toBeInTheDocument();

      // Prohibited diagnostic phrases
      expect(
        screen.getByText(/Prohibited Diagnostic Language Filter/i)
      ).toBeInTheDocument();
      expect(screen.getByText(/"cancer detected"/i)).toBeInTheDocument();
      expect(screen.getByText(/"cancer ruled out"/i)).toBeInTheDocument();
    });
  });
});
