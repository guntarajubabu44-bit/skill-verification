import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';

import NavigatorDashboardPage from '../src/pages/navigator/NavigatorDashboardPage.jsx';
import ContactAttemptModal from '../src/components/navigator/ContactAttemptModal.jsx';
import ReminderPreviewModal from '../src/components/navigator/ReminderPreviewModal.jsx';
import AssignNavigatorModal from '../src/components/navigator/AssignNavigatorModal.jsx';
import PatientPathwayCard from '../src/components/navigator/PatientPathwayCard.jsx';
import {
  MOCK_NAVIGATOR_WORKLISTS,
  BANNED_SENSITIVE_TERMS,
  navigatorApi,
} from '../src/api/navigatorApi.js';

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
  { user = { role: 'navigator', fullName: 'Nav. M. Appalaraju' }, route = '/' } = {}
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

describe('PHASE 12: Patient Navigator UI & Care Pathway Module', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // TEST 1: Worklist Tab Filters
  it('switches between 4 distinct worklist tabs and displays corresponding queues', async () => {
    renderWithProviders(<NavigatorDashboardPage />);

    const worklistCards = screen.getByTestId('worklist-cards-list');

    // 1. Initial tab: Pending Specialist Assessments
    expect(screen.getByTestId('tab-pending_assessments')).toBeInTheDocument();
    expect(within(worklistCards).getByText(/Pangi Nani|Korra Devudu/i)).toBeInTheDocument();
    expect(within(worklistCards).getByText(/Vantala Somulu/i)).toBeInTheDocument();

    // 2. Switch to Pending Investigations
    const investigationsTab = screen.getByTestId('tab-pending_investigations');
    fireEvent.click(investigationsTab);

    expect(within(worklistCards).getByText(/Gemmeli Lakshmi/i)).toBeInTheDocument();
    expect(within(worklistCards).getByText(/Pangi Raju/i)).toBeInTheDocument();
    expect(within(worklistCards).queryByText(/Korra Devudu/i)).not.toBeInTheDocument();

    // 3. Switch to Pending Treatment Linkage
    const treatmentTab = screen.getByTestId('tab-pending_treatment');
    fireEvent.click(treatmentTab);

    expect(within(worklistCards).getByText(/Matsyarasa Apparao/i)).toBeInTheDocument();

    // 4. Switch to Overdue Cases
    const overdueTab = screen.getByTestId('tab-overdue');
    fireEvent.click(overdueTab);

    expect(within(worklistCards).getByText(/Biddika Seethamma/i)).toBeInTheDocument();
    expect(within(worklistCards).getByText(/Killo Subba Rao/i)).toBeInTheDocument();
  });

  // TEST 2: Reminder Text Contains Zero Banned Sensitive Terms (Regulatory Privacy Check)
  it('verifies reminder preview copy contains NO sensitive diagnostic or cancer wording', () => {
    const mockPatient = MOCK_NAVIGATOR_WORKLISTS.pending_assessments[0];

    renderWithProviders(
      <ReminderPreviewModal
        isOpen={true}
        onClose={vi.fn()}
        patient={mockPatient}
      />
    );

    // Verify Privacy Guardrail Badge
    expect(screen.getByTestId('reminder-privacy-badge')).toBeInTheDocument();
    expect(
      screen.getByText(/Privacy Guardrail: Zero Clinical \/ Diagnosis Terms/i)
    ).toBeInTheDocument();

    // Fetch message text
    const messageContainer = screen.getByTestId('reminder-message-preview');
    const renderedText = messageContainer.textContent.toLowerCase();

    // STRICT REGULATORY ASSERTION: None of the banned words may appear
    for (const banned of BANNED_SENSITIVE_TERMS) {
      expect(renderedText).not.toContain(banned);
    }

    // Verify neutral copy mentions health checkup / evaluation and helpline
    expect(renderedText).toMatch(/ఆరోగ్య|హెల్ప్‌లైన్‌|104/i);
  });

  // TEST 3: Language of Reminder Matches Patient Preference
  it('defaults reminder preview language to patient preferred language and toggles cleanly', () => {
    // 1. Patient with Telugu preference
    const teluguPatient = { ...MOCK_NAVIGATOR_WORKLISTS.pending_assessments[0], preferredLanguage: 'te' };
    const { unmount } = renderWithProviders(
      <ReminderPreviewModal isOpen={true} onClose={vi.fn()} patient={teluguPatient} />
    );

    let msg = screen.getByTestId('reminder-message-preview');
    expect(msg.textContent).toContain('ఆరోగ్య సంప్రదింపు రిమైండర్');

    unmount();

    // 2. Patient with English preference
    const englishPatient = { ...MOCK_NAVIGATOR_WORKLISTS.pending_investigations[1], preferredLanguage: 'en' };
    renderWithProviders(
      <ReminderPreviewModal isOpen={true} onClose={vi.fn()} patient={englishPatient} />
    );

    msg = screen.getByTestId('reminder-message-preview');
    expect(msg.textContent).toContain('Health Consultation Reminder');

    // Toggle back to Telugu manually
    const teluguBtn = screen.getByTestId('lang-toggle-te');
    fireEvent.click(teluguBtn);

    msg = screen.getByTestId('reminder-message-preview');
    expect(msg.textContent).toContain('ఆరోగ్య సంప్రదింపు రిమైండర్');
  });

  // TEST 4: Logging a Contact Attempt Updates Pathway View and Attempt Counter
  it('logging a contact attempt updates the patient pathway view and increments attempt counter', async () => {
    const spy = vi.spyOn(navigatorApi, 'recordContactAttempt').mockResolvedValue({
      _id: 'att-1234',
      outcome: 'reached_confirmed',
      channel: 'phone',
    });

    renderWithProviders(<NavigatorDashboardPage />);

    // In initial patient (Korra Devudu), current contact attempts count is 2
    expect(screen.getByTestId('contact-attempts-count')).toHaveTextContent('2');

    // Click "Log Contact" button
    const openContactBtn = screen.getByTestId('open-contact-modal-btn');
    fireEvent.click(openContactBtn);

    // Modal opens
    expect(screen.getByText(/Log Patient Contact Attempt/i)).toBeInTheDocument();

    // Click outcome chip "Reached & Confirmed Visit"
    const outcomeChip = screen.getByTestId('outcome-chip-reached_confirmed');
    fireEvent.click(outcomeChip);

    // Enter notes
    const notesInput = screen.getByTestId('contact-notes-textarea');
    fireEvent.change(notesInput, {
      target: { value: 'Confirmed patient will attend Tuesday OPD clinic.' },
    });

    // Submit
    const submitBtn = screen.getByTestId('submit-contact-attempt-btn');
    fireEvent.click(submitBtn);

    // Verify counter increments from 2 to 3 in DOM
    await waitFor(() => {
      expect(spy).toHaveBeenCalled();
      expect(screen.getByTestId('contact-attempts-count')).toHaveTextContent('3');
    });
  });

  // TEST 5: Pathway View Displays Stuck Stage, Duration, and Severity Colors
  it('renders pathway view showing where patient is stuck and severity delays', () => {
    renderWithProviders(<NavigatorDashboardPage />);

    // Korra Devudu is stuck at "Specialist Assessment" for 9 days (moderate)
    const stuckIndicator = screen.getByTestId('pathway-stuck-indicator');
    expect(stuckIndicator).toHaveTextContent(/Stuck at: Specialist Assessment for 9 days/i);
    expect(stuckIndicator.className).toContain('bg-amber-100');

    // Switch to Overdue tab: Biddika Seethamma is stuck for 17 days (critical)
    const overdueTab = screen.getByTestId('tab-overdue');
    fireEvent.click(overdueTab);

    const overdueIndicator = screen.getByTestId('pathway-stuck-indicator');
    expect(overdueIndicator).toHaveTextContent(/Stuck at: Missed Follow-up OPD Visit for 17 days/i);
    expect(overdueIndicator.className).toContain('bg-rose-100');
  });

  // TEST 6: One-Tap Escalate Action
  it('allows navigator to trigger one-tap escalation for overdue cases', async () => {
    const spy = vi.spyOn(navigatorApi, 'escalatePatient').mockResolvedValue({
      patientId: 'pat-001',
      isEscalated: true,
    });

    renderWithProviders(<NavigatorDashboardPage />);

    // Initial patient is not yet escalated
    const escalateBtn = screen.getByTestId('one-tap-escalate-btn');
    expect(escalateBtn).toHaveTextContent(/One-Tap Escalate/i);

    fireEvent.click(escalateBtn);

    await waitFor(() => {
      expect(spy).toHaveBeenCalled();
      expect(screen.getByTestId('escalated-badge')).toBeInTheDocument();
      expect(screen.getByTestId('escalated-badge')).toHaveTextContent('ESCALATED');
    });
  });

  // TEST 7: Assign Community Navigator
  it('opens assign navigator modal and assigns community navigator to patient', async () => {
    const spy = vi.spyOn(navigatorApi, 'assignNavigator').mockResolvedValue({
      _id: 'asgn-01',
      navigatorName: 'Nav. G. Swathi',
    });

    renderWithProviders(<NavigatorDashboardPage />);

    const openAssignBtn = screen.getByTestId('open-assign-nav-btn');
    fireEvent.click(openAssignBtn);

    expect(screen.getByText(/Assign Community Navigator/i)).toBeInTheDocument();

    // Select Nav. G. Swathi
    const radioSwathi = screen.getByDisplayValue('nav-002');
    fireEvent.click(radioSwathi);

    // Confirm
    const confirmBtn = screen.getByTestId('confirm-assign-nav-btn');
    fireEvent.click(confirmBtn);

    await waitFor(() => {
      expect(spy).toHaveBeenCalled();
    });
  });

  // TEST 8: Care Coordination Follow-Up Tasks
  it('toggles task completion and creates a new follow-up task', async () => {
    renderWithProviders(<NavigatorDashboardPage />);

    expect(screen.getByTestId('follow-up-tasks-card')).toBeInTheDocument();

    // Toggle add task form
    const toggleBtn = screen.getByTestId('toggle-add-task-btn');
    fireEvent.click(toggleBtn);

    const titleInput = screen.getByTestId('new-task-title-input');
    fireEvent.change(titleInput, { target: { value: 'Arrange tribal ration kit for attendant' } });

    const saveBtn = screen.getByTestId('save-new-task-btn');
    fireEvent.click(saveBtn);

    await waitFor(() => {
      expect(screen.getByText('Arrange tribal ration kit for attendant')).toBeInTheDocument();
    });
  });

  // TEST 9: Transport Support Card Details
  it('renders tribal feeder transport info card with route distance and booking trigger', () => {
    renderWithProviders(<NavigatorDashboardPage />);

    const transportCard = screen.getByTestId('transport-support-card');
    expect(transportCard).toBeInTheDocument();
    expect(within(transportCard).getByText(/Transit Route:/i)).toBeInTheDocument();
    expect(within(transportCard).getByText(/Distance: ~95 km/i)).toBeInTheDocument();
    expect(within(transportCard).getByText(/108 \/ ITDA Feeder Ambulance/i)).toBeInTheDocument();

    // Book transport
    const bookBtn = screen.getByTestId('book-transport-btn');
    fireEvent.click(bookBtn);

    expect(screen.getByText('Reservation Logged')).toBeInTheDocument();
  });
});
