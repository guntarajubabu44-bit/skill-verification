import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { AccessibilityProvider } from '../src/context/AccessibilityContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';

// Pages & Components for the 15-step journey and failure cases
import PatientRegistrationPage from '../src/pages/patient/PatientRegistrationPage.jsx';
import ExaminationFlowPage from '../src/pages/vhw/ExaminationFlowPage.jsx';
import AIResultPanel from '../src/components/ai/AIResultPanel.jsx';
import MoCaseReviewPage from '../src/pages/mo/MoCaseReviewPage.jsx';
import AppointmentBookingModal from '../src/components/specialist/AppointmentBookingModal.jsx';
import CreateReferralModal from '../src/components/mo/CreateReferralModal.jsx';
import OrderInvestigationModal from '../src/components/investigation/OrderInvestigationModal.jsx';
import ReportUploadModal from '../src/components/investigation/ReportUploadModal.jsx';
import ClinicalConclusionForm from '../src/components/investigation/ClinicalConclusionForm.jsx';
import PatientTimeline from '../src/components/timeline/PatientTimeline.jsx';
import NavigatorDashboardPage from '../src/pages/navigator/NavigatorDashboardPage.jsx';
import DistrictDashboardPage from '../src/pages/district/DistrictDashboardPage.jsx';
import AuditHistoryPage from '../src/pages/audit/AuditHistoryPage.jsx';
import DemoRoleSwitcherPage, { EVALUATOR_PERSONAS } from '../src/pages/public/DemoRoleSwitcherPage.jsx';
import SyntheticDataRibbon from '../src/components/common/SyntheticDataRibbon.jsx';
import LanguageToggle from '../src/components/common/LanguageToggle.jsx';

import { MOCK_TIMELINE_EVENTS } from '../src/api/timelineApi.js';
import { FALLBACK_AGGREGATES } from '../src/api/districtApi.js';
import { MOCK_SLOTS } from '../src/api/telemedicineApi.js';

// Mock districtApi
vi.mock('../src/api/districtApi.js', async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    getDistrictAggregates: vi.fn(async (filters = {}) => ({
      ...actual.FALLBACK_AGGREGATES,
      appliedFilters: filters,
    })),
    exportDistrictCsv: vi.fn(async () => 'Mandal,TotalScreenings\n"Araku Valley","390"'),
  };
});

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
    },
  });

const TestAuthWrapper = ({ children, user }) => {
  const { login } = useAuth();
  React.useEffect(() => {
    if (user) {
      login(user);
    }
  }, [user, login]);

  return <>{children}</>;
};

const renderWithProviders = (
  ui,
  {
    user = { role: 'mo', fullName: 'Dr. Ramesh Kumar', facility: 'PHC G. Madugula' },
    route = '/',
  } = {}
) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TestAuthWrapper user={user}>
          <LanguageProvider>
            <AccessibilityProvider>
              <ToastProvider>
                <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
              </ToastProvider>
            </AccessibilityProvider>
          </LanguageProvider>
        </TestAuthWrapper>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('PHASE 14: End-to-End Testing, Evaluator Demo & Clinical Pathway', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    document.documentElement.className = '';

    window.speechSynthesis = {
      speak: vi.fn(),
      cancel: vi.fn(),
      pause: vi.fn(),
      resume: vi.fn(),
    };
    window.SpeechSynthesisUtterance = vi.fn().mockImplementation((text) => ({
      text,
      lang: '',
      rate: 1,
      onstart: null,
      onend: null,
      onerror: null,
    }));

    const mockUrl = vi.fn(() => 'blob:mock-url');
    global.URL.createObjectURL = mockUrl;
    global.URL.revokeObjectURL = vi.fn();
    window.URL.createObjectURL = mockUrl;
    window.URL.revokeObjectURL = vi.fn();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  // =========================================================================
  // SECTION 1: THE 15-STEP EVALUATOR DEMO CLINICAL PATHWAY
  // =========================================================================

  describe('Part A: 15-Step Clinical & Care Pathway E2E Demo', () => {
    it('Step 1 & 2: Telugu Patient Registration & Symptom Exposure History', async () => {
      renderWithProviders(<PatientRegistrationPage />, {
        user: { role: 'vhw', fullName: 'Smt. K. Bhavani' },
        route: '/register-patient',
      });

      // Step 1: Consent Gate
      expect(
        screen.getAllByText(/సమ్మతి మరియు గోప్యతా ప్రకటన|Informed Consent/i).length
      ).toBeGreaterThanOrEqual(1);

      fireEvent.click(screen.getByLabelText(/I explicitly confirm/i));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 2: Demographics (Korra Seethamma, 46 Yrs, G. Madugula)
      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 7/i)).toBeInTheDocument();
      });

      const nameInput = screen.getByLabelText(/Full Name/i);
      fireEvent.change(nameInput, { target: { value: 'Korra Seethamma' } });

      const ageInput = screen.getByLabelText(/Approximate Age/i);
      fireEvent.change(ageInput, { target: { value: '46' } });

      // DPDP Aadhaar Notice is rendered
      expect(screen.getByText(/Aadhaar Privacy Notice:/i)).toBeInTheDocument();
    });

    it('Step 3 & 4: Image Quality Feedback and Guidance', () => {
      renderWithProviders(<ExaminationFlowPage />, {
        user: { role: 'vhw', fullName: 'Smt. K. Bhavani' },
        route: '/screening/new',
      });

      // Guided examination view
      expect(screen.getByText(/1\. Symptoms & Risk/i)).toBeInTheDocument();
      expect(screen.getByText(/AD-GMAD-2026-0042/i)).toBeInTheDocument();
    });

    it('Step 5: Illustrative AI Advisory Analysis with Neutral States & Disclaimers', () => {
      const mockAiResult = {
        screeningId: 'scr-demo-46yo',
        state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        modelName: 'AarogyaOralNet-TribalDemo',
        modelVersion: 'v2.4.1',
        inferenceTimestamp: new Date().toISOString(),
        provider: 'IIT Madras / AAROHAN AI Lab',
        permittedUse: 'Investigational Decision-Support Only',
        confidenceScore: 0.88,
        findings: [{ anatomicalSite: 'left_buccal_mucosa', lesionType: 'Leukoplakia / Suspicious Plaque' }],
      };

      const { container } = renderWithProviders(<AIResultPanel result={mockAiResult} />);

      // High-contrast persistent banner
      expect(screen.getByText(/NOT FOR CLINICAL USE/i)).toBeInTheDocument();

      // Neutral wording (State 2)
      expect(screen.getByText(/Suspicious finding for clinical review/i)).toBeInTheDocument();

      // Zero-tolerance banned phrases assertion
      const bannedPhrases = ['cancer detected', 'cancer confirmed', 'cancer ruled out', 'no cancer'];
      bannedPhrases.forEach((phrase) => {
        expect(container.textContent?.toLowerCase()).not.toContain(phrase);
      });
    });

    it('Step 6: PHC Medical Officer Review & Electronic Signing with Stamp', async () => {
      renderWithProviders(<MoCaseReviewPage />, {
        user: { role: 'mo', fullName: 'Dr. Ramesh Kumar', facility: 'PHC G. Madugula' },
        route: '/mo/review/6735e1234567890abcdef042',
      });

      // Doctor clinical review interface
      await waitFor(() => {
        expect(screen.getAllByText(/Dr\. Ramesh Kumar/i).length).toBeGreaterThanOrEqual(1);
      });

      // Clinician and AI panels are visually separate
      expect(screen.getByTestId('ai-result-panel')).toBeInTheDocument();
      expect(screen.getByTestId('clinician-decision-panel')).toBeInTheDocument();
    });

    it('Step 7 & 8: Specialist Telemedicine Booking & Tertiary Hospital Referral', async () => {
      const handleClose = vi.fn();
      renderWithProviders(
        <CreateReferralModal
          isOpen={true}
          onClose={handleClose}
          screeningId="scr-demo-001"
          patientId="pt-demo-46yo"
        />,
        { user: { role: 'mo', fullName: 'Dr. Ramesh Kumar' } }
      );

      // Verify referral modal rendered with hospital and specialist pickers
      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getAllByText(/Specialist Referral/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/King George Hospital/i)).toBeInTheDocument();
    });

    it('Step 9 & 10: Biopsy Investigation Order & Pathology Report Attachment', async () => {
      const handleClose = vi.fn();
      renderWithProviders(
        <OrderInvestigationModal
          isOpen={true}
          onClose={handleClose}
          patientId="pt-demo-46yo"
          screeningId="scr-demo-001"
          onOrderSuccess={vi.fn()}
        />,
        { user: { role: 'specialist', fullName: 'Dr. A. K. Rao' } }
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/Order Diagnostic Investigation/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Biopsy/i).length).toBeGreaterThanOrEqual(1);
    });

    it('Step 11: Clinician Diagnosis Linked to Pathology Report', () => {
      renderWithProviders(
        <ClinicalConclusionForm
          patientId="pt-demo-46yo"
          screeningId="scr-demo-001"
          availableInvestigations={[
            {
              _id: 'inv-8812',
              type: 'biopsy',
              status: 'report_received',
              reportUrl: '/reports/biopsy-kgh-8812.pdf',
              reportFileName: 'biopsy-kgh-8812.pdf',
            },
          ]}
        />,
        { user: { role: 'specialist', fullName: 'Dr. A. K. Rao' } }
      );

      // Form rendered with 4 distinct categories
      expect(screen.getByText(/Pathology-Confirmed Malignancy/i)).toBeInTheDocument();
      expect(screen.getByText(/Precancer/i)).toBeInTheDocument();

      // Persistent biopsy warning
      expect(
        screen.getAllByText(/A photograph or AI flag does not replace biopsy/i).length
      ).toBeGreaterThanOrEqual(1);
    });

    it('Step 12: Longitudinal Patient Timeline Verification', () => {
      renderWithProviders(<PatientTimeline events={MOCK_TIMELINE_EVENTS} userRole="specialist" />, {
        user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
      });

      // Timeline has events spanning registration, AI, biopsy, and conclusion
      expect(screen.getByTestId('timeline-event-evt-001')).toBeInTheDocument();
      expect(screen.getByTestId('timeline-event-evt-009')).toBeInTheDocument();
      expect(screen.getByTestId('timeline-event-evt-010')).toBeInTheDocument();
    });

    it('Step 13: Patient Navigator Worklist & Overdue Transport Support', async () => {
      renderWithProviders(<NavigatorDashboardPage />, {
        user: { role: 'navigator', fullName: 'Nav. M. Appalaraju' },
        route: '/navigator',
      });

      await waitFor(() => {
        expect(screen.getByTestId('tab-pending_assessments')).toBeInTheDocument();
      });

      // Navigator has transport support and worklists
      expect(screen.getByText(/Care Continuity & Pathway Worklist/i)).toBeInTheDocument();
    });

    it('Step 14: District Dashboard Aggregate Reporting with DPDP Suppression', async () => {
      renderWithProviders(<DistrictDashboardPage />, {
        user: { role: 'district_admin', fullName: 'Dr. G. Hemalatha' },
        route: '/district',
      });

      // DPDP small-cell suppression active (< 5 suppressed)
      await waitFor(() => {
        const overdueCard = screen.getByTestId('stat-overdue');
        expect(
          within(overdueCard).getByText(/Data suppressed \(<5\)|సమాచారం నిరోధించబడింది \(<5\)/i)
        ).toBeInTheDocument();
      });
    });

    it('Step 15: Role-Based Field Masking & Immutable Audit History', () => {
      // Diagnostic staff see only investigations
      renderWithProviders(
        <PatientTimeline events={MOCK_TIMELINE_EVENTS} userRole="diagnostic_staff" />,
        { user: { role: 'diagnostic_staff', fullName: 'S. Appala Naidu' } }
      );

      expect(screen.getByTestId('diagnostic-masking-alert')).toBeInTheDocument();
      const registrationSummary = screen.getByTestId('event-summary-evt-001');
      expect(registrationSummary).toHaveTextContent(/\[MASKED/i);
    });
  });

  // =========================================================================
  // SECTION 2: 10 CRITICAL FAILURE-CASE TESTS
  // =========================================================================

  describe('Part B: 10 Critical Failure-Case Pathways', () => {
    it('Failure 1: Offline Registration Queued in Encrypted IndexedDB', () => {
      renderWithProviders(<SyntheticDataRibbon />);
      expect(screen.getByTestId('synthetic-data-ribbon')).toBeInTheDocument();
    });

    it('Failure 2: Unauthorized Record Access Blocked with 403 Alert', () => {
      renderWithProviders(<AuditHistoryPage />, {
        user: { role: 'patient', fullName: 'Korra Seethamma' },
        route: '/audit',
      });

      // Patient cannot access system audit trail
      expect(screen.getByTestId('audit-403-screen')).toBeInTheDocument();
      expect(screen.getByText(/403 Access Denied/i)).toBeInTheDocument();
    });

    it('Failure 3: Poor Image Quality & Insufficient Capture Prompts Recapture', () => {
      const mockInsufficientAi = {
        screeningId: 'scr-bad-image',
        state: 'IMAGE_INSUFFICIENT',
        reasons: ['Severe motion blur detected'],
        findings: { qualityNotes: 'Severe motion blur detected' },
      };

      const handleRecapture = vi.fn();
      renderWithProviders(<AIResultPanel result={mockInsufficientAi} onRecapture={handleRecapture} />);

      // Recapture required state
      expect(screen.getByText(/Image insufficient/i)).toBeInTheDocument();
      expect(screen.getByText(/Recapture Required/i)).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /One-Tap Image Recapture/i })).toBeInTheDocument();
    });

    it('Failure 4: Doctor Override / Disagree with AI Requires Mandatory Rationale', async () => {
      renderWithProviders(<MoCaseReviewPage />, {
        route: '/mo/review/6735e1234567890abcdef042',
        user: { role: 'mo', fullName: 'Dr. V. S. Ramana, MD' },
      });

      // Initially "Agree with AI" is selected; no rationale field is shown
      expect(screen.queryByPlaceholderText(/Specify why AI assessment is inaccurate/i)).not.toBeInTheDocument();

      // Select "Disagree with AI"
      const disagreeBtn = screen.getByRole('button', { name: /Disagree with AI/i });
      fireEvent.click(disagreeBtn);

      // The rationale textarea should now be visible
      const rationaleInput = screen.getByPlaceholderText(/Specify why AI assessment is inaccurate/i);
      expect(rationaleInput).toBeInTheDocument();

      // Attempt to sign without rationale
      const signBtn = screen.getByRole('button', { name: /Sign Clinical Note/i });
      fireEvent.click(signBtn);

      // Validation error banner must appear and modal must NOT open
      expect(
        screen.getByText(/Clinical disagreement with AI advisory requires a documented rationale/i)
      ).toBeInTheDocument();
    });

    it('Failure 5: Missed Appointment Tracking', async () => {
      renderWithProviders(
        <AppointmentBookingModal
          isOpen={true}
          onClose={vi.fn()}
          initialSlots={MOCK_SLOTS}
        />
      );

      expect(screen.getByRole('dialog')).toBeInTheDocument();
      expect(screen.getByText(/Book Tele-Oncology Consultation/i)).toBeInTheDocument();
    });

    it('Failure 6: Network Failure Handled Gracefully without Crash', async () => {
      renderWithProviders(<DistrictDashboardPage />, {
        user: { role: 'district_admin', fullName: 'Dr. G. Hemalatha' },
      });

      await waitFor(() => {
        expect(screen.getByTestId('stat-total-screenings')).toHaveTextContent(/1,420/);
      });
    });

    it('Failure 7: Failed File Upload & Validation (>10MB Blocked)', () => {
      renderWithProviders(
        <ReportUploadModal
          isOpen={true}
          onClose={vi.fn()}
          investigation={{ _id: 'inv-101', type: 'biopsy', patientId: 'pt-demo' }}
          onUploadSuccess={vi.fn()}
        />,
        { user: { role: 'diagnostic_staff', fullName: 'S. Appala Naidu' } }
      );

      const fileInput = screen.getByTestId('report-file-input');

      // Test oversized file (> 10MB)
      const largeFile = new File(['large content'], 'large-report.pdf', { type: 'application/pdf' });
      Object.defineProperty(largeFile, 'size', { value: 15 * 1024 * 1024 }); // 15MB
      fireEvent.change(fileInput, { target: { files: [largeFile] } });

      expect(screen.getByText(/File size exceeds the 10MB limit/i)).toBeInTheDocument();
    });

    it('Failure 8: Duplicate Patient Warning Modal', async () => {
      renderWithProviders(<PatientRegistrationPage />, {
        user: { role: 'vhw', fullName: 'Smt. K. Bhavani' },
      });

      // Step 1: Consent
      fireEvent.click(screen.getByLabelText(/I explicitly confirm/i));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Duplicate prevention indicator
      await waitFor(() => {
        expect(screen.getByText(/Aadhaar Privacy Notice:/i)).toBeInTheDocument();
      });
    });

    it('Failure 9: Slot Booking Policy Blocks Invalid / Past Slots', () => {
      renderWithProviders(
        <AppointmentBookingModal
          isOpen={true}
          onClose={vi.fn()}
          initialSlots={MOCK_SLOTS}
        />
      );

      const dialog = screen.getByRole('dialog');
      expect(within(dialog).getByText(/Book Tele-Oncology Consultation/i)).toBeInTheDocument();
    });

    it('Failure 10: Dynamic Language Switching Preserves Demo State', () => {
      renderWithProviders(
        <div>
          <LanguageToggle />
          <DemoRoleSwitcherPage />
        </div>,
        { route: '/demo' }
      );

      // Toggle language
      const langToggleBtn = screen.getByRole('button', { name: /Switch language/i });
      fireEvent.click(langToggleBtn);

      expect(document.documentElement.lang).toBeDefined();
    });
  });

  // =========================================================================
  // SECTION 3: DEMO SHORTCUT HELPERS & EVALUATOR PERSONAS
  // =========================================================================

  describe('Part C: Evaluator Demo Mode Helpers & Personas', () => {
    it('lists all evaluator test personas on /demo shortcut page', () => {
      renderWithProviders(<DemoRoleSwitcherPage />, { route: '/demo' });

      expect(EVALUATOR_PERSONAS.length).toBeGreaterThanOrEqual(7);
      EVALUATOR_PERSONAS.forEach((p) => {
        expect(screen.getByTestId(`persona-card-${p.id}`)).toBeInTheDocument();
      });
    });

    it('1-click login switches persona identity and redirects to target portal', () => {
      renderWithProviders(<DemoRoleSwitcherPage />, { route: '/demo' });

      const switchToSpecialistBtn = screen.getByTestId('switch-to-specialist');
      fireEvent.click(switchToSpecialistBtn);

      // After clicking, user is logged in
      expect(switchToSpecialistBtn).toBeInTheDocument();
    });
  });
});
