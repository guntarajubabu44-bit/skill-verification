import React from 'react';
import { describe, it, expect, beforeEach, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { DoctorDetailsPage } from '../src/pages/public/DoctorDetailsPage.jsx';
import { DoctorDashboardPage } from '../src/pages/doctor/DoctorDashboardPage.jsx';
import { DoctorsPage } from '../src/pages/public/DoctorsPage.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { AccessibilityProvider } from '../src/context/AccessibilityContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';

const renderWithProviders = (ui, { route = '/' } = {}) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, cacheTime: 0 } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <AccessibilityProvider>
            <ToastProvider>
              <MemoryRouter initialEntries={[route]}>
                {ui}
              </MemoryRouter>
            </ToastProvider>
          </AccessibilityProvider>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('Doctor Dashboard & Details Implementation', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('aarogya_language', 'en');
  });

  describe('1. Doctors Directory Page (/doctors)', () => {
    it('renders directory heading and list of participating empaneled clinicians', () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctors" element={<DoctorsPage />} />
        </Routes>,
        { route: '/doctors' }
      );

      expect(screen.getByTestId('doctors-page')).toBeInTheDocument();
      expect(screen.getByText(/Participating Doctors & Oncologists|వైద్యుల జాబితా/i)).toBeInTheDocument();
      expect(screen.getByText(/Dr\. K\. Srinivas|శ్రీనివాస్/i)).toBeInTheDocument();
      expect(screen.getByText(/Dr\. V\. Ramana Rao|రమణారావు/i)).toBeInTheDocument();
      expect(screen.getByText(/Dr\. P\. Arundhati|అరుంధతి/i)).toBeInTheDocument();
    });

    it('filters doctors by search query in real-time', () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctors" element={<DoctorsPage />} />
        </Routes>,
        { route: '/doctors' }
      );

      const searchInput = screen.getByTestId('doctor-search-input');
      fireEvent.change(searchInput, { target: { value: 'Arundhati' } });

      expect(screen.getByText(/Dr\. P\. Arundhati|అరుంధతి/i)).toBeInTheDocument();
      expect(screen.queryByText(/Dr\. K\. Srinivas|శ్రీనివాస్/i)).not.toBeInTheDocument();
    });

    it('filters doctors by specialty category chip', () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctors" element={<DoctorsPage />} />
        </Routes>,
        { route: '/doctors' }
      );

      const pathologyChip = screen.getByTestId('filter-pathology');
      fireEvent.click(pathologyChip);

      expect(screen.getByText(/Dr\. P\. Arundhati|అరుంధతి/i)).toBeInTheDocument();
      expect(screen.queryByText(/Dr\. K\. Srinivas|శ్రీనివాస్/i)).not.toBeInTheDocument();
    });
  });

  describe('2. Doctor Details Page (/doctors/:id)', () => {
    it('renders full clinician profile, credentials, APMC reg, and facility details', () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctors/:id" element={<DoctorDetailsPage />} />
        </Routes>,
        { route: '/doctors/dr-k-srinivas' }
      );

      expect(screen.getByTestId('doctor-details-page')).toBeInTheDocument();
      expect(screen.getByRole('heading', { level: 1, name: /Dr\. K\. Srinivas|శ్రీనివాస్/i })).toBeInTheDocument();
      expect(screen.getByText(/APMC\/2014\/48291/i)).toBeInTheDocument();
      expect(screen.getAllByText(/Primary Health Centre G\. Madugula|ప్రాథమిక ఆరోగ్య కేంద్రం/i).length).toBeGreaterThanOrEqual(1);
      expect(screen.getByText(/12\+/i)).toBeInTheDocument(); // 12+ years experience
      expect(screen.getByText(/Oral Potentially Malignant Disorders/i)).toBeInTheDocument();
    });

    it('opens booking confirmation modal and confirms telemedicine slot', async () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctors/:id" element={<DoctorDetailsPage />} />
          <Route path="/telemedicine/consultations/:id" element={<div data-testid="telemedicine-room">Video Room</div>} />
        </Routes>,
        { route: '/doctors/dr-k-srinivas' }
      );

      const bookBtn = screen.getByTestId('book-telemedicine-btn');
      fireEvent.click(bookBtn);

      expect(screen.getByTestId('booking-modal')).toBeInTheDocument();
      expect(screen.getByText(/Confirm Consultation Booking|సంప్రదింపు నిర్ధారణ/i)).toBeInTheDocument();

      const confirmBtn = screen.getByTestId('confirm-booking-btn');
      fireEvent.click(confirmBtn);

      await waitFor(() => {
        expect(screen.getByTestId('telemedicine-room')).toBeInTheDocument();
      });
    });
  });

  describe('3. Doctor Dashboard (/doctor/dashboard)', () => {
    it('renders 4 KPI metric cards and clinician overview', () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
        </Routes>,
        { route: '/doctor/dashboard' }
      );

      expect(screen.getByTestId('doctor-dashboard-page')).toBeInTheDocument();
      expect(screen.getByText(/Pending Reviews|సమీక్ష వేచియున్నవి/i)).toBeInTheDocument();
      expect(screen.getByText(/Today's Tele-Calls|నేటి వీడియో కాల్స్/i)).toBeInTheDocument();
      expect(screen.getByText(/Biopsy Pipeline|బయాప్సీ ఆర్డర్లు/i)).toBeInTheDocument();
      expect(screen.getByText(/Oncology Referrals|రెఫరల్ లింకేజ్/i)).toBeInTheDocument();
    });

    it('toggles telemedicine online availability status', () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
        </Routes>,
        { route: '/doctor/dashboard' }
      );

      const toggleBtn = screen.getByTestId('doctor-online-toggle');
      expect(screen.getByText(/Tele-OPD Available|టెలి-OPD అందుబాటులో ఉంది/i)).toBeInTheDocument();

      fireEvent.click(toggleBtn);
      expect(screen.getByText(/In Physical Clinic|ఆఫ్‌లైన్/i)).toBeInTheDocument();
    });

    it('switches between tabs: review queue, telemedicine, investigations, and weekly schedule', () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
        </Routes>,
        { route: '/doctor/dashboard' }
      );

      // Review Queue Tab
      expect(screen.getByText(/Pangi Nani|Korra Seethamma/i)).toBeInTheDocument();

      // Switch to Telemedicine Tab
      const teleTab = screen.getByTestId('tab-telemedicine');
      fireEvent.click(teleTab);
      expect(screen.getByText(/Today's Tele-Oncology Video Appointments|ఈరోజు షెడ్యూల్ చేయబడిన/i)).toBeInTheDocument();
      expect(screen.getByTestId('start-call-apt-001')).toBeInTheDocument();

      // Switch to Biopsy Investigations Tab
      const invTab = screen.getByTestId('tab-investigations');
      fireEvent.click(invTab);
      expect(screen.getByText(/Tissue Biopsy & Pathology Pipeline|కణజాల బయాప్సీ/i)).toBeInTheDocument();
      expect(screen.getByText(/Oral epithelial dysplasia/i)).toBeInTheDocument();

      // Switch to Schedule Tab
      const schedTab = screen.getByTestId('tab-schedule');
      fireEvent.click(schedTab);
      expect(screen.getByText(/Weekly Availability & Tele-Clinic Slots|వైద్యుల వారపు షెడ్యూల్/i)).toBeInTheDocument();
      expect(screen.getByTestId('save-schedule-btn')).toBeInTheDocument();
    });

    it('navigates to case review from screening queue', async () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
          <Route path="/mo/review/:id" element={<div data-testid="mo-review-page">MO Review Screen</div>} />
        </Routes>,
        { route: '/doctor/dashboard' }
      );

      const reviewBtn = screen.getByTestId('review-btn-scr-001');
      fireEvent.click(reviewBtn);

      await waitFor(() => {
        expect(screen.getByTestId('mo-review-page')).toBeInTheDocument();
      });
    });

    it('navigates to video room from today appointments list', async () => {
      renderWithProviders(
        <Routes>
          <Route path="/doctor/dashboard" element={<DoctorDashboardPage />} />
          <Route path="/telemedicine/consultations/:id" element={<div data-testid="video-consult-room">Video Room Screen</div>} />
        </Routes>,
        { route: '/doctor/dashboard' }
      );

      const teleTab = screen.getByTestId('tab-telemedicine');
      fireEvent.click(teleTab);

      const startCallBtn = screen.getByTestId('start-call-apt-001');
      fireEvent.click(startCallBtn);

      await waitFor(() => {
        expect(screen.getByTestId('video-consult-room')).toBeInTheDocument();
      });
    });
  });
});
