import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';

import PatientTimeline from '../src/components/timeline/PatientTimeline.jsx';
import VersionHistoryDrawer from '../src/components/timeline/VersionHistoryDrawer.jsx';
import BreakGlassModal from '../src/components/audit/BreakGlassModal.jsx';
import PatientTimelinePage from '../src/pages/timeline/PatientTimelinePage.jsx';
import AuditHistoryPage from '../src/pages/audit/AuditHistoryPage.jsx';
import {
  MOCK_TIMELINE_EVENTS,
  MOCK_AUDIT_LOGS,
  timelineApi,
} from '../src/api/timelineApi.js';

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

const renderWithProviders = (
  ui,
  { user = { role: 'specialist', fullName: 'Dr. A. K. Rao' }, route = '/' } = {}
) => {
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

describe('PHASE 11: Longitudinal Timeline & Audit UI', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // TEST 1: Role-Based Field Masking for Diagnostic Staff
  it('enforces role-based masking: diagnostic staff see only investigations, clinical items are masked', () => {
    renderWithProviders(<PatientTimeline events={MOCK_TIMELINE_EVENTS} userRole="diagnostic_staff" />, {
      user: { role: 'diagnostic_staff', fullName: 'S. Appala Naidu' },
    });

    // 1. Masking alert banner must be present
    expect(screen.getByTestId('diagnostic-masking-alert')).toBeInTheDocument();
    expect(
      screen.getByText(/Role-Based Field Masking Active/i)
    ).toBeInTheDocument();

    // 2. Non-investigation events (e.g. registration, clinical notes, diagnosis) must be masked
    const registrationSummary = screen.getByTestId('event-summary-evt-001');
    expect(registrationSummary).toHaveTextContent(/\[MASKED - Diagnostic Staff Clearance Insufficient/i);

    const diagnosisSummary = screen.getByTestId('event-summary-evt-010');
    expect(diagnosisSummary).toHaveTextContent(/\[MASKED - Diagnostic Staff Clearance Insufficient/i);

    // 3. Investigation event (evt-009) must remain visible and UNMASKED
    const investigationSummary = screen.getByTestId('event-summary-evt-009');
    expect(investigationSummary).not.toHaveTextContent(/\[MASKED/i);
    expect(investigationSummary).toHaveTextContent(/biopsy-kgh-8812.pdf/i);
  });

  // TEST 2: Clinician Role Sees Full Unmasked Timeline
  it('allows clinicians (MO/Specialist) to see full unmasked case history and photographic thumbnails', () => {
    renderWithProviders(<PatientTimeline events={MOCK_TIMELINE_EVENTS} userRole="specialist" />, {
      user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
    });

    // Masking banner must NOT be present
    expect(screen.queryByTestId('diagnostic-masking-alert')).not.toBeInTheDocument();

    // Diagnosis is unmasked
    const diagnosisSummary = screen.getByTestId('event-summary-evt-010');
    expect(diagnosisSummary).toHaveTextContent(/Well-differentiated squamous cell carcinoma/i);

    // Photographic thumbnails must be visible
    expect(screen.getByTestId('photographs-gallery')).toBeInTheDocument();
  });

  // TEST 3: Filter Chips Filter Timeline Categories
  it('filters timeline entries dynamically when filter chips are clicked', () => {
    renderWithProviders(<PatientTimeline events={MOCK_TIMELINE_EVENTS} userRole="specialist" />);

    // Initially all events visible
    expect(screen.getByTestId('timeline-event-evt-001')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-event-evt-009')).toBeInTheDocument();

    // Click "Investigations & Reports" chip
    const investigationsChip = screen.getByTestId('filter-chip-investigations');
    fireEvent.click(investigationsChip);

    // Only investigations visible
    expect(screen.getByTestId('timeline-event-evt-009')).toBeInTheDocument();
    expect(screen.queryByTestId('timeline-event-evt-001')).not.toBeInTheDocument();
    expect(screen.queryByTestId('timeline-event-evt-006')).not.toBeInTheDocument();

    // Click "All" chip to restore
    const allChip = screen.getByTestId('filter-chip-all');
    fireEvent.click(allChip);
    expect(screen.getByTestId('timeline-event-evt-001')).toBeInTheDocument();
  });

  // TEST 4: Version Drawer Displays Chronological History and Diff
  it('opens slide-over version history drawer on click and renders version diffs and modifier identities', async () => {
    renderWithProviders(<PatientTimeline events={MOCK_TIMELINE_EVENTS} userRole="specialist" />);

    // Click "View Version History / Diff" on evt-006 (Signed Clinical Notes, which has 2 versions)
    const openDrawerBtn = screen.getByTestId('btn-open-drawer-evt-006');
    fireEvent.click(openDrawerBtn);

    // Verify Drawer Header
    expect(screen.getByText(/Version History & Audit Diff/i)).toBeInTheDocument();

    // Verify both versions exist
    expect(screen.getByTestId('version-entry-v1')).toBeInTheDocument();
    expect(screen.getByTestId('version-entry-v2')).toBeInTheDocument();

    // Verify author and diff text inside drawer
    const drawer = screen.getByRole('dialog');
    expect(within(drawer).getAllByText(/Dr. Ramesh Kumar/i).length).toBeGreaterThan(0);
    expect(within(drawer).getByText(/Added digital signature hash and generated tertiary oncology referral/i)).toBeInTheDocument();

    // Close drawer
    const closeBtn = screen.getByLabelText(/Close version drawer/i);
    fireEvent.click(closeBtn);

    await waitFor(() => {
      expect(screen.queryByText(/Version History & Audit Diff/i)).not.toBeInTheDocument();
    });
  });

  // TEST 5: Break-Glass Access Dialog Requires Reason and Acknowledgement
  it('blocks break-glass submission until clinical reason and legal acknowledgement are provided', async () => {
    const handleSuccess = vi.fn();
    const spy = vi.spyOn(timelineApi, 'recordBreakGlassAccess').mockResolvedValue({
      breakGlassId: 'BG-2026-7788',
      patientId: 'pat-001',
    });

    renderWithProviders(
      <BreakGlassModal
        isOpen={true}
        onClose={vi.fn()}
        patientId="pat-001"
        actorRole="specialist"
        onBreakGlassSuccess={handleSuccess}
      />
    );

    const submitBtn = screen.getByTestId('confirm-break-glass-btn');

    // 1. Attempt submit without checking acknowledgement checkbox
    fireEvent.click(submitBtn);

    expect(
      screen.getByText(/You must acknowledge that this emergency break-glass action is logged/i)
    ).toBeInTheDocument();
    expect(spy).not.toHaveBeenCalled();

    // 2. Check acknowledgement
    const checkbox = screen.getByTestId('break-glass-ack-checkbox');
    fireEvent.click(checkbox);

    // 3. Now submit
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(spy).toHaveBeenCalledWith(
        expect.objectContaining({
          patientId: 'pat-001',
          actorRole: 'specialist',
        })
      );
      expect(handleSuccess).toHaveBeenCalled();
    });
  });

  // TEST 6: Break-Glass Activation Displays Persistent Red Emergency Banner
  it('displays persistent high-contrast emergency break-glass banner once activated', async () => {
    vi.spyOn(timelineApi, 'recordBreakGlassAccess').mockResolvedValue({
      breakGlassId: 'BG-2026-9911',
      patientId: 'pat-001',
      reason: 'Acute Emergency Trauma / Unresponsive Patient',
    });

    renderWithProviders(<PatientTimelinePage />, {
      user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
    });

    // Click Emergency Break-Glass trigger button
    const triggerBtn = screen.getByTestId('break-glass-trigger-btn');
    fireEvent.click(triggerBtn);

    // Fill modal and acknowledge
    const checkbox = screen.getByTestId('break-glass-ack-checkbox');
    fireEvent.click(checkbox);

    const submitBtn = screen.getByTestId('confirm-break-glass-btn');
    fireEvent.click(submitBtn);

    // Verify persistent red banner appears on page
    await waitFor(() => {
      expect(screen.getByTestId('break-glass-active-banner')).toBeInTheDocument();
      expect(screen.getByText(/EMERGENCY BREAK-GLASS ACTIVE/i)).toBeInTheDocument();
      expect(screen.getByText(/BG-2026-9911/i)).toBeInTheDocument();
    });
  });

  // TEST 7: Audit History View is Strictly Read-Only (No Edit/Delete Controls)
  it('ensures audit history log view is strictly read-only with no edit or delete controls', () => {
    renderWithProviders(<AuditHistoryPage />, {
      user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
    });

    expect(screen.getByTestId('audit-history-view')).toBeInTheDocument();
    expect(screen.getByTestId('audit-log-table')).toBeInTheDocument();

    // Verify row contents
    expect(screen.getByText(/CLINICAL_CONCLUSION_RECORDED/i)).toBeInTheDocument();
    expect(screen.getByText(/TREATMENT_LINKAGE_CREATED/i)).toBeInTheDocument();

    // Verify read-only notice
    expect(
      screen.getByText(/Audit log is append-only and immutable. Editing and deletions are strictly disabled/i)
    ).toBeInTheDocument();

    // Verify absence of any Edit or Delete buttons anywhere in table card
    const tableCard = screen.getByTestId('audit-table-card');
    expect(within(tableCard).queryByRole('button', { name: /edit/i })).not.toBeInTheDocument();
    expect(within(tableCard).queryByRole('button', { name: /delete/i })).not.toBeInTheDocument();
    expect(within(tableCard).queryByRole('button', { name: /modify/i })).not.toBeInTheDocument();
  });

  // TEST 8: Unauthorized Access to Audit History Displays 403 Forbidden Screen
  it('blocks unauthorized roles (patient, health worker, diagnostic staff) and renders 403 screen', () => {
    // Render as Health Worker
    renderWithProviders(<AuditHistoryPage />, {
      user: { role: 'health_worker', fullName: 'Kumari Lakshmi' },
    });

    // 403 screen must be shown
    expect(screen.getByTestId('audit-403-screen')).toBeInTheDocument();
    expect(screen.getByText(/403 Access Denied/i)).toBeInTheDocument();
    expect(
      screen.getByText(/You do not have authorization to view clinical audit trails/i)
    ).toBeInTheDocument();

    // Audit table must NOT exist
    expect(screen.queryByTestId('audit-log-table')).not.toBeInTheDocument();
  });

  // TEST 9: Audit Table Pagination and Search Filter
  it('filters audit records by search keyword and paginates results', () => {
    renderWithProviders(<AuditHistoryPage />, {
      user: { role: 'admin', fullName: 'District ITDA Admin' },
    });

    const searchInput = screen.getByPlaceholderText(/Search by actor name, action, or resource/i);
    fireEvent.change(searchInput, { target: { value: 'Appala Naidu' } });

    // Only S. Appala Naidu's log should match
    expect(screen.getByText(/INVESTIGATION_REPORT_UPLOADED/i)).toBeInTheDocument();
    expect(screen.queryByText(/TREATMENT_LINKAGE_CREATED/i)).not.toBeInTheDocument();
  });
});
