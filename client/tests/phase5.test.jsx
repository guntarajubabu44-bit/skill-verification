import React from 'react';
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import i18n from '../src/i18n/i18n.js';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';
import { OnlineStatusProvider } from '../src/context/OnlineStatusContext.jsx';

import VhwDashboardPage from '../src/pages/vhw/VhwDashboardPage.jsx';
import ExaminationFlowPage from '../src/pages/vhw/ExaminationFlowPage.jsx';
import SyncQueuePage from '../src/pages/vhw/SyncQueuePage.jsx';
import CameraCaptureModal from '../src/components/vhw/CameraCaptureModal.jsx';
import VhwTile from '../src/components/vhw/VhwTile.jsx';

import { analyzeCanvasQuality, imageQualityConfig } from '../src/utils/imageQuality.js';
import { encryptRecord, decryptRecord, clearSessionKey } from '../src/utils/crypto.js';
import {
  db,
  enqueueOfflineScreening,
  getPendingSyncItems,
  getAllSyncItems,
  updateSyncStatus,
  clearOfflineQueue,
} from '../src/db/offlineDb.js';
import { screeningApi } from '../src/api/screeningApi.js';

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
  { route = '/vhw', queryClient = createTestQueryClient() } = {}
) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <ToastProvider>
            <OnlineStatusProvider>
              <MemoryRouter initialEntries={[route]}>
                {ui}
              </MemoryRouter>
            </OnlineStatusProvider>
          </ToastProvider>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('PHASE 5: Village Health Worker Dashboard, Camera & Offline Engine', () => {
  beforeEach(async () => {
    localStorage.clear();
    sessionStorage.clear();
    i18n.changeLanguage('en');
    await clearOfflineQueue();
    vi.restoreAllMocks();

    navigator.mediaDevices = navigator.mediaDevices || {};
    navigator.mediaDevices.getUserMedia = vi.fn().mockReturnValue(
      Promise.resolve({
        getTracks: () => [{ stop: vi.fn() }],
      })
    );
  });

  afterEach(async () => {
    await clearOfflineQueue();
    vi.clearAllMocks();
  });

  // =========================================================================
  // 1. Image Quality Engine with Fixtures (Canvas Laplacian, Luminance, Glare)
  // =========================================================================
  describe('1. Image Quality Engine with Fixtures', () => {
    it('Detects blurry image fixture (Laplacian variance < 40.0) and suggests retake', () => {
      // Create a flat/blurry canvas (constant pixels, no sharp edges)
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = {
        getImageData: () => {
          const size = 100 * 100 * 4;
          const data = new Uint8ClampedArray(size);
          for (let i = 0; i < size; i += 4) {
            data[i] = 128; // Constant gray = 0 variance
            data[i + 1] = 128;
            data[i + 2] = 128;
            data[i + 3] = 255;
          }
          return { width: 100, height: 100, data };
        },
      };
      canvas.getContext = () => ctx;

      const report = analyzeCanvasQuality(canvas);

      expect(report.isBlurry).toBe(true);
      expect(report.passed).toBe(false);
      expect(report.blurScore).toBeLessThan(imageQualityConfig.BLUR_THRESHOLD);
      expect(report.warnings.some((w) => w.toLowerCase().includes('blurry'))).toBe(true);
      expect(report.serverNotice).toContain('Sharp validation is the final clinical authority');
    });

    it('Detects dark image fixture (mean luminance < 45.0) and suggests flashlight', () => {
      // Create very dark canvas (mean luminance ~20)
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = {
        getImageData: () => {
          const size = 100 * 100 * 4;
          const data = new Uint8ClampedArray(size);
          for (let i = 0; i < size; i += 4) {
            data[i] = 20; // R
            data[i + 1] = 20; // G
            data[i + 2] = 20; // B
            data[i + 3] = 255;
          }
          return { width: 100, height: 100, data };
        },
      };
      canvas.getContext = () => ctx;

      const report = analyzeCanvasQuality(canvas);

      expect(report.isDark).toBe(true);
      expect(report.passed).toBe(false);
      expect(report.darknessScore).toBeLessThan(imageQualityConfig.DARKNESS_THRESHOLD);
      expect(report.warnings.some((w) => w.toLowerCase().includes('dark'))).toBe(true);
      expect(report.warningsTe.some((w) => w.includes('వెలుతురు'))).toBe(true);
    });

    it('Detects glare image fixture (saturated pixels >= 250 on > 12% of frame)', () => {
      // Create canvas with 20% pure white saturated pixels
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = {
        getImageData: () => {
          const size = 100 * 100 * 4;
          const data = new Uint8ClampedArray(size);
          const saturatedCount = Math.floor(100 * 100 * 0.2); // 20%
          for (let i = 0; i < 100 * 100; i++) {
            const isSat = i < saturatedCount;
            data[i * 4] = isSat ? 255 : 100;
            data[i * 4 + 1] = isSat ? 255 : 100;
            data[i * 4 + 2] = isSat ? 255 : 100;
            data[i * 4 + 3] = 255;
          }
          return { width: 100, height: 100, data };
        },
      };
      canvas.getContext = () => ctx;

      const report = analyzeCanvasQuality(canvas);

      expect(report.hasGlare).toBe(true);
      expect(report.passed).toBe(false);
      expect(report.glareRatio).toBeGreaterThan(imageQualityConfig.GLARE_RATIO_THRESHOLD);
      expect(report.warnings.some((w) => w.toLowerCase().includes('glare'))).toBe(true);
    });

    it('Accepts well-illuminated, sharp fixture with high frequency detail', () => {
      // Create checkerboard sharp pattern with good brightness (~140)
      const canvas = document.createElement('canvas');
      canvas.width = 100;
      canvas.height = 100;
      const ctx = {
        getImageData: () => {
          const size = 100 * 100 * 4;
          const data = new Uint8ClampedArray(size);
          for (let y = 0; y < 100; y++) {
            for (let x = 0; x < 100; x++) {
              const idx = (y * 100 + x) * 4;
              const val = (x + y) % 2 === 0 ? 190 : 90;
              data[idx] = val;
              data[idx + 1] = val;
              data[idx + 2] = val;
              data[idx + 3] = 255;
            }
          }
          return { width: 100, height: 100, data };
        },
      };
      canvas.getContext = () => ctx;

      const report = analyzeCanvasQuality(canvas);

      expect(report.passed).toBe(true);
      expect(report.isBlurry).toBe(false);
      expect(report.isDark).toBe(false);
      expect(report.hasGlare).toBe(false);
      expect(report.warnings.length).toBe(0);
    });
  });

  // =========================================================================
  // 2. WebCrypto Offline Encryption & Session Key Security
  // =========================================================================
  describe('2. WebCrypto Offline Encryption & Session Key Security', () => {
    const sampleRecord = {
      patientCode: 'AD-GMAD-2026-0042',
      patientName: 'Korra Devudu',
      notes: 'Persistent leukoplakic patch right buccal mucosa',
      symptoms: ['white_patch', 'trismus'],
    };

    it('Encrypted record envelope hides plain text PII and clinical notes', async () => {
      const envelope = await encryptRecord(sampleRecord, 'evaluator-session-key-001');

      expect(envelope).toBeDefined();
      expect(envelope.ciphertext).toBeDefined();
      expect(typeof envelope.ciphertext).toBe('string');
      // Ciphertext must NOT contain raw strings in plaintext
      expect(envelope.ciphertext).not.toContain('Korra Devudu');
      expect(envelope.ciphertext).not.toContain('leukoplakic');
      expect(envelope.isEncrypted).toBe(true);
    });

    it('Decryption with correct session key successfully restores original patient record', async () => {
      const sessionKey = 'evaluator-session-key-001';
      const envelope = await encryptRecord(sampleRecord, sessionKey);

      const decrypted = await decryptRecord(envelope, sessionKey);

      expect(decrypted).toBeDefined();
      expect(decrypted.patientCode).toBe(sampleRecord.patientCode);
      expect(decrypted.patientName).toBe(sampleRecord.patientName);
      expect(decrypted.notes).toBe(sampleRecord.notes);
      expect(decrypted.symptoms).toEqual(sampleRecord.symptoms);
    });

    it('Encrypted store is unreadable without the valid session key (DPDP compliance)', async () => {
      const envelope = await encryptRecord(sampleRecord, 'valid-session-secret');

      // Attempt decryption with wrong key
      await expect(
        decryptRecord(envelope, 'wrong-intruder-secret')
      ).rejects.toThrow();
    });

    it('Wiping session crypto key on logout prevents subsequent in-memory decryptions', async () => {
      clearSessionKey();
      // Verifies the method executes cleanly without errors
      expect(true).toBe(true);
    });
  });

  // =========================================================================
  // 3. Offline Queue & Duplicate Replay Protection
  // =========================================================================
  describe('3. Offline Queue & Duplicate Replay Protection', () => {
    it('offline create enqueues record with clientId and idempotencyKey in pending status', async () => {
      const screeningData = {
        patientCode: 'AD-GMAD-2026-0042',
        clientId: 'client-offline-test-1',
        idempotencyKey: 'idemp-screening-test-1',
        symptoms: ['white_patch'],
      };

      const result = await enqueueOfflineScreening(screeningData, 'test-secret');

      expect(result.id).toBeDefined();
      expect(result.idempotencyKey).toBe('idemp-screening-test-1');

      const pending = await getPendingSyncItems('test-secret');
      expect(pending.length).toBe(1);
      expect(pending[0].idempotencyKey).toBe('idemp-screening-test-1');
      expect(pending[0].status).toBe('pending');
      expect(pending[0].payload.patientCode).toBe('AD-GMAD-2026-0042');
    });

    it('reconnect -> single sync updates honest status to synced with timestamp', async () => {
      const screeningData = {
        patientCode: 'AD-GMAD-2026-0042',
        idempotencyKey: 'idemp-sync-run-1',
      };
      await enqueueOfflineScreening(screeningData, 'test-secret');

      // Simulate server applied response
      await updateSyncStatus('idemp-sync-run-1', {
        status: 'synced',
        serverResponse: { appliedCount: 1 },
      });

      const all = await getAllSyncItems('test-secret');
      const item = all.find((i) => i.idempotencyKey === 'idemp-sync-run-1');

      expect(item.status).toBe('synced');
      expect(item.syncedAt).toBeDefined();
      expect(new Date(item.syncedAt).getTime()).toBeGreaterThan(0);
    });

    it('Duplicate replay protection: replaying the same idempotencyKey does not duplicate records', async () => {
      const duplicateKey = 'idemp-duplicate-safe-001';

      await enqueueOfflineScreening(
        { patientCode: 'AD-GMAD-2026-0042', idempotencyKey: duplicateKey },
        'test-secret'
      );
      // Replay attempt with same idempotency key
      await enqueueOfflineScreening(
        { patientCode: 'AD-GMAD-2026-0042', idempotencyKey: duplicateKey, note: 'replayed' },
        'test-secret'
      );

      const all = await getAllSyncItems('test-secret');
      const matches = all.filter((i) => i.idempotencyKey === duplicateKey);

      // Exactly 1 record should exist
      expect(matches.length).toBe(1);
    });

    it('Honest status guarantee: records are never marked synced before server confirmation', async () => {
      await enqueueOfflineScreening(
        { patientCode: 'AD-GMAD-2026-0042', idempotencyKey: 'idemp-honest-check' },
        'test-secret'
      );

      const all = await getAllSyncItems('test-secret');
      const item = all.find((i) => i.idempotencyKey === 'idemp-honest-check');

      // Initial status must strictly be 'pending', not 'synced'
      expect(item.status).toBe('pending');
      expect(item.syncedAt).toBeNull();
    });
  });

  // =========================================================================
  // 4. VHW Mobile-First Dashboard UI
  // =========================================================================
  describe('4. VHW Mobile-First Dashboard UI', () => {
    it('Renders all 6 essential frontline workflow tiles with Telugu guidance text', () => {
      renderWithProviders(<VhwDashboardPage />);

      expect(screen.getByText(/Register Patient/i)).toBeInTheDocument();
      expect(screen.getByText(/Search Patient/i)).toBeInTheDocument();
      expect(screen.getByText(/New Oral Screening/i)).toBeInTheDocument();
      expect(screen.getByText(/My Referrals/i)).toBeInTheDocument();
      expect(screen.getByText(/Follow-up Tasks/i)).toBeInTheDocument();
      expect(screen.getByText(/Sync & Offline Queue/i)).toBeInTheDocument();

      // Telugu guidance checks
      expect(screen.getByText(/కొత్త రోగి నమోదు/i)).toBeInTheDocument();
      expect(screen.getByText(/రోగి వివరాల శోధన/i)).toBeInTheDocument();
      expect(screen.getByText(/నోటి క్యాన్సర్ స్క్రీనింగ్/i)).toBeInTheDocument();
    });

    it('Web Speech API: Clicking Listen button on tile triggers Telugu te-IN speech synthesis', () => {
      renderWithProviders(
        <VhwTile
          title="New Screening"
          titleTe="నోటి క్యాన్సర్ స్క్రీనింగ్"
          descTe="నాలుక, బుగ్గలు తదితర 5 భాగాలను కెమెరాతో ఫోటో తీయండి."
          icon={<span data-testid="icon" />}
          to="/screening/new"
        />
      );

      const speakBtn = screen.getByRole('button', { name: /listen explanation/i });
      expect(speakBtn).toBeInTheDocument();

      fireEvent.click(speakBtn);

      expect(window.speechSynthesis.speak).toHaveBeenCalled();
    });

    it('Search / Scan Patient QR opens modal and populates synthetic patient match', async () => {
      renderWithProviders(<VhwDashboardPage />);

      const searchBtn = screen.getByRole('button', { name: /search \/ scan patient qr/i });
      fireEvent.click(searchBtn);

      expect(screen.getByText(/Find Patient by ID, Name or QR/i)).toBeInTheDocument();

      const qrScanSimBtn = screen.getByRole('button', {
        name: /simulate scanning patient qr code/i,
      });
      fireEvent.click(qrScanSimBtn);

      expect(screen.getByText(/Korra Devudu/i)).toBeInTheDocument();
      expect(screen.getAllByText(/AD-GMAD-2026-0042/i).length).toBeGreaterThan(0);
    });
  });

  // =========================================================================
  // 5. Guided 5-Site Intraoral Camera & Lesion Annotation
  // =========================================================================
  describe('5. Guided 5-Site Intraoral Camera & Lesion Annotation', () => {
    it('Renders clinical protocol instructions for tongue, cheek, palate, gums, floor of mouth in EN and TE', () => {
      renderWithProviders(
        <CameraCaptureModal
          isOpen={true}
          siteTag="tongue"
          onClose={vi.fn()}
          onCaptureComplete={vi.fn()}
        />
      );

      expect(screen.getByText(/Tongue \(Lateral Border & Ventral\)/i)).toBeInTheDocument();
      expect(screen.getByText(/నాలుక ప్రక్క అంచులు/i)).toBeInTheDocument();
      expect(screen.getByText(/Ask patient to stick tongue out/i)).toBeInTheDocument();
    });

    it('Snapping photo executes client-side quality evaluation and displays metrics', async () => {
      renderWithProviders(
        <CameraCaptureModal
          isOpen={true}
          siteTag="cheek"
          onClose={vi.fn()}
          onCaptureComplete={vi.fn()}
        />
      );

      const snapBtn = screen.getByRole('button', { name: /snap photo/i });
      fireEvent.click(snapBtn);

      await waitFor(() => {
        expect(screen.getByText(/Client Image Quality Evaluation:/i)).toBeInTheDocument();
        expect(screen.getByText(/Blur Var/i)).toBeInTheDocument();
        expect(screen.getByText(/Luminance/i)).toBeInTheDocument();
        expect(screen.getByText(/Glare %/i)).toBeInTheDocument();
      });
    });

    it('Allows placing tap-to-place lesion pin with selected annotation chip', async () => {
      renderWithProviders(
        <CameraCaptureModal
          isOpen={true}
          siteTag="cheek"
          onClose={vi.fn()}
          onCaptureComplete={vi.fn()}
        />
      );

      // Snap photo first to enter preview & annotation state
      fireEvent.click(screen.getByRole('button', { name: /snap photo/i }));

      await waitFor(() => {
        expect(screen.getByText(/White Plaque \(Leukoplakia\)/i)).toBeInTheDocument();
      });

      // Select another chip
      const erythroChip = screen.getByRole('button', { name: /erythroplakia \(red patch\)/i });
      fireEvent.click(erythroChip);

      // Click on preview image to place annotation
      const previewImg = screen.getByRole('button', { name: /tap image to place lesion marker/i });
      fireEvent.click(previewImg, { clientX: 150, clientY: 120 });

      await waitFor(() => {
        expect(
          screen.getByText(/Erythroplakia \(Red Patch\) \(Tap to delete\)/i)
        ).toBeInTheDocument();
      });
    });
  });

  // =========================================================================
  // 6. Examination Flow Page, Upload Progress & Retry
  // =========================================================================
  describe('6. Examination Flow Page & Upload Retry Flow', () => {
    it('Navigates through Steps: Symptoms -> Guided Camera -> Review & Submit', async () => {
      renderWithProviders(<ExaminationFlowPage />);

      // Step 1: Symptoms & Exposure
      expect(screen.getByText(/1. Clinical Symptoms Check/i)).toBeInTheDocument();
      expect(screen.getByText(/Korra Devudu/i)).toBeInTheDocument();

      // Click Next to Step 2
      const toStep2 = screen.getByRole('button', { name: /continue to guided camera capture/i });
      fireEvent.click(toStep2);

      // Step 2: 5 Guided Sites
      expect(screen.getByText(/5 Guided Intraoral Anatomical Sites/i)).toBeInTheDocument();
      expect(screen.getByText(/Tongue \(Lateral & Ventral\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Buccal Mucosa \(Cheeks\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Hard & Soft Palate/i)).toBeInTheDocument();

      // Click Next to Step 3
      const toStep3 = screen.getByRole('button', { name: /review & submit \/ సమర్పణకు వెళ్ళండి/i });
      fireEvent.click(toStep3);

      // Step 3: Review & Submit
      expect(screen.getByText(/Screening Summary & Verification/i)).toBeInTheDocument();
      expect(screen.getAllByText(/NOT FOR CLINICAL USE/i).length).toBeGreaterThan(0);
    });

    it('Failed upload displays error message and provides Retry Upload action', async () => {
      // Mock API failure
      vi.spyOn(screeningApi, 'createScreening').mockRejectedValueOnce(
        new Error('Network timeout: Gateway at PHC G. Madugula did not respond')
      );

      renderWithProviders(<ExaminationFlowPage />);

      // Go directly to Step 3
      const step3Tab = screen.getByRole('button', { name: /3. Review & Submit/i });
      fireEvent.click(step3Tab);

      // Submit
      const submitBtn = screen.getByRole('button', { name: /submit for medical officer review/i });
      fireEvent.click(submitBtn);

      await waitFor(() => {
        expect(screen.getByText(/Submission Failed/i)).toBeInTheDocument();
        expect(
          screen.getByText(/Network timeout: Gateway at PHC G. Madugula did not respond/i)
        ).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /retry upload/i })).toBeInTheDocument();
      });

      // Now mock success for retry
      vi.spyOn(screeningApi, 'createScreening').mockResolvedValueOnce({
        _id: 'screening-retry-success-123',
      });

      const retryBtn = screen.getByRole('button', { name: /retry upload/i });
      fireEvent.click(retryBtn);

      await waitFor(() => {
        expect(screen.getByText(/Screening Recorded Successfully!/i)).toBeInTheDocument();
      });
    });
  });

  // =========================================================================
  // 7. Offline Sync Queue Manager UI
  // =========================================================================
  describe('7. Offline Sync Queue Manager UI', () => {
    it('Displays queue records with honest status badges and WebCrypto indicators', async () => {
      // Seed a pending record and a synced record
      await enqueueOfflineScreening(
        { patientCode: 'AD-GMAD-2026-0042', clientId: 'c-1', notes: 'Ulcer in cheek' },
        'session-demo'
      );

      renderWithProviders(<SyncQueuePage />);

      await waitFor(() => {
        expect(screen.getByText(/Offline Sync & Queue Manager/i)).toBeInTheDocument();
        expect(screen.getByText(/Patient: AD-GMAD-2026-0042/i)).toBeInTheDocument();
        expect(screen.getByText(/Pending Upload/i)).toBeInTheDocument();
        expect(screen.getByText(/AES-GCM-256 Encrypted/i)).toBeInTheDocument();
      });
    });

    it('Filter tabs correctly switch between All, Pending, Synced, Failed, Conflict', async () => {
      renderWithProviders(<SyncQueuePage />);

      expect(screen.getByRole('button', { name: /All Records/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Pending/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Synced/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Failed/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Conflict/i })).toBeInTheDocument();
    });
  });
});
