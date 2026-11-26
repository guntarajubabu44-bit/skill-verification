import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';
import { SocketProvider, useSocket } from '../src/context/SocketContext.jsx';

import PatientReferralsPage from '../src/pages/patient/PatientReferralsPage.jsx';
import HospitalReferralsPage from '../src/pages/hospital/HospitalReferralsPage.jsx';
import ReferralTracker from '../src/components/referral/ReferralTracker.jsx';
import ReferralSlipModal from '../src/components/referral/ReferralSlipModal.jsx';
import MissedVisitModal from '../src/components/referral/MissedVisitModal.jsx';
import RescheduleCancelModal from '../src/components/referral/RescheduleCancelModal.jsx';
import NotificationCenter from '../src/components/notification/NotificationCenter.jsx';
import { referralApi, MOCK_REFERRALS, MOCK_FACILITIES } from '../src/api/referralApi.js';
import { MOCK_SLOTS } from '../src/api/telemedicineApi.js';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
    },
  });

// Test harness with customizable auth state
const TestAuthWrapper = ({ user, children }) => {
  const { login, logout } = useAuth();

  React.useEffect(() => {
    if (user) {
      login(user);
    } else {
      logout();
    }
  }, [user]);

  return <>{children}</>;
};

const renderWithProviders = (
  ui,
  {
    route = '/referrals',
    user = { role: 'patient', fullName: 'Korra Devudu', id: 'usr-pat-01' },
    queryClient = createTestQueryClient(),
  } = {}
) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TestAuthWrapper user={user}>
          <LanguageProvider>
            <ToastProvider>
              <SocketProvider>
                <MemoryRouter initialEntries={[route]}>
                  {ui}
                </MemoryRouter>
              </SocketProvider>
            </ToastProvider>
          </LanguageProvider>
        </TestAuthWrapper>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('PHASE 9: Appointments & Referrals Management', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // TEST 1: Policy Error UI - Reschedule / Cancel within 4-hour window
  it('enforces appointment policy: blocks reschedule/cancel within 4 hours of appointment', async () => {
    // Appointment scheduled within 2 hours (< 4 hours)
    const urgentAppointment = {
      appointmentId: 'apt-urgent-01',
      appointmentCode: 'APT-2026-9999',
      scheduledStart: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString(),
      patientName: 'Korra Devudu',
    };

    renderWithProviders(
      <RescheduleCancelModal
        isOpen={true}
        onClose={vi.fn()}
        mode="reschedule"
        appointment={urgentAppointment}
        slots={MOCK_SLOTS}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Policy Limit \/ నిబంధన:/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/This appointment is scheduled within the next 4 hours and cannot be modified online/i)).toBeInTheDocument();

    // Confirm button must be disabled
    const submitBtn = within(dialog).getByRole('button', { name: /Confirm Reschedule/i });
    expect(submitBtn).toBeDisabled();
  });

  // TEST 2: Referral Tracker Status Timeline
  it('renders complete 5-step status timeline with stages and priority badges', async () => {
    const referral = MOCK_REFERRALS[1]; // status: 'appointment_booked' (Step 3)

    renderWithProviders(<ReferralTracker referral={referral} />);

    expect(screen.getByTestId(`referral-tracker-${referral._id}`)).toBeInTheDocument();
    expect(screen.getByText('Pangi Somamma (52 Yrs • female)')).toBeInTheDocument();
    expect(screen.getByText(/King George Hospital/i)).toBeInTheDocument();

    // Verify all 5 steps exist
    expect(screen.getByTestId('timeline-step-created')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-step-accepted')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-step-appointment_booked')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-step-attended')).toBeInTheDocument();
    expect(screen.getByTestId('timeline-step-assessed')).toBeInTheDocument();

    // Step 3 is current
    const step3 = screen.getByTestId('timeline-step-appointment_booked');
    expect(within(step3).getByText(/Slot Booked/i)).toBeInTheDocument();
  });

  // TEST 3: Illegal Status Actions Hidden/Disabled
  it('ensures illegal status transitions cannot complete referral directly at creation', async () => {
    renderWithProviders(<HospitalReferralsPage />, {
      user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
    });

    // In ref-001 (status: 'created'), notice that completion is locked
    expect(screen.getByTestId('complete-disabled-notice')).toBeInTheDocument();
    expect(screen.getByText(/Completion locked until clinical assessment/i)).toBeInTheDocument();

    // There should NOT be an active "Completed & Assessed" badge on unassessed referrals
    const createdItem = screen.getByTestId(`hospital-referral-item-ref-001`);
    expect(within(createdItem).queryByText(/Completed & Assessed/i)).not.toBeInTheDocument();
  });

  // TEST 4: Hospital Staff Actions - Accept Referral & Record Attendance
  it('allows hospital reception staff to confirm referral and record patient clinic attendance', async () => {
    vi.spyOn(referralApi, 'acceptReferral').mockResolvedValue({ status: 'accepted' });
    vi.spyOn(referralApi, 'recordAttendance').mockResolvedValue({ status: 'attended' });

    renderWithProviders(<HospitalReferralsPage />, {
      user: { role: 'specialist', fullName: 'Dr. A. K. Rao' },
    });

    // Action 1: Confirm & Accept Referral for ref-001 (which is status 'created')
    const acceptBtn = screen.getByRole('button', { name: /Confirm & Accept Referral/i });
    expect(acceptBtn).toBeInTheDocument();
    fireEvent.click(acceptBtn);

    // ref-001 moves to accepted
    await waitFor(() => {
      const refItem = screen.getByTestId('hospital-referral-item-ref-001');
      expect(within(refItem).getByText(/Status:/i)).toBeInTheDocument();
      expect(within(refItem).getByText(/accepted/i)).toBeInTheDocument();
    });

    // Action 2: Record Patient Attendance for ref-002 (which is status 'appointment_booked')
    const ref2Item = screen.getByTestId('hospital-referral-item-ref-002');
    const attendanceBtn = within(ref2Item).getByRole('button', { name: /Record Patient Attendance/i });
    expect(attendanceBtn).toBeInTheDocument();
    fireEvent.click(attendanceBtn);

    // ref-002 moves to attended
    await waitFor(() => {
      expect(within(ref2Item).getByText(/attended/i)).toBeInTheDocument();
    });
  });

  // TEST 5: Hospital Staff - Record Missed Visit with Reason Picker
  it('opens missed visit dialog, records transport/other reason, and logs missed visit', async () => {
    const handleMissedSubmit = vi.fn();

    renderWithProviders(
      <MissedVisitModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmitMissed={handleMissedSubmit}
        referral={MOCK_REFERRALS[0]}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Record Missed Hospital Visit/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/Pangi Nani|Korra Devudu/i)).toBeInTheDocument();

    // Select reason: lack of transport
    const transportRadio = within(dialog).getByRole('radio', { name: /Lack of transport/i });
    fireEvent.click(transportRadio);
    expect(transportRadio).toHaveAttribute('aria-checked', 'true');

    // Add notes
    const notesInput = within(dialog).getByPlaceholderText(/Spoke with ASHA worker/i);
    fireEvent.change(notesInput, { target: { value: 'Road blocked due to hill landslide.' } });

    // Submit
    const submitBtn = within(dialog).getByRole('button', { name: /Confirm Missed Visit/i });
    fireEvent.click(submitBtn);

    expect(handleMissedSubmit).toHaveBeenCalledWith(
      expect.objectContaining({
        reasonKey: 'transport_unavailable',
        reasonText: expect.stringContaining('Road blocked due to hill landslide.'),
      })
    );
  });

  // TEST 6: Printable Bilingual Referral Slip with QR Code and Privacy Guardrail
  it('renders printable bilingual referral slip with patient ID, QR code, and privacy-safe indications', async () => {
    renderWithProviders(
      <ReferralSlipModal
        isOpen={true}
        onClose={vi.fn()}
        referral={MOCK_REFERRALS[0]}
      />
    );

    const slip = screen.getByTestId('printable-referral-slip');
    expect(slip).toBeInTheDocument();

    // Bilingual Header
    expect(within(slip).getByText(/AAROGYA DRISHTI OFFICIAL REFERRAL SLIP/i)).toBeInTheDocument();
    expect(within(slip).getByText(/టెర్షియరీ ఆంకాలజీ ఆసుపత్రి రెఫరల్ పత్రము/i)).toBeInTheDocument();

    // Core Identifiers
    expect(within(slip).getByText('REF-2026-8812')).toBeInTheDocument();
    expect(within(slip).getByText(/Pangi Nani|Korra Devudu/i)).toBeInTheDocument();
    expect(within(slip).getByText(/King George Hospital/i)).toBeInTheDocument();
    expect(within(slip).getByText('URGENT')).toBeInTheDocument();

    // QR Code
    expect(within(slip).getByTestId('referral-qr-code')).toBeInTheDocument();

    // Privacy Guardrail: Ensure only non-sensitive triage indication is printed
    expect(within(slip).getByText(/Secondary consultation for Oral Potentially Malignant Disorder/i)).toBeInTheDocument();
    expect(within(slip).queryByText(/biopsy margin necrosis/i)).toBeNull();
  });

  // TEST 7: In-App Notification Center via Socket.IO
  it('displays notification badge, unread items, overdue warning banner, and mark-as-read actions', async () => {
    renderWithProviders(<NotificationCenter />);

    // Bell button and unread count badge
    const bellBtn = screen.getByTestId('notification-bell-btn');
    const badge = screen.getByTestId('unread-notif-badge');
    expect(badge).toBeInTheDocument();
    expect(badge).toHaveTextContent('3'); // 3 unread initial notifications

    // Click bell to open panel
    fireEvent.click(bellBtn);

    const panel = screen.getByTestId('notification-panel');
    expect(panel).toBeInTheDocument();

    // Overdue warning banner
    expect(screen.getByTestId('overdue-case-banner')).toBeInTheDocument();
    expect(screen.getByText(/Overdue Urgent Cases Active/i)).toBeInTheDocument();

    // Notification items
    expect(within(panel).getByText(/Urgent Referral Received/i)).toBeInTheDocument();

    // Mark single notification as read
    const notifItem = screen.getByTestId('notif-item-notif-001');
    fireEvent.click(notifItem);

    // Mark all as read
    const markAllBtn = within(panel).getByRole('button', { name: /Mark all as read/i });
    fireEvent.click(markAllBtn);

    // Unread badge is removed
    expect(screen.queryByTestId('unread-notif-badge')).not.toBeInTheDocument();
  });

  // TEST 8: Real-Time Notification & Reconnect Behavior
  it('handles real-time socket notification dispatch and reconnect status toggle', async () => {
    // Custom test component testing real-time socket events
    const TestConsumer = () => {
      const { addNotification } = useSocket();
      return (
        <div>
          <button
            type="button"
            onClick={() =>
              addNotification({
                id: 'realtime-notif-99',
                title: 'Live Referral Update',
                messageEn: 'Specialist accepted referral in real-time.',
                priority: 'urgent',
              })
            }
          >
            Emit Live Event
          </button>
          <NotificationCenter />
        </div>
      );
    };

    renderWithProviders(<TestConsumer />);

    // Emit live event
    const emitBtn = screen.getByRole('button', { name: /Emit Live Event/i });
    fireEvent.click(emitBtn);

    // Open notification center
    fireEvent.click(screen.getByTestId('notification-bell-btn'));

    // Verify newly arrived notification is in the list
    expect(screen.getByText('Live Referral Update')).toBeInTheDocument();
    expect(screen.getByText('Specialist accepted referral in real-time.')).toBeInTheDocument();

    // Test Reconnect status toggle
    const statusPill = screen.getByTestId('socket-connection-status');
    expect(statusPill).toHaveTextContent(/Demo/i);

    fireEvent.click(statusPill);
    expect(statusPill).toHaveTextContent(/Reconnecting\.\.\./i);
  });

  // TEST 9: Patient Directory - Search & Mandal Filters
  it('filters tertiary facilities by specialty and agency mandal distance', async () => {
    renderWithProviders(<PatientReferralsPage />);

    const directory = screen.getByTestId('facilities-directory-section');
    expect(within(directory).getByText(/Tertiary Cancer Care Facilities Directory/i)).toBeInTheDocument();
    expect(within(directory).getByText('King George Hospital (KGH) Visakhapatnam')).toBeInTheDocument();
    expect(within(directory).getByText('District Hospital Paderu')).toBeInTheDocument();

    // Filter by Mandal: "Paderu"
    const mandalSelect = within(directory).getByLabelText(/Filter by Mandal/i);
    fireEvent.change(mandalSelect, { target: { value: 'Paderu' } });

    expect(within(directory).getByText('District Hospital Paderu')).toBeInTheDocument();
    expect(within(directory).queryByText('King George Hospital (KGH) Visakhapatnam')).not.toBeInTheDocument();
  });
});
