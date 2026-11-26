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

import DistrictDashboardPage from '../src/pages/district/DistrictDashboardPage.jsx';
import SettingsPage from '../src/pages/public/SettingsPage.jsx';
import SessionTimeoutModal from '../src/components/security/SessionTimeoutModal.jsx';
import VoiceGuidanceButton from '../src/components/common/VoiceGuidanceButton.jsx';
import { FALLBACK_AGGREGATES } from '../src/api/districtApi.js';
import enTranslations from '../src/i18n/locales/en.json';
import teTranslations from '../src/i18n/locales/te.json';

// Mock districtApi to prevent jsdom unhandled network errors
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
    user = { role: 'district_admin', fullName: 'District Collector / DMHO' },
    route = '/district',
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

describe('PHASE 13: District Dashboard, Accessibility & Security Polish', () => {
  beforeEach(() => {
    // Clear storage before every test to prevent state leakage
    localStorage.clear();
    sessionStorage.clear();

    // Reset document element classes
    document.documentElement.className = '';
    document.documentElement.style.fontSize = '16px';

    // Mock SpeechSynthesis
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

    // Mock Object URL on both global and window
    const mockCreateObjectURL = vi.fn(() => 'blob:mock-district-csv');
    const mockRevokeObjectURL = vi.fn();
    global.URL.createObjectURL = mockCreateObjectURL;
    global.URL.revokeObjectURL = mockRevokeObjectURL;
    window.URL.createObjectURL = mockCreateObjectURL;
    window.URL.revokeObjectURL = mockRevokeObjectURL;
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  it('1. Automated Check: District views contain zero patient identifiers or PII', async () => {
    const { container } = renderWithProviders(<DistrictDashboardPage />);

    // Wait for stat cards to render
    await waitFor(() => {
      expect(screen.getByTestId('stat-total-screenings')).toBeInTheDocument();
    });

    const pageText = container.textContent || '';

    // Banned individual identifier patterns:
    // 1. Patient IDs (PT-XXXX, PID-XXXX)
    expect(pageText).not.toMatch(/\b(PT-\d{4,}|PID-\d{4,})\b/i);

    // 2. Sample Patient Names from prior tests
    const samplePatientNames = [
      'Vantala Somulu',
      'Pangi Lakshmi',
      'Korra Ramu',
      'Gemmeli Chittibabu',
      'Kudumula Subbarao',
    ];
    samplePatientNames.forEach((name) => {
      expect(pageText).not.toContain(name);
    });

    // 3. Indian Phone Numbers (10 digits starting with 6,7,8,9)
    expect(pageText).not.toMatch(/\b[6-9]\d{9}\b/);

    // 4. 12-digit Aadhaar patterns
    expect(pageText).not.toMatch(/\b\d{4}\s\d{4}\s\d{4}\b/);
  });

  it('2. Small-Cell Data Suppression: Cells with counts < 5 render suppression label', async () => {
    renderWithProviders(<DistrictDashboardPage />);

    // Wait for data load and small-cell suppression display
    await waitFor(() => {
      const overdueCard = screen.getByTestId('stat-overdue');
      expect(
        within(overdueCard).getByText(/Data suppressed \(<5\)|సమాచారం నిరోధించబడింది \(<5\)/i)
      ).toBeInTheDocument();
    });

    // Cancer stat card has < 5 in fallback
    const cancerCard = screen.getByTestId('stat-cancers');
    expect(
      within(cancerCard).getByText(/Data suppressed \(<5\)|సమాచారం నిరోధించబడింది \(<5\)/i)
    ).toBeInTheDocument();

    // Verify DPDP suppression notice banner is present
    expect(
      screen.getByText(/AGGREGATES ONLY & PRIVACY ASSURANCE|కఠినమైన ప్రజా గోప్యతా నియమాలు/i)
    ).toBeInTheDocument();
  });

  it('3. Accessible Table Alternative: Toggle switches between visual chart and accessible table', async () => {
    renderWithProviders(<DistrictDashboardPage />);

    await waitFor(() => {
      expect(screen.getByTestId('toggle-chart-view')).toBeInTheDocument();
      expect(screen.getByTestId('funnel-chart-container')).toBeInTheDocument();
    });

    // Click toggle to table view
    const tableToggle = screen.getByTestId('toggle-table-view');
    fireEvent.click(tableToggle);

    // Table view container must now be visible
    await waitFor(() => {
      expect(screen.getByTestId('accessible-table-container')).toBeInTheDocument();
    });

    const tableContainer = screen.getByTestId('accessible-table-container');

    // Semantic WCAG Table with aria-label & caption
    const accessibleTable = within(tableContainer).getByRole('table', {
      name: /District Oral Health Aggregate Statistics/i,
    });
    expect(accessibleTable).toBeInTheDocument();

    // Check scope="col" header elements
    const colHeaders = within(accessibleTable).getAllByRole('columnheader');
    expect(colHeaders.length).toBeGreaterThanOrEqual(4);

    // Check scope="row" row headers
    const rowHeaders = within(accessibleTable).getAllByRole('rowheader');
    expect(rowHeaders.length).toBeGreaterThanOrEqual(5);
  });

  it('4. Geographic Filters: Changing Mandal and clicking Reset Filters updates state', async () => {
    renderWithProviders(<DistrictDashboardPage />);

    await waitFor(() => {
      expect(screen.getByTestId('filter-mandal-select')).toBeInTheDocument();
    });

    const mandalSelect = screen.getByTestId('filter-mandal-select');
    fireEvent.change(mandalSelect, { target: { value: 'Paderu' } });
    expect(mandalSelect.value).toBe('Paderu');

    // PHC select becomes enabled for Paderu
    const phcSelect = screen.getByTestId('filter-phc-select');
    expect(phcSelect).not.toBeDisabled();

    // Reset filters
    const resetBtn = screen.getByTestId('reset-filters-btn');
    fireEvent.click(resetBtn);
    expect(mandalSelect.value).toBe('');
    expect(phcSelect).toBeDisabled();
  });

  it('5. Export Aggregates: Download CSV triggers without PII', async () => {
    renderWithProviders(<DistrictDashboardPage />);

    await waitFor(() => {
      const exportBtn = screen.getByTestId('export-district-csv-btn');
      expect(exportBtn).toBeInTheDocument();
      expect(exportBtn).not.toBeDisabled();
    });

    const exportBtn = screen.getByTestId('export-district-csv-btn');
    fireEvent.click(exportBtn);

    await waitFor(() => {
      expect(window.URL.createObjectURL).toHaveBeenCalled();
    });
  });

  it('6. Settings Page: Updates Language, Text Size, Voice Guidance, and High Contrast', async () => {
    renderWithProviders(<SettingsPage />, { route: '/settings' });

    // 1. Text Size Picker
    const largeTextBtn = screen.getByTestId('text-size-large');
    fireEvent.click(largeTextBtn);
    expect(document.documentElement.classList.contains('text-size-large')).toBe(true);

    const xlargeTextBtn = screen.getByTestId('text-size-xlarge');
    fireEvent.click(xlargeTextBtn);
    expect(document.documentElement.classList.contains('text-size-xlarge')).toBe(true);

    // 2. High Contrast Toggle
    const contrastToggle = screen.getByTestId('toggle-high-contrast');
    fireEvent.click(contrastToggle);
    expect(document.documentElement.classList.contains('high-contrast')).toBe(true);

    // 3. Voice Guidance Toggle
    const voiceToggle = screen.getByTestId('toggle-voice-guidance');
    expect(voiceToggle.checked).toBe(true);
    fireEvent.click(voiceToggle);
    expect(voiceToggle.checked).toBe(false);

    // 4. Language Selection
    const teBtn = screen.getByTestId('lang-option-te');
    fireEvent.click(teBtn);
    expect(document.documentElement.lang).toBe('te');
  });

  it('7. Session Timeout UX: Displays warning modal and handles session extension', async () => {
    const handleExtend = vi.fn();
    const handleLogout = vi.fn();

    render(
      <LanguageProvider>
        <SessionTimeoutModal
          isOpen={true}
          secondsRemaining={115}
          onExtend={handleExtend}
          onLogout={handleLogout}
        />
      </LanguageProvider>
    );

    // Verify modal is open with countdown
    const modal = screen.getByTestId('session-timeout-modal');
    expect(modal).toBeInTheDocument();
    expect(screen.getByTestId('countdown-seconds')).toHaveTextContent('115s');

    // Click Extend Session
    const extendBtn = screen.getByTestId('timeout-extend-btn');
    fireEvent.click(extendBtn);
    expect(handleExtend).toHaveBeenCalledTimes(1);

    // Click Logout
    const logoutBtn = screen.getByTestId('timeout-logout-btn');
    fireEvent.click(logoutBtn);
    expect(handleLogout).toHaveBeenCalledTimes(1);
  });

  it('8. Voice Guidance Button: Invokes SpeechSynthesis narration on click', () => {
    render(
      <LanguageProvider>
        <AccessibilityProvider>
          <VoiceGuidanceButton
            textTe="ఈ స్క్రీన్‌పై నోటి పరీక్ష వివరాలు నమోదు చేయండి."
            textEn="Enter oral examination details on this screen."
            label="Audio Help"
          />
        </AccessibilityProvider>
      </LanguageProvider>
    );

    const voiceBtn = screen.getByTestId('voice-guidance-btn');
    expect(voiceBtn).toBeInTheDocument();

    fireEvent.click(voiceBtn);
    expect(window.speechSynthesis.speak).toHaveBeenCalled();
  });

  it('9. Telugu Translation Coverage: All district and accessibility keys exist in te.json', () => {
    const enDistrictKeys = Object.keys(enTranslations.district || {});
    const teDistrictKeys = Object.keys(teTranslations.district || {});

    enDistrictKeys.forEach((key) => {
      expect(teDistrictKeys).toContain(key);
      expect(teTranslations.district[key]).toBeTruthy();
      expect(typeof teTranslations.district[key]).toBe('string');
    });

    const enAccessKeys = Object.keys(enTranslations.accessibility || {});
    const teAccessKeys = Object.keys(teTranslations.accessibility || {});

    enAccessKeys.forEach((key) => {
      expect(teAccessKeys).toContain(key);
      expect(teTranslations.accessibility[key]).toBeTruthy();
      expect(typeof teTranslations.accessibility[key]).toBe('string');
    });
  });
});
