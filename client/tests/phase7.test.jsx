import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import '../src/i18n/i18n.js';
import { AuthProvider, useAuth } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';

import MoQueuePage from '../src/pages/mo/MoQueuePage.jsx';
import MoCaseReviewPage from '../src/pages/mo/MoCaseReviewPage.jsx';
import ImageGalleryCompare from '../src/components/mo/ImageGalleryCompare.jsx';
import SignReviewModal from '../src/components/mo/SignReviewModal.jsx';
import RecaptureModal from '../src/components/mo/RecaptureModal.jsx';
import CreateReferralModal from '../src/components/mo/CreateReferralModal.jsx';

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
    route = '/mo/queue',
    user = { role: 'mo', fullName: 'Dr. V. S. Ramana, MD', id: 'usr-mo-01' },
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

describe('PHASE 7: PHC Medical Officer Portal & Clinical Review', () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // TEST 1: Role Guard Enforcement
  it('enforces role guard: non-MO/admin users cannot access MO portal screens', async () => {
    // 1. Patient role attempting to access Queue
    const patientUser = { role: 'patient', fullName: 'Korra Devudu', id: 'usr-pat-01' };
    const { unmount } = renderWithProviders(<MoQueuePage />, { user: patientUser });

    expect(screen.getByText(/Access Restricted: Medical Officer Portal/i)).toBeInTheDocument();
    expect(screen.getByText(/You do not have authorization to view or sign clinical reviews/i)).toBeInTheDocument();
    expect(screen.queryByText(/PHC Medical Officer Review Queue/i)).not.toBeInTheDocument();

    unmount();

    // 2. VHW role attempting to access Case Review Page
    const vhwUser = { role: 'vhw', fullName: 'Lakshmi VHW', id: 'usr-vhw-01' };
    renderWithProviders(<MoCaseReviewPage />, { user: vhwUser, route: '/mo/review/6735e1234567890abcdef042' });

    expect(screen.getByText(/Access Restricted: Medical Officer Portal/i)).toBeInTheDocument();
    expect(screen.getByText(/Medical Officer or Administrator role required/i)).toBeInTheDocument();
    expect(screen.queryByTestId('clinician-decision-panel')).not.toBeInTheDocument();
  });

  // TEST 2: MO Review Queue Table & SLA Filters
  it('renders review queue table with SLA indicators, filters, and empty state', async () => {
    renderWithProviders(<MoQueuePage />, {
      user: { role: 'mo', fullName: 'Dr. V. S. Ramana, MD' },
    });

    // Verify title and header presence
    expect(screen.getByText(/PHC Medical Officer Review Queue/i)).toBeInTheDocument();
    expect(screen.getByText(/Assigned Facility:/i)).toBeInTheDocument();

    // Verify SLA badges in table
    // Korra Devudu is urgent with 32h elapsed -> SLA Breached (> 24h)
    expect(screen.getByText(/SLA Breached \(32h\)/i)).toBeInTheDocument();
    // Gemmeli Apparao is routine with 6h elapsed -> On Track (6h)
    expect(screen.getByText(/On Track \(6h\)/i)).toBeInTheDocument();

    // Verify initial count (4 mock items)
    expect(screen.getByText('Korra Devudu')).toBeInTheDocument();
    expect(screen.getByText('Pangi Somamma')).toBeInTheDocument();

    // Filter by Village: "Nurmati"
    const villageInput = screen.getByPlaceholderText(/Village \(e\.g\. Nurmati\)\.\.\./i);
    fireEvent.change(villageInput, { target: { value: 'Nurmati' } });

    expect(screen.getByText('Korra Devudu')).toBeInTheDocument();
    expect(screen.queryByText('Pangi Somamma')).not.toBeInTheDocument();

    // Clear filter
    fireEvent.change(villageInput, { target: { value: '' } });
    expect(screen.getByText('Pangi Somamma')).toBeInTheDocument();

    // Filter by Priority: "Urgent Priority"
    const prioritySelect = screen.getByLabelText(/Filter by priority level/i);
    fireEvent.change(prioritySelect, { target: { value: 'urgent' } });

    expect(screen.getByText('Korra Devudu')).toBeInTheDocument(); // urgent
    expect(screen.getByText('Killo Ramu')).toBeInTheDocument(); // urgent
    expect(screen.queryByText('Pangi Somamma')).not.toBeInTheDocument(); // soon

    // Filter by Status that has no matches -> Empty State
    const statusSelect = screen.getByLabelText(/Filter by review status/i);
    fireEvent.change(statusSelect, { target: { value: 'completed' } });

    expect(screen.getByText(/No Review Cases Pending/i)).toBeInTheDocument();
    expect(screen.getByText(/All screenings matching the current filters have been reviewed/i)).toBeInTheDocument();
  });

  // TEST 3: Image Gallery & Side-by-Side Comparison
  it('supports image gallery zoom, rotate, and side-by-side comparative inspection', async () => {
    const images = [
      {
        id: 'img-1',
        siteTag: 'cheek',
        siteName: 'Right Buccal Mucosa',
        url: 'https://placehold.co/600x450?text=Buccal+Mucosa',
        caption: 'White plaque on buccal mucosa',
      },
      {
        id: 'img-2',
        siteTag: 'tongue',
        siteName: 'Lateral Border of Tongue',
        url: 'https://placehold.co/600x450?text=Lateral+Tongue',
        caption: 'Lateral tongue border',
      },
    ];

    renderWithProviders(<ImageGalleryCompare images={images} />);

    // Verify initial single view stage
    expect(screen.getByTestId('single-image-stage')).toBeInTheDocument();
    expect(screen.getByText(/Site: Right Buccal Mucosa/i)).toBeInTheDocument();
    expect(screen.getByText('100%')).toBeInTheDocument();

    // Zoom in
    const zoomInBtn = screen.getByRole('button', { name: /Zoom in/i });
    fireEvent.click(zoomInBtn);
    expect(screen.getByText('125%')).toBeInTheDocument();

    // Zoom out
    const zoomOutBtn = screen.getByRole('button', { name: /Zoom out/i });
    fireEvent.click(zoomOutBtn);
    expect(screen.getByText('100%')).toBeInTheDocument();

    // Reset zoom and rotation
    const resetBtn = screen.getByRole('button', { name: /Reset zoom and rotation/i });
    fireEvent.click(resetBtn);
    expect(screen.getByText('100%')).toBeInTheDocument();

    // Switch to Side-by-Side Compare Mode
    const compareBtn = screen.getByRole('button', { name: /Toggle side-by-side compare/i });
    expect(compareBtn).toHaveTextContent(/Compare Side-by-Side/i);
    fireEvent.click(compareBtn);

    // Verify side-by-side stage is rendered
    expect(screen.getByTestId('side-by-side-stage')).toBeInTheDocument();
    expect(screen.getByText(/Image A \(Primary Inspection\)/i)).toBeInTheDocument();
    expect(screen.getByText(/Image B \(Comparative Reference\)/i)).toBeInTheDocument();

    // Exit compare mode
    fireEvent.click(screen.getByRole('button', { name: /Toggle side-by-side compare/i }));
    expect(screen.queryByTestId('side-by-side-stage')).not.toBeInTheDocument();
    expect(screen.getByTestId('single-image-stage')).toBeInTheDocument();
  });

  // TEST 4: Cognitive Separation: AI Advisory vs Clinician Decision Panels Never Merged
  it('ensures AI Advisory and Clinician Decision panels are rendered in separate DOM containers and never merged', async () => {
    renderWithProviders(<MoCaseReviewPage />, {
      route: '/mo/review/6735e1234567890abcdef042',
      user: { role: 'mo', fullName: 'Dr. V. S. Ramana, MD' },
    });

    const aiPanel = screen.getByTestId('ai-result-panel');
    const clinicianPanel = screen.getByTestId('clinician-decision-panel');

    // 1. Both panels must be present in the document
    expect(aiPanel).toBeInTheDocument();
    expect(clinicianPanel).toBeInTheDocument();

    // 2. Neither panel may be an ancestor or descendant of the other
    expect(aiPanel.contains(clinicianPanel)).toBe(false);
    expect(clinicianPanel.contains(aiPanel)).toBe(false);

    // 3. AI panel contains statutory non-clinical disclaimer and AI Advisory label
    expect(within(aiPanel).getByText(/NOT FOR CLINICAL USE - AI advisory only/i)).toBeInTheDocument();
    expect(within(aiPanel).getByText(/^AI advisory$/i)).toBeInTheDocument();

    // 4. Clinician panel contains authoritative clinician badge and signing flow
    expect(within(clinicianPanel).getByText(/Clinician decision/i)).toBeInTheDocument();
    expect(within(clinicianPanel).getByRole('heading', { level: 3, name: /Dr\. V\. S\. Ramana/i })).toBeInTheDocument();
    expect(within(clinicianPanel).getByRole('button', { name: /Sign Clinical Note/i })).toBeInTheDocument();

    // 5. Clinician panel must NOT contain the AI disclaimer text as its own label
    expect(within(clinicianPanel).queryByText(/NOT FOR CLINICAL USE - AI advisory only/i)).toBeNull();
  });

  // TEST 5: Disagree with AI Requires Documented Clinical Rationale
  it('enforces mandatory clinical rationale when clinician disagrees with AI advisory', async () => {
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
    expect(screen.getByText(/Clinical disagreement with AI advisory requires a documented rationale \(min 5 characters\)\./i)).toBeInTheDocument();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();

    // Enter short rationale (< 5 chars)
    fireEvent.change(rationaleInput, { target: { value: 'No' } });
    fireEvent.click(signBtn);
    expect(screen.getByText(/Clinical disagreement with AI advisory requires a documented rationale/i)).toBeInTheDocument();

    // Enter valid clinical rationale (>= 5 chars)
    fireEvent.change(rationaleInput, {
      target: { value: 'Frictional keratosis due to sharp lower molar crown; not true leukoplakia.' },
    });

    // Click sign again -> SignReviewModal opens
    fireEvent.click(signBtn);
    expect(screen.getByRole('dialog')).toBeInTheDocument();
    expect(screen.getByText(/Confirm Legal Clinical Signature/i)).toBeInTheDocument();
  });

  // TEST 6: Sign Note Lock & Immutability Audit Trail
  it('locks clinical note into read-only mode after signing with audit metadata', async () => {
    renderWithProviders(<MoCaseReviewPage />, {
      route: '/mo/review/6735e1234567890abcdef042',
      user: { role: 'mo', fullName: 'Dr. V. S. Ramana, MBBS, MD' },
    });

    // Form is currently editable
    expect(screen.getByRole('button', { name: /Sign Clinical Note \(v1\)/i })).toBeInTheDocument();
    expect(screen.queryByTestId('signed-note-readonly')).not.toBeInTheDocument();

    // Open Sign Modal
    fireEvent.click(screen.getByRole('button', { name: /Sign Clinical Note \(v1\)/i }));

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Authorizing Clinician:/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/APMC\/2018\/48921/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/PHC G\. Madugula/i)).toBeInTheDocument();

    // Confirm legal signature
    const confirmBtn = within(dialog).getByRole('button', { name: /Sign & Lock Note/i });
    fireEvent.click(confirmBtn);

    // Modal closes and note enters locked read-only state
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.getByTestId('signed-note-readonly')).toBeInTheDocument();
    expect(screen.getByText(/Locked for Audit/i)).toBeInTheDocument();
    expect(screen.getByText(/Signed Note \(Locked v1\)/i)).toBeInTheDocument();

    // Form inputs and "Sign Clinical Note" button are no longer present
    expect(screen.queryByRole('button', { name: /Sign Clinical Note \(v1\)/i })).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText(/Document anatomical site/i)).not.toBeInTheDocument();

    // "Amend Note" button is present to create Version 2
    expect(screen.getByRole('button', { name: /Amend Note \(Create Version 2\)/i })).toBeInTheDocument();
  });

  // TEST 7: Amend Note Flow
  it('creates Version 2 when clinician chooses to amend a signed note', async () => {
    renderWithProviders(<MoCaseReviewPage />, {
      route: '/mo/review/6735e1234567890abcdef042',
      user: { role: 'mo', fullName: 'Dr. V. S. Ramana, MBBS, MD' },
    });

    // Step 1: Sign the note to get into locked state
    fireEvent.click(screen.getByRole('button', { name: /Sign Clinical Note \(v1\)/i }));
    fireEvent.click(screen.getByRole('button', { name: /Sign & Lock Note/i }));
    expect(screen.getByTestId('signed-note-readonly')).toBeInTheDocument();

    // Step 2: Click Amend Note
    const amendBtn = screen.getByRole('button', { name: /Amend Note \(Create Version 2\)/i });
    fireEvent.click(amendBtn);

    // Form is now unlocked in Version 2 mode
    expect(screen.queryByTestId('signed-note-readonly')).not.toBeInTheDocument();
    expect(screen.getByText(/Draft Note \(v2\)/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Sign Clinical Note \(v2\)/i })).toBeInTheDocument();
  });

  // TEST 8: Create Referral Modal Validation
  it('validates referral modal requirements and dispatches referral order', async () => {
    const handleReferral = vi.fn();

    renderWithProviders(
      <CreateReferralModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmitReferral={handleReferral}
        patientName="Korra Devudu"
        patientCode="AD-GMAD-2026-0042"
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Create Oncology Specialist Referral/i)).toBeInTheDocument();
    expect(within(dialog).getByText(/AD-GMAD-2026-0042/i)).toBeInTheDocument();

    // Clear reason to trigger validation error
    const reasonTextarea = within(dialog).getByPlaceholderText(/Detail suspected lesion morphology/i);
    fireEvent.change(reasonTextarea, { target: { value: '   ' } });

    const submitBtn = within(dialog).getByRole('button', { name: /Authorize Referral/i });
    fireEvent.click(submitBtn);

    expect(within(dialog).getByText(/Clinical reason for referral is mandatory and must be at least 5 characters/i)).toBeInTheDocument();
    expect(handleReferral).not.toHaveBeenCalled();

    // Provide valid reason and submit
    fireEvent.change(reasonTextarea, {
      target: { value: 'Urgent histopathological punch biopsy indicated for persistent right cheek lesion.' },
    });
    fireEvent.click(submitBtn);

    expect(handleReferral).toHaveBeenCalledWith(
      expect.objectContaining({
        specialty: 'Head & Neck Surgical Oncology',
        priority: 'urgent',
        reasonText: 'Urgent histopathological punch biopsy indicated for persistent right cheek lesion.',
      })
    );
  });

  // TEST 9: Image Recapture Request Flow
  it('allows requesting image recapture with specific anatomical site tags and instructions', async () => {
    const handleRecapture = vi.fn();

    renderWithProviders(
      <RecaptureModal
        isOpen={true}
        onClose={vi.fn()}
        onSubmitRecapture={handleRecapture}
      />
    );

    const dialog = screen.getByRole('dialog');
    expect(within(dialog).getByText(/Request Image Recapture/i)).toBeInTheDocument();

    // Check site tags
    const tongueTag = within(dialog).getByRole('checkbox', { name: /Tongue/i });
    fireEvent.click(tongueTag);

    const submitBtn = within(dialog).getByRole('button', { name: /Submit Recapture Request/i });
    fireEvent.click(submitBtn);

    expect(handleRecapture).toHaveBeenCalledWith(
      expect.objectContaining({
        siteTags: expect.arrayContaining(['cheek', 'tongue']),
        reason: expect.stringContaining('Severe motion blur and saliva flash glare'),
      })
    );
  });

  // TEST 10: Optimistic Locking Conflict Handling
  it('renders conflict banner when concurrent update is detected and allows dismissal', async () => {
    renderWithProviders(<MoCaseReviewPage initialConflict={true} />, {
      route: '/mo/review/6735e1234567890abcdef042',
      user: { role: 'mo', fullName: 'Dr. V. S. Ramana, MD' },
    });

    // Conflict banner is rendered
    const banner = screen.getByTestId('optimistic-lock-banner');
    expect(banner).toBeInTheDocument();
    expect(banner).toHaveTextContent(/Conflict detected: This screening was recently updated by another clinician/i);

    // Dismiss button dismisses the banner
    const dismissBtn = within(banner).getByRole('button', { name: /Dismiss/i });
    fireEvent.click(dismissBtn);

    expect(screen.queryByTestId('optimistic-lock-banner')).not.toBeInTheDocument();
  });
});
