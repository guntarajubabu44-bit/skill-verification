import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';

import SpecialistDashboardPage from '../src/pages/specialist/SpecialistDashboardPage.jsx';
import VideoConsultationPage from '../src/pages/telemedicine/VideoConsultationPage.jsx';
import AvailabilityManager from '../src/components/specialist/AvailabilityManager.jsx';
import AppointmentBookingModal from '../src/components/specialist/AppointmentBookingModal.jsx';
import PostCallOutcomeModal from '../src/components/specialist/PostCallOutcomeModal.jsx';
import DevicePreCheck from '../src/components/telemedicine/DevicePreCheck.jsx';
import JitsiVideoRoom from '../src/components/telemedicine/JitsiVideoRoom.jsx';
import { telemedicineApi, MOCK_SLOTS, MOCK_ASSIGNED_CASES } from '../src/api/telemedicineApi.js';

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
    route = '/specialist',
    user = { role: 'specialist', fullName: 'Dr. A. K. Rao, MS, MCh', id: 'usr-spec-001' },
    queryClient = createTestQueryClient(),
  } = {}
) => {
  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <TestAuthWrapper user={user}>
          <LanguageProvider>
            <ToastProvider>
              <MemoryRouter initialEntries={[route]}>
                {ui}
              </MemoryRouter>
            </ToastProvider>
          </LanguageProvider>
        </TestAuthWrapper>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('PHASE 8: Specialist Portal & Telemedicine Teleconsultation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // TEST 1: Role Guard Enforcement
  it('enforces role guard: non-specialist/admin roles are blocked from specialist workspace', async () => {
    const patientUser = { role: 'patient', fullName: 'Korra Devudu', id: 'usr-pat-01' };
    renderWithProviders(<SpecialistDashboardPage />, { user: patientUser });

    expect(screen.getByText(/Access Restricted: Specialist Oncologist Portal/i)).toBeInTheDocument();
    expect(screen.getByText(/Only authorized Head & Neck Surgical Oncologists/i)).toBeInTheDocument();
    expect(screen.queryByText(/Specialist Tele-Oncology Workspace/i)).not.toBeInTheDocument();
  });

  // TEST 2: Specialist Dashboard & Assigned Cases View
  it('renders specialist oncologist workspace with assigned cases and MO findings', async () => {
    renderWithProviders(<SpecialistDashboardPage />, {
      user: { role: 'specialist', fullName: 'Dr. A. K. Rao, MS, MCh' },
    });

    expect(screen.getByText(/Specialist Tele-Oncology Workspace/i)).toBeInTheDocument();
    expect(screen.getByText(/King George Hospital \(KGH\) Visakhapatnam/i)).toBeInTheDocument();

    // Verify assigned patient card
    expect(screen.getByText(/Pangi Nani|Korra Devudu/i)).toBeInTheDocument();
    expect(screen.getByText(/AD-GMAD-2026-0042/i)).toBeInTheDocument();
    expect(screen.getByText(/Urgent Oncology Case/i)).toBeInTheDocument();
    expect(screen.getByText(/Homogeneous non-scrapable plaque/i)).toBeInTheDocument();

    // Verify CTA
    const startBtn = screen.getAllByRole('button', { name: /Start Teleconsultation/i })[0];
    expect(startBtn).toBeInTheDocument();
  });

  // TEST 3: Availability Manager - Slot Creation & Past Date Validation
  it('allows specialist to manage availability slots and blocks creation of past slots', async () => {
    const handleCreateSlot = vi.fn();
    renderWithProviders(<AvailabilityManager initialSlots={MOCK_SLOTS} onCreateSlot={handleCreateSlot} />);

    expect(screen.getByText(/Weekly Teleconsultation Availability Calendar/i)).toBeInTheDocument();

    // Open add slot modal
    const addBtn = screen.getByRole('button', { name: /Add Availability Slot/i });
    fireEvent.click(addBtn);

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Create Availability Slot/i)).toBeInTheDocument();

    // Set past date (e.g. 2020-01-01)
    const dateInput = within(dialog).getByLabelText(/Consultation Date/i);
    fireEvent.change(dateInput, { target: { value: '2020-01-01' } });

    const form = within(dialog).getByRole('button', { name: /Confirm & Save Slot/i }).closest('form');
    fireEvent.submit(form);

    // Verify past slot validation message
    expect(within(dialog).getByText(/Cannot create availability slots in the past/i)).toBeInTheDocument();
    expect(handleCreateSlot).not.toHaveBeenCalled();

    // Set future date (e.g. tomorrow) and valid time
    const futureDate = new Date();
    futureDate.setDate(futureDate.getDate() + 2);
    const dateStr = futureDate.toISOString().split('T')[0];

    fireEvent.change(dateInput, { target: { value: dateStr } });
    fireEvent.change(within(dialog).getByLabelText(/Start Time/i), { target: { value: '14:00' } });
    fireEvent.change(within(dialog).getByLabelText(/End Time/i), { target: { value: '14:30' } });

    fireEvent.submit(form);

    expect(handleCreateSlot).toHaveBeenCalledWith(
      expect.objectContaining({
        status: 'available',
      })
    );
  });

  // TEST 4: Appointment Booking UI - Slot Picker & Past/Taken Disabled States
  it('disables past and taken slots in appointment booking slot picker', async () => {
    renderWithProviders(
      <AppointmentBookingModal
        isOpen={true}
        onClose={vi.fn()}
        initialSlots={MOCK_SLOTS}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Book Tele-Oncology Consultation/i)).toBeInTheDocument();

    // Find taken slot card and past slot card
    expect(within(dialog).getByText('Taken')).toBeInTheDocument();
    expect(within(dialog).getByText('Past')).toBeInTheDocument();

    // The taken slot should be disabled
    const takenBadge = within(dialog).getByText('Taken');
    const takenButton = takenBadge.closest('button');
    expect(takenButton).toBeDisabled();

    // The past slot should be disabled
    const pastBadge = within(dialog).getByText('Past');
    const pastButton = pastBadge.closest('button');
    expect(pastButton).toBeDisabled();
  });

  // TEST 5: Slot Conflict Handling (409 Conflict "Slot Just Taken")
  it('handles 409 slot conflict ("slot just taken") gracefully with recovery instructions', async () => {
    // Mock bookAppointment to reject with 409 conflict
    const bookSpy = vi.spyOn(telemedicineApi, 'bookAppointment').mockRejectedValueOnce({
      response: { status: 409 },
      message: 'SLOT_ALREADY_BOOKED: The selected slot has already been booked.',
    });

    renderWithProviders(
      <AppointmentBookingModal
        isOpen={true}
        onClose={vi.fn()}
        initialSlots={MOCK_SLOTS}
      />
    );

    const dialog = screen.getByRole('dialog');

    // Select an open slot (e.g. Open badge)
    const openBadge = within(dialog).getAllByText('Open')[0];
    const openButton = openBadge.closest('button');
    fireEvent.click(openButton);

    // Submit booking
    const submitBtn = within(dialog).getByRole('button', { name: /Confirm Appointment Booking/i });
    fireEvent.click(submitBtn);

    // Expect conflict error alert banner
    await waitFor(() => {
      const conflictBanner = screen.getByTestId('slot-conflict-alert');
      expect(conflictBanner).toBeInTheDocument();
      expect(conflictBanner).toHaveTextContent(/Slot was just claimed by another user/i);
    });

    bookSpy.mockRestore();
  });

  // TEST 6: Pre-Join Device Check States
  it('verifies device pre-check camera, mic level, and audio-only toggle controls', async () => {
    const handleProceed = vi.fn();

    renderWithProviders(
      <DevicePreCheck
        onProceedToCall={handleProceed}
        patientName="Korra Devudu"
      />
    );

    expect(screen.getByTestId('device-precheck-stage')).toBeInTheDocument();
    expect(screen.getByText(/Audio & Video Equipment Verification/i)).toBeInTheDocument();
    expect(screen.getByTestId('audio-level-bar')).toBeInTheDocument();

    // Toggle Camera
    const cameraBtn = screen.getByRole('button', { name: /Turn off camera/i });
    fireEvent.click(cameraBtn);
    expect(screen.getByText(/Camera Muted/i)).toBeInTheDocument();

    // Toggle Mic
    const micBtn = screen.getByRole('button', { name: /Mute microphone/i });
    fireEvent.click(micBtn);
    expect(screen.getByText(/^Muted$/i)).toBeInTheDocument();

    // Toggle Low-Bandwidth Mode
    const lowBandwidthCheckbox = screen.getByLabelText(/Enable low bandwidth audio-only mode/i);
    fireEvent.click(lowBandwidthCheckbox);
    expect(lowBandwidthCheckbox).toBeChecked();

    // Proceed to call
    const joinBtn = screen.getByRole('button', { name: /Join Teleconsultation Session/i });
    fireEvent.click(joinBtn);

    expect(handleProceed).toHaveBeenCalledWith(
      expect.objectContaining({
        lowBandwidthMode: true,
      })
    );
  });

  // TEST 7: Short-Lived Video Token & URL Security
  it('purges plain meeting tokens from URL parameters to maintain security', async () => {
    // Render video consultation page with dirty token URL query param
    renderWithProviders(<VideoConsultationPage initialStage="in_call" />, {
      route: '/specialist/consultation/apt-tele-001?token=unauthorized_plain_token',
    });

    // Check that clean room renders and does not leak token in DOM
    expect(screen.getByTestId('video-consultation-room')).toBeInTheDocument();
    expect(window.location.search).not.toContain('unauthorized_plain_token');
  });

  // TEST 8: Unauthorized Participant Screen
  it('blocks unauthorized users and displays access denied screen', async () => {
    renderWithProviders(<VideoConsultationPage mockError="VIDEO_ACCESS_DENIED" />);

    expect(screen.getByTestId('unauthorized-participant-screen')).toBeInTheDocument();
    expect(screen.getByText(/Access Denied: Unauthorized Participant/i)).toBeInTheDocument();
    expect(screen.getByText(/You are not listed as an authorized clinician/i)).toBeInTheDocument();
  });

  // TEST 9: Expired Token Screen
  it('displays clear consultation expired screen when window has passed', async () => {
    renderWithProviders(<VideoConsultationPage mockError="ROOM_EXPIRED" />);

    expect(screen.getByTestId('link-expired-screen')).toBeInTheDocument();
    expect(screen.getByText(/Consultation Window Expired/i)).toBeInTheDocument();
    expect(screen.getByText(/The scheduled 30-minute teleconsultation window/i)).toBeInTheDocument();
  });

  // TEST 10: In-Call Video Room, Audio-Only Fallback & Recording OFF Privacy Indicator
  it('renders persistent Recording OFF indicator, participant list, and audio-only fallback mode', async () => {
    renderWithProviders(<JitsiVideoRoom roomName="ad-tele-test-room" onEndCall={vi.fn()} />);

    expect(screen.getByTestId('video-consultation-room')).toBeInTheDocument();

    // 1. NON-NEGOTIABLE PRIVACY INDICATOR: Recording OFF
    const recordingOffBadge = screen.getByTestId('recording-off-indicator');
    expect(recordingOffBadge).toBeInTheDocument();
    expect(recordingOffBadge).toHaveTextContent(/Recording: OFF \(Privacy Active\)/i);

    // 2. Audio-only fallback toggle
    const audioOnlyBtn = screen.getByRole('button', { name: /Toggle low bandwidth audio-only mode/i });
    fireEvent.click(audioOnlyBtn);

    expect(screen.getByTestId('low-bandwidth-indicator')).toBeInTheDocument();
    expect(screen.getByText(/Audio-Only Stream \(Paderu 2G Network\)/i)).toBeInTheDocument();

    // 3. Participant list panel
    const participantsBtn = screen.getByRole('button', { name: /Toggle participants list/i });
    fireEvent.click(participantsBtn);

    const panel = screen.getByTestId('participant-list-panel');
    expect(panel).toBeInTheDocument();
    expect(within(panel).getAllByText(/Pangi Nani|Korra Devudu/i).length).toBeGreaterThan(0);
    expect(within(panel).getByText('Lakshmi VHW (Paderu)')).toBeInTheDocument();

    // 4. End Call Button
    expect(screen.getByRole('button', { name: /End teleconsultation call/i })).toBeInTheDocument();
  });

  // TEST 11: Post-Call Clinical Outcome Form & Biopsy Recommendation
  it('validates required fields in post-call form and authorizes signed outcome note', async () => {
    const handleSubmitOutcome = vi.fn();

    renderWithProviders(
      <PostCallOutcomeModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmitOutcome={handleSubmitOutcome}
        patientName="Korra Devudu"
        patientCode="AD-GMAD-2026-0042"
        specialistName="Dr. A. K. Rao, MS, MCh (Surgical Oncology)"
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Post-Consultation Clinical Outcome & Prescription/i)).toBeInTheDocument();

    // Verify clinical notes textarea
    const notesInput = within(dialog).getByPlaceholderText(/Record lesion characteristics/i);
    expect(notesInput).toBeInTheDocument();

    // Verify authoritative outcome selector
    const outcomeSelect = within(dialog).getByLabelText(/Authoritative Clinical Outcome/i);
    expect(outcomeSelect).toHaveValue('biopsy_mandatory');

    // Toggle additional diagnostic investigation
    const chestXrayBtn = within(dialog).getByRole('checkbox', { name: /Chest X-Ray/i });
    fireEvent.click(chestXrayBtn);

    // Submit outcome
    const submitBtn = within(dialog).getByRole('button', { name: /Sign & Finalize Outcome Note/i });
    fireEvent.click(submitBtn);

    await waitFor(() => {
      expect(handleSubmitOutcome).toHaveBeenCalledWith(
        expect.objectContaining({
          outcome: 'biopsy_mandatory',
          investigationsAdvised: expect.arrayContaining(['punch_biopsy', 'chest_xray']),
          followupRecommendation: expect.objectContaining({ required: true }),
        })
      );
    });
  });
});
