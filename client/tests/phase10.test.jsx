import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';

import InvestigationBoardPage from '../src/pages/clinician/InvestigationBoardPage.jsx';
import DiagnosticStaffPortalPage from '../src/pages/diagnostic/DiagnosticStaffPortalPage.jsx';
import InvestigationPipeline from '../src/components/investigation/InvestigationPipeline.jsx';
import OrderInvestigationModal from '../src/components/investigation/OrderInvestigationModal.jsx';
import ReportUploadModal from '../src/components/investigation/ReportUploadModal.jsx';
import ClinicalConclusionForm from '../src/components/investigation/ClinicalConclusionForm.jsx';
import TreatmentLinkageForm from '../src/components/investigation/TreatmentLinkageForm.jsx';
import {
  investigationApi,
  MOCK_INVESTIGATIONS,
  CONCLUSION_CATEGORIES,
} from '../src/api/investigationApi.js';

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
      login(user, 'mock-jwt-token');
    }
  }, [user, login]);

  return <>{children}</>;
};

const renderWithProviders = (ui, { user = { role: 'specialist', fullName: 'Dr. A. K. Rao' }, route = '/' } = {}) => {
  const queryClient = createTestQueryClient();
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TestAuthWrapper user={user}>
          <LanguageProvider>
            <ToastProvider>
              <MemoryRouter initialEntries={[route]}>{ui}</MemoryRouter>
            </ToastProvider>
          </LanguageProvider>
        </TestAuthWrapper>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('PHASE 10: Diagnostics & Treatment Tracking UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // TEST 1: Persistent Clinical Info Disclaimer Text
  it('renders persistent warning that a photograph or AI flag does not replace biopsy/pathology', () => {
    renderWithProviders(<InvestigationBoardPage />, {
      user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
    });

    const banners = screen.getAllByTestId('persistent-clinician-board-disclaimer');
    expect(banners.length).toBeGreaterThan(0);
    const disclaimers = screen.getAllByText(
      /A photograph or AI flag does not replace biopsy or pathology when clinically indicated/i
    );
    expect(disclaimers.length).toBeGreaterThan(0);
  });

  // TEST 2: Role-Specific Rendering (Diagnostic Staff Portal vs Clinician)
  it('enforces RBAC: Diagnostic Facility Staff cannot see or enter clinical conclusions/diagnoses', () => {
    // 1. Render as Diagnostic Staff
    renderWithProviders(<DiagnosticStaffPortalPage />, {
      user: { role: 'diagnostic_staff', fullName: 'S. Appala Naidu (Lab Tech)' },
    });

    expect(screen.getByTestId('diagnostic-staff-view')).toBeInTheDocument();
    expect(screen.getByTestId('diagnostic-staff-rbac-notice')).toBeInTheDocument();
    expect(
      screen.getByText(/Clinical diagnoses and conclusions are restricted to Medical Officers and Specialists/i)
    ).toBeInTheDocument();

    // Clinical conclusion form must NOT be in the document for diagnostic staff
    expect(screen.queryByTestId('clinical-conclusion-form-container')).not.toBeInTheDocument();
  });

  // TEST 3: Clinical Conclusion Form Role Guard
  it('renders blocked view when Diagnostic Staff tries to view ClinicalConclusionForm directly', () => {
    renderWithProviders(
      <ClinicalConclusionForm availableInvestigations={MOCK_INVESTIGATIONS} />,
      {
        user: { role: 'diagnostic_staff', fullName: 'S. Appala Naidu' },
      }
    );

    expect(screen.getByTestId('clinical-conclusion-blocked-view')).toBeInTheDocument();
    expect(
      screen.getByText(/Clinical Diagnosis Restricted to Medical Officers & Specialists/i)
    ).toBeInTheDocument();
  });

  // TEST 4: Four Clearly Distinct Clinical Categories with Explanatory Help Text
  it('displays four distinct conclusion categories with explanatory clinical help text', () => {
    renderWithProviders(
      <ClinicalConclusionForm availableInvestigations={MOCK_INVESTIGATIONS} />,
      {
        user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
      }
    );

    expect(screen.getByTestId('category-card-screen_positive_abnormality')).toBeInTheDocument();
    expect(screen.getByTestId('category-card-clinical_suspicion')).toBeInTheDocument();
    expect(screen.getByTestId('category-card-precancer')).toBeInTheDocument();
    expect(screen.getByTestId('category-card-pathology_confirmed_malignancy')).toBeInTheDocument();

    // Explanatory texts
    expect(
      screen.getByText(/Initial non-specific mucosal lesion or erythema noted during primary visual screening/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/High clinical index of suspicion for oral potentially malignant disorder/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Clinically identified leukoplakia, erythroplakia, oral submucous fibrosis/i)
    ).toBeInTheDocument();
    expect(
      screen.getByText(/Malignancy definitive on tissue biopsy and histological examination/i)
    ).toBeInTheDocument();
  });

  // TEST 5: Mandatory Pathology Link Required for Pathology-Confirmed Malignancy
  it('blocks submission and requires a linked pathology report when pathology-confirmed malignancy is selected', async () => {
    renderWithProviders(
      <ClinicalConclusionForm availableInvestigations={MOCK_INVESTIGATIONS} />,
      {
        user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
      }
    );

    // Enter findings
    const findingsInput = screen.getByTestId('clinical-findings-textarea');
    fireEvent.change(findingsInput, {
      target: { value: 'Infiltrating ulcerative lesion with everted borders.' },
    });

    // Select "Pathology-confirmed malignancy"
    const malignancyRadio = screen.getByDisplayValue('pathology_confirmed_malignancy');
    fireEvent.click(malignancyRadio);

    // Pathology select box must appear
    expect(screen.getByTestId('pathology-link-section')).toBeInTheDocument();
    const pathologySelect = screen.getByTestId('pathology-report-select');
    expect(pathologySelect).toBeInTheDocument();

    // Attempt to submit WITHOUT selecting a pathology report
    const submitBtn = screen.getByTestId('submit-conclusion-btn');
    fireEvent.click(submitBtn);

    // Error must be displayed
    await waitFor(() => {
      expect(
        screen.getByText(/A linked pathology report is strictly required for pathology-confirmed malignancy/i)
      ).toBeInTheDocument();
    });

    // Now select the eligible biopsy report (inv-001)
    fireEvent.change(pathologySelect, { target: { value: 'inv-001' } });

    // Spy on API
    const spy = vi.spyOn(investigationApi, 'createClinicalConclusion').mockResolvedValue({
      _id: 'concl-999',
      category: 'pathology_confirmed_malignancy',
      investigationId: 'inv-001',
    });

    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(spy).toHaveBeenCalled();
      expect(
        screen.getByText(/Clinical conclusion recorded in patient longitudinal health record/i)
      ).toBeInTheDocument();
    });
  });

  // TEST 6: Illegal Status Jumps Blocked in Pipeline UI
  it('blocks illegal status jumps and enables only valid sequential forward steps', () => {
    const handleTransition = vi.fn();

    // 1. When status is 'advised':
    const { rerender } = renderWithProviders(
      <InvestigationPipeline
        currentStatus="advised"
        userRole="specialist"
        onTransitionStatus={handleTransition}
      />
    );

    // "Mark Scheduled" is enabled
    expect(screen.getByTestId('btn-transition-scheduled')).not.toBeDisabled();

    // Illegal jumps from 'advised' are disabled:
    expect(screen.getByTestId('btn-transition-sample-collected')).toBeDisabled();
    expect(screen.getByTestId('btn-transition-report-pending')).toBeDisabled();
    expect(screen.getByTestId('btn-upload-report')).toBeDisabled();
    expect(screen.getByTestId('btn-clinician-review')).toBeDisabled();
    expect(screen.getByTestId('btn-next-action')).toBeDisabled();

    // 2. When status moves to 'report_received':
    rerender(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <LanguageProvider>
            <ToastProvider>
              <MemoryRouter>
                <InvestigationPipeline
                  currentStatus="report_received"
                  userRole="specialist"
                  onTransitionStatus={handleTransition}
                />
              </MemoryRouter>
            </ToastProvider>
          </LanguageProvider>
        </AuthProvider>
      </QueryClientProvider>
    );

    // In report_received: Clinician Review is enabled
    expect(screen.getByTestId('btn-clinician-review')).not.toBeDisabled();
    // Next action is still disabled until review is completed
    expect(screen.getByTestId('btn-next-action')).toBeDisabled();
  });

  // TEST 7: File Upload Validation (Rejects Invalid Types and Oversized Files)
  it('validates uploaded report files: rejects non-PDF/image formats and files over 10MB', async () => {
    renderWithProviders(
      <ReportUploadModal
        isOpen={true}
        onClose={vi.fn()}
        investigation={MOCK_INVESTIGATIONS[0]}
        onUploadSuccess={vi.fn()}
      />
    );

    const fileInput = screen.getByTestId('report-file-input');

    // 1. Test unsupported file type (e.g. .exe / text)
    const invalidFile = new File(['executable content'], 'test.exe', {
      type: 'application/x-msdownload',
    });
    fireEvent.change(fileInput, { target: { files: [invalidFile] } });

    expect(
      screen.getByText(/Invalid file type. Only PDF reports and images/i)
    ).toBeInTheDocument();

    // 2. Test oversized file (> 10MB)
    const largeContent = new Uint8Array(11 * 1024 * 1024);
    const oversizedFile = new File([largeContent], 'huge-report.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(fileInput, { target: { files: [oversizedFile] } });

    expect(
      screen.getByText(/File size exceeds the 10MB limit/i)
    ).toBeInTheDocument();
  });

  // TEST 8: Report Upload Failure & Retry Mechanism, followed by Virus-Scan-Pending State
  it('handles simulated upload failure with retry button, then shows virus-scan-pending state on success', async () => {
    const handleSuccess = vi.fn();

    // First render with simulated upload failure
    const { rerender } = renderWithProviders(
      <ReportUploadModal
        isOpen={true}
        onClose={vi.fn()}
        investigation={MOCK_INVESTIGATIONS[0]}
        onUploadSuccess={handleSuccess}
        simulateUploadFailure={true}
      />
    );

    const fileInput = screen.getByTestId('report-file-input');
    const validFile = new File(['valid pdf content'], 'biopsy-report.pdf', {
      type: 'application/pdf',
    });
    fireEvent.change(fileInput, { target: { files: [validFile] } });

    // Click upload
    const uploadBtn = screen.getByTestId('start-upload-btn');
    fireEvent.click(uploadBtn);

    // Verify upload error and retry button appear
    await waitFor(() => {
      expect(screen.getByTestId('upload-error-banner')).toBeInTheDocument();
      expect(screen.getByTestId('retry-upload-btn')).toBeInTheDocument();
    });

    // Rerender with normal success behavior
    rerender(
      <QueryClientProvider client={createTestQueryClient()}>
        <AuthProvider>
          <LanguageProvider>
            <ToastProvider>
              <MemoryRouter>
                <ReportUploadModal
                  isOpen={true}
                  onClose={vi.fn()}
                  investigation={MOCK_INVESTIGATIONS[0]}
                  onUploadSuccess={handleSuccess}
                  simulateUploadFailure={false}
                />
              </MemoryRouter>
            </ToastProvider>
          </LanguageProvider>
        </AuthProvider>
      </QueryClientProvider>
    );

    // Pick file again and click upload
    const fileInput2 = screen.getByTestId('report-file-input');
    fireEvent.change(fileInput2, { target: { files: [validFile] } });

    const uploadBtn2 = screen.getByTestId('start-upload-btn');
    fireEvent.click(uploadBtn2);

    // Verify virus scan pending banner appears
    await waitFor(() => {
      expect(screen.getByTestId('virus-scan-pending-banner')).toBeInTheDocument();
      expect(screen.getByText(/Virus scan pending.../i)).toBeInTheDocument();
    });
  });

  // TEST 9: Treatment Linkage Form
  it('submits treatment linkage with designated facility, modality, and initiation date', async () => {
    const handleSaved = vi.fn();
    const spy = vi.spyOn(investigationApi, 'createTreatmentLinkage').mockResolvedValue({
      _id: 'treat-888',
      patientId: 'pat-001',
      facilityId: 'fac-001',
      treatmentType: 'surgery',
      status: 'planned',
    });

    renderWithProviders(
      <TreatmentLinkageForm patientId="pat-001" onLinkageSaved={handleSaved} />,
      {
        user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
      }
    );

    const dateInput = screen.getByTestId('treatment-initiation-date-input');
    fireEvent.change(dateInput, { target: { value: '2026-11-25' } });

    const submitBtn = screen.getByTestId('submit-treatment-linkage-btn');
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(spy).toHaveBeenCalled();
      expect(
        screen.getByText(/Treatment protocol linked to patient master oncology record/i)
      ).toBeInTheDocument();
    });
  });
});
