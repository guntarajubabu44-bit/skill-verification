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

import PatientRegistrationPage from '../src/pages/patient/PatientRegistrationPage.jsx';
import PatientRecordPage from '../src/pages/patient/PatientRecordPage.jsx';
import ConsentAudioPlayer from '../src/components/patient/ConsentAudioPlayer.jsx';
import DuplicateWarningModal from '../src/components/patient/DuplicateWarningModal.jsx';
import PatientCardPrint from '../src/components/patient/PatientCardPrint.jsx';
import VersionHistoryModal from '../src/components/patient/VersionHistoryModal.jsx';
import { patientApi } from '../src/api/patientApi.js';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
    },
  });

const renderWithProviders = (ui, { route = '/register-patient', queryClient = createTestQueryClient() } = {}) => {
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

describe('PHASE 4: Patient Registration & History UI Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    sessionStorage.clear();
    i18n.changeLanguage('en');
    vi.restoreAllMocks();
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('1. Step 1: Consent Screen & Gate', () => {
    it('Blocks advancing to Step 2 if consent is not explicitly checked', async () => {
      renderWithProviders(<PatientRegistrationPage />);

      expect(screen.getByText(/Step 1 of 7/i)).toBeInTheDocument();
      expect(screen.getByText(/Informed Consent & Privacy Declaration/i)).toBeInTheDocument();

      // Click Next Step without checking consent
      const nextBtn = screen.getByRole('button', { name: /next step/i });
      fireEvent.click(nextBtn);

      // Should still be on Step 1
      expect(screen.getByText(/Step 1 of 7/i)).toBeInTheDocument();
      expect(screen.queryByText(/Step 2 of 7/i)).not.toBeInTheDocument();
      expect(screen.getByText(/Informed consent is strictly mandatory/i)).toBeInTheDocument();

      // Now check consent
      const consentCheckbox = screen.getByLabelText(/I explicitly confirm/i);
      fireEvent.click(consentCheckbox);

      // Now click Next Step
      fireEvent.click(nextBtn);

      // Successfully advances to Step 2
      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 7/i)).toBeInTheDocument();
        expect(screen.getByText(/Patient Demographics & Identity/i)).toBeInTheDocument();
      });
    });

    it('ConsentAudioPlayer toggles audio playback button and audio waveform indicator', () => {
      render(
        <ConsentAudioPlayer
          textToRead="Consent text sample for testing"
          language="en"
        />
      );

      const playBtn = screen.getByRole('button', { name: /listen to consent/i });
      expect(playBtn).toBeInTheDocument();

      // Click to start audio
      fireEvent.click(playBtn);
      expect(screen.getByText(/Pause Audio/i)).toBeInTheDocument();
      expect(screen.getByText(/Playing/i)).toBeInTheDocument();

      // Click to pause
      fireEvent.click(screen.getByRole('button', { name: /pause audio/i }));
      expect(screen.getByText(/Listen to Consent/i)).toBeInTheDocument();
    });

    it('Allows recording guardian name when guardian consent is selected', async () => {
      renderWithProviders(<PatientRegistrationPage />);

      const givenBySelect = screen.getByLabelText(/Consent Provided By/i);
      fireEvent.change(givenBySelect, { target: { value: 'guardian' } });

      expect(screen.getByLabelText(/Guardian Name/i)).toBeInTheDocument();

      // Check consent checkbox
      const consentCheckbox = screen.getByLabelText(/I explicitly confirm/i);
      fireEvent.click(consentCheckbox);

      // Try next step without filling guardian name
      const nextBtn = screen.getByRole('button', { name: /next step/i });
      fireEvent.click(nextBtn);
      expect(screen.getByText(/Please provide guardian name/i)).toBeInTheDocument();

      // Fill guardian name
      fireEvent.change(screen.getByLabelText(/Guardian Name/i), {
        target: { value: 'Korra Somanna' },
      });

      fireEvent.click(nextBtn);

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 7/i)).toBeInTheDocument();
      });
    });
  });

  describe('2. Step 2: Demographic Identity & DPDP Validation', () => {
    it('Validates patient name and age range, and displays DPDP Aadhaar exclusion notice', async () => {
      renderWithProviders(<PatientRegistrationPage />);

      // Pass step 1
      fireEvent.click(screen.getByLabelText(/I explicitly confirm/i));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      await waitFor(() => {
        expect(screen.getByText(/Step 2 of 7/i)).toBeInTheDocument();
      });

      // Clear name and click next
      const nameInput = screen.getByLabelText(/Full Name/i);
      fireEvent.change(nameInput, { target: { value: ' ' } });
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      expect(screen.getByText(/Please provide a valid patient name/i)).toBeInTheDocument();

      // Provide valid name
      fireEvent.change(nameInput, { target: { value: 'Korra Devudu' } });

      // Test invalid age
      const ageInput = screen.getByLabelText(/Approximate Age/i);
      fireEvent.change(ageInput, { target: { value: '0' } });
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      expect(screen.getByText(/Please specify a valid age/i)).toBeInTheDocument();

      // Provide valid age
      fireEvent.change(ageInput, { target: { value: '46' } });

      // Verify Aadhaar Privacy Notice
      expect(screen.getByText(/Aadhaar Privacy Notice:/i)).toBeInTheDocument();
      expect(screen.getByText(/Aadhaar is strictly excluded and never required/i)).toBeInTheDocument();

      // Advance to Step 3
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      await waitFor(() => {
        expect(screen.getByText(/Step 3 of 7/i)).toBeInTheDocument();
        expect(screen.getByText(/Tribal Habitation & PHC Network Linkage/i)).toBeInTheDocument();
      });
    });
  });

  describe('3. Step 3: Location Dependent Dropdowns', () => {
    it('Selecting Mandal dynamically updates Supervising PHCs, Gram Panchayats, and Villages', async () => {
      renderWithProviders(<PatientRegistrationPage />);

      // Step 1
      fireEvent.click(screen.getByLabelText(/I explicitly confirm/i));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 2
      await waitFor(() => screen.getByLabelText(/Full Name/i));
      fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Korra Devudu' } });
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 3
      await waitFor(() => screen.getByText(/Step 3 of 7/i));

      const mandalSelect = screen.getByLabelText(/Mandal \/ మండలం/i);
      const phcSelect = screen.getByLabelText(/Supervising PHC/i);

      // Default Mandal is G. Madugula
      expect(mandalSelect.value).toBe('G. Madugula');
      expect(screen.getByText(/PHC G. Madugula/i)).toBeInTheDocument();

      // Change Mandal to 'Paderu'
      fireEvent.change(mandalSelect, { target: { value: 'Paderu' } });
      expect(mandalSelect.value).toBe('Paderu');

      // Now Paderu PHCs should appear
      expect(screen.getByText(/PHC Paderu \(Town\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Paderu Central GP/i)).toBeInTheDocument();

      // Change Mandal to 'Araku Valley'
      fireEvent.change(mandalSelect, { target: { value: 'Araku Valley' } });
      expect(screen.getByText(/PHC Araku Valley/i)).toBeInTheDocument();
    });
  });

  describe('4. Step 4 & 5: Habits & Symptoms Toggles', () => {
    it('Toggles habits and configures duration and frequency pickers', async () => {
      renderWithProviders(<PatientRegistrationPage />);

      // Fast jump via stepper tabs
      fireEvent.click(screen.getByLabelText(/I explicitly confirm/i));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Korra Devudu' } });
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 4: Habits
      await waitFor(() => screen.getByText(/Step 4 of 7/i));
      expect(screen.getByText(/Tobacco & Carcinogen Exposure History/i)).toBeInTheDocument();

      // Check Chewing Tobacco (Khaini)
      expect(screen.getByText(/Chewing Tobacco \/ Khaini/i)).toBeInTheDocument();

      // Activate Reverse Smoking (Chutta)
      const reportReverseBtn = screen.getAllByRole('button', { name: /\+ Report Habit/i })[0];
      fireEvent.click(reportReverseBtn);

      // Duration and Frequency pickers appear
      expect(screen.getAllByText(/Duration \(Years\)/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Frequency \(Times\/Day\)/i).length).toBeGreaterThanOrEqual(1);

      // Proceed to Step 5: Symptoms
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      await waitFor(() => screen.getByText(/Step 5 of 7/i));
      expect(screen.getByText(/Oral Cavity Red-Flag Symptoms & Lesions/i)).toBeInTheDocument();

      // Toggle Leukoplakia (White Patch) and Persistent Ulcer
      expect(screen.getByText(/White Patch \(Leukoplakia\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Persistent Ulcer \(>2 weeks\)/i)).toBeInTheDocument();

      // Add symptom
      const addUlcerBtn = screen.getAllByRole('button', { name: /\+ Add Symptom/i })[0];
      fireEvent.click(addUlcerBtn);

      expect(screen.getAllByText(/Duration \(Days\)/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getAllByText(/Anatomical Site/i).length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('5. Duplicate Patient Pre-flight Check & Warning Dialog', () => {
    it('Displays DuplicateWarningModal when matching candidate records are detected', async () => {
      vi.spyOn(patientApi, 'checkDuplicates').mockResolvedValueOnce({
        hasDuplicates: true,
        candidates: [
          {
            patient: {
              _id: '6735e1234567890abcdef001',
              patientCode: 'AD-GMAD-2026-0001',
              name: 'Korra Devudu',
              approxAgeYears: 46,
              address: { village: 'Nurmati', mandal: 'G. Madugula' },
            },
            matchReason: 'PHONE_MATCH',
            confidence: 'HIGH',
          },
        ],
      });

      renderWithProviders(<PatientRegistrationPage />);

      // Step 1
      fireEvent.click(screen.getByLabelText(/I explicitly confirm/i));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 2
      fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Korra Devudu' } });
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 3
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 4
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 5
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 6
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 7: Review & Submit
      await waitFor(() => screen.getByText(/Step 7 of 7/i));
      expect(screen.getByText(/Review Patient Information & Commit Registration/i)).toBeInTheDocument();

      // Click Confirm & Generate Patient ID
      const submitBtn = screen.getByRole('button', { name: /confirm & generate patient id/i });
      fireEvent.click(submitBtn);

      // Duplicate Dialog should open
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByText(/Potential Duplicate Patient Detected/i)).toBeInTheDocument();
        expect(screen.getByText(/AD-GMAD-2026-0001/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /use existing/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /create anyway with reason/i })).toBeInTheDocument();
      });
    });

    it('DuplicateWarningModal allows creating anyway with clinical override reason', async () => {
      const registerSpy = vi.spyOn(patientApi, 'registerPatient').mockResolvedValueOnce({
        _id: '6735e1234567890abcdef099',
        patientCode: 'AD-GMAD-2026-0099',
        name: 'Korra Devudu',
        approxAgeYears: 46,
        sex: 'male',
        address: { village: 'Nurmati', mandal: 'G. Madugula', phc: 'PHC-GMADUGULA' },
      });

      vi.spyOn(patientApi, 'getPatientQr').mockResolvedValueOnce({
        patientCode: 'AD-GMAD-2026-0099',
        qrDataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAA',
      });

      render(
        <DuplicateWarningModal
          isOpen={true}
          candidates={[
            {
              patient: {
                patientCode: 'AD-GMAD-2026-0001',
                name: 'Korra Devudu',
                approxAgeYears: 46,
                address: { village: 'Nurmati', mandal: 'G. Madugula' },
              },
              matchReason: 'VILLAGE_DEMOGRAPHIC_MATCH',
            },
          ]}
          onSelectExisting={vi.fn()}
          onCreateAnyway={(reason) => registerSpy({ name: 'Korra Devudu', reason })}
          onCancel={vi.fn()}
        />
      );

      expect(screen.getByText(/Potential Duplicate Patient Detected/i)).toBeInTheDocument();

      // Click "Create Anyway with Reason"
      fireEvent.click(screen.getByRole('button', { name: /create anyway with reason/i }));

      // Override justification textarea appears
      const textarea = screen.getByPlaceholderText(/Verified voter ID/i);
      expect(textarea).toBeInTheDocument();

      fireEvent.change(textarea, {
        target: { value: 'Verified voter ID; separate person with same name in hamlet.' },
      });

      // Confirm & Create
      fireEvent.click(screen.getByRole('button', { name: /confirm & create record/i }));
      expect(registerSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          reason: 'Verified voter ID; separate person with same name in hamlet.',
        })
      );
    });
  });

  describe('6. Success Screen, Printable Card & QR Code', () => {
    it('Renders unique Patient ID, QR Code and printable card after registration', async () => {
      vi.spyOn(patientApi, 'checkDuplicates').mockResolvedValueOnce({
        hasDuplicates: false,
        candidates: [],
      });

      vi.spyOn(patientApi, 'registerPatient').mockResolvedValueOnce({
        _id: '6735e1234567890abcdef042',
        patientCode: 'AD-GMAD-2026-0042',
        name: 'Korra Devudu',
        approxAgeYears: 46,
        sex: 'male',
        address: {
          village: 'Nurmati',
          mandal: 'G. Madugula',
          phc: 'PHC-GMADUGULA',
        },
      });

      vi.spyOn(patientApi, 'getPatientQr').mockResolvedValueOnce({
        patientCode: 'AD-GMAD-2026-0042',
        qrDataUrl: 'data:image/png;base64,mockQrCodeBytes12345',
      });

      renderWithProviders(<PatientRegistrationPage />);

      // Step 1
      fireEvent.click(screen.getByLabelText(/I explicitly confirm/i));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 2
      fireEvent.change(screen.getByLabelText(/Full Name/i), { target: { value: 'Korra Devudu' } });
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Steps 3 to 6
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      // Step 7: Submit
      await waitFor(() => screen.getByRole('button', { name: /confirm & generate patient id/i }));
      fireEvent.click(screen.getByRole('button', { name: /confirm & generate patient id/i }));

      // Success screen should render
      await waitFor(() => {
        expect(screen.getByText(/Patient Identity Created Successfully!/i)).toBeInTheDocument();
        expect(screen.getByText('AD-GMAD-2026-0042')).toBeInTheDocument();
        expect(screen.getByAltText(/QR code for patient AD-GMAD-2026-0042/i)).toBeInTheDocument();
        expect(screen.getByText(/AAROGYA DRISHTI CARD/i)).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /print patient card/i })).toBeInTheDocument();
        expect(screen.getByRole('button', { name: /start intraoral photo screening/i })).toBeInTheDocument();
      });
    });
  });

  describe('7. Patient Record Page & Version History', () => {
    it('PatientRecordPage renders demographics, habits, symptoms, and opens VersionHistoryModal', async () => {
      vi.spyOn(patientApi, 'getPatientById').mockResolvedValueOnce({
        _id: '6735e1234567890abcdef042',
        patientCode: 'AD-GMAD-2026-0042',
        name: 'Korra Devudu',
        approxAgeYears: 46,
        sex: 'male',
        address: {
          village: 'Nurmati',
          habitation: 'Kothuru',
          gramPanchayat: 'Nurmati GP',
          mandal: 'G. Madugula',
          phc: 'PHC G. Madugula',
        },
        exposures: [
          { type: 'chewing_tobacco', durationYears: 15, frequencyPerDay: 6, current: true },
        ],
        symptoms: [
          { type: 'white_patch', site: 'Right buccal mucosa', durationDays: 45 },
        ],
        createdAt: '2026-11-14T09:00:00.000Z',
      });

      vi.spyOn(patientApi, 'getPatientVersions').mockResolvedValueOnce([
        {
          _id: 'v1',
          version: 1,
          modifiedByRole: 'Village Health Worker (ASHA)',
          reason: 'Initial Registration',
          createdAt: '2026-11-14T09:00:00.000Z',
        },
      ]);

      vi.spyOn(patientApi, 'getPatientQr').mockResolvedValueOnce({
        patientCode: 'AD-GMAD-2026-0042',
        qrDataUrl: 'data:image/png;base64,mockQr',
      });

      renderWithProviders(
        <Routes>
          <Route path="/patient/:id" element={<PatientRecordPage />} />
        </Routes>,
        { route: '/patient/6735e1234567890abcdef042' }
      );

      // Verify demographics and clinical cards
      await waitFor(() => {
        expect(screen.getByText('Korra Devudu')).toBeInTheDocument();
        expect(screen.getByText('AD-GMAD-2026-0042')).toBeInTheDocument();
        expect(screen.getByText(/chewing tobacco/i)).toBeInTheDocument();
        expect(screen.getByText(/white patch/i)).toBeInTheDocument();
      });

      // Click Version History button
      const versionBtn = screen.getByRole('button', { name: /version history/i });
      fireEvent.click(versionBtn);

      // Version modal should open
      await waitFor(() => {
        expect(screen.getByRole('dialog')).toBeInTheDocument();
        expect(screen.getByText(/Patient Audit & Version History/i)).toBeInTheDocument();
        expect(screen.getByText(/Village Health Worker \(ASHA\)/i)).toBeInTheDocument();
      });
    });
  });

  describe('8. Privacy Compliance: Zero PII in localStorage & Autosave in sessionStorage', () => {
    it('Saves draft in sessionStorage and strictly leaves localStorage empty of PII', async () => {
      renderWithProviders(<PatientRegistrationPage />);

      fireEvent.click(screen.getByLabelText(/I explicitly confirm/i));
      fireEvent.click(screen.getByRole('button', { name: /next step/i }));

      const nameInput = screen.getByLabelText(/Full Name/i);
      fireEvent.change(nameInput, { target: { value: 'Secret Tribal Name' } });

      // Check sessionStorage has the draft
      await waitFor(() => {
        const sessionDraft = sessionStorage.getItem('aarogya_patient_reg_draft_session');
        expect(sessionDraft).toBeTruthy();
        expect(sessionDraft).toContain('Secret Tribal Name');
      });

      // Verify localStorage is completely free of patient PII (per DPDP Act)
      const localKeys = Object.keys(localStorage);
      for (const key of localKeys) {
        expect(localStorage.getItem(key)).not.toContain('Secret Tribal Name');
      }
    });
  });

  describe('9. Stepper Keyboard Accessibility', () => {
    it('Stepper elements have valid ARIA navigation roles and min 44px touch targets', () => {
      renderWithProviders(<PatientRegistrationPage />);

      const stepperNav = screen.getByRole('navigation', { name: /registration progress steps/i });
      expect(stepperNav).toBeInTheDocument();

      const step1Item = screen.getByRole('listitem', { current: 'step' });
      expect(step1Item).toBeInTheDocument();

      const stepButtons = screen.getAllByRole('button');
      stepButtons.forEach((btn) => {
        expect(btn.className).toContain('min-h-');
      });
    });
  });
});
