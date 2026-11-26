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

import Button from '../src/components/common/Button.jsx';
import Card from '../src/components/common/Card.jsx';
import StatCard from '../src/components/common/StatCard.jsx';
import Badge from '../src/components/common/Badge.jsx';
import DisclaimerBanner from '../src/components/common/DisclaimerBanner.jsx';
import LanguageToggle from '../src/components/common/LanguageToggle.jsx';
import Header from '../src/components/layout/Header.jsx';
import Footer from '../src/components/layout/Footer.jsx';
import MouthViewer3D from '../src/components/3d/MouthViewer3D.jsx';
import HomePage from '../src/pages/public/HomePage.jsx';
import LoginPage from '../src/pages/public/LoginPage.jsx';
import RegisterPage from '../src/pages/public/RegisterPage.jsx';
import App from '../src/App.jsx';
import { publicApi } from '../src/api/publicApi.js';

const createTestQueryClient = () =>
  new QueryClient({
    defaultOptions: {
      queries: {
        retry: false,
        cacheTime: 0,
      },
    },
  });

const renderWithProviders = (ui, { route = '/', queryClient = createTestQueryClient() } = {}) => {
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

describe('PHASE 2: Design System & Public Frontend Tests', () => {
  beforeEach(() => {
    localStorage.clear();
    i18n.changeLanguage('en');
    vi.restoreAllMocks();
    vi.spyOn(publicApi, 'getPublicStats').mockResolvedValue({
      totalScreenings: 462,
      doctorReviews: 184,
      referrals: 28,
      completedAppointments: 22,
      pendingInvestigations: 6,
    });
  });

  afterEach(() => {
    vi.clearAllMocks();
  });

  describe('1. Design System Shared Components', () => {
    it('Button renders different variants, handles loading state and has 44px min touch target', () => {
      const { rerender } = render(<Button variant="primary">Click Me</Button>);
      const btn = screen.getByRole('button', { name: /click me/i });
      expect(btn).toBeInTheDocument();
      expect(btn.className).toContain('bg-brand-teal');
      expect(btn.className).toContain('min-h-[44px]');

      rerender(<Button variant="accent">Accent</Button>);
      expect(screen.getByRole('button', { name: /accent/i }).className).toContain('bg-brand-orange');

      rerender(<Button isLoading>Loading Action</Button>);
      const loadingBtn = screen.getByRole('button');
      expect(loadingBtn).toBeDisabled();
      expect(loadingBtn.querySelector('svg')).toBeInTheDocument(); // Spinner
    });

    it('Card renders children with styling and borders', () => {
      render(
        <Card className="custom-class" data-testid="test-card">
          <p>Card Content</p>
        </Card>
      );
      const card = screen.getByTestId('test-card');
      expect(card).toBeInTheDocument();
      expect(card.className).toContain('bg-white');
      expect(card.className).toContain('custom-class');
      expect(screen.getByText('Card Content')).toBeInTheDocument();
    });

    it('StatCard handles loading skeleton, real zero values honestly, and error state', () => {
      const { rerender } = render(
        <StatCard title="Active Screenings" isLoading={true} />
      );
      // Loading state should show skeleton
      expect(document.querySelector('.animate-pulse')).toBeInTheDocument();

      // Honest zero state
      rerender(
        <StatCard title="Active Screenings" value={0} subtitle="Village encounters" />
      );
      expect(screen.getByText('Active Screenings')).toBeInTheDocument();
      expect(screen.getByText('0')).toBeInTheDocument();
      expect(screen.getByText('Village encounters')).toBeInTheDocument();

      // Non-zero formatted value
      rerender(
        <StatCard title="Active Screenings" value={1420} subtitle="Village encounters" />
      );
      expect(screen.getByText('1,420')).toBeInTheDocument();

      // Honest error state
      rerender(
        <StatCard title="Active Screenings" isError={true} errorText="Unable to load statistics" />
      );
      expect(screen.getByText('Unable to load statistics')).toBeInTheDocument();
    });

    it('Badge renders variants with optional status dot', () => {
      const { rerender } = render(<Badge variant="teal">Active</Badge>);
      expect(screen.getByText('Active')).toBeInTheDocument();
      expect(screen.getByText('Active').className).toContain('bg-brand-teal-50');

      rerender(<Badge variant="warning" dot>High Risk</Badge>);
      expect(screen.getByText('High Risk')).toBeInTheDocument();
      expect(screen.getByText('High Risk').querySelector('span')).toHaveClass('rounded-full');
    });

    it('DisclaimerBanner renders mandatory Clinical, Demo, and AI Advisory notices', () => {
      const { rerender } = render(<DisclaimerBanner variant="clinical" />);
      expect(screen.getByRole('banner')).toHaveTextContent(/NOT FOR CLINICAL USE/i);
      expect(screen.getByRole('banner')).toHaveTextContent(/INVESTIGATIONAL PROTOTYPE/i);

      rerender(<DisclaimerBanner variant="demo" />);
      expect(screen.getByRole('note')).toHaveTextContent(/DEMO MODE \/ SYNTHETIC DATA/i);

      rerender(<DisclaimerBanner variant="ai" />);
      expect(screen.getByRole('alert')).toHaveTextContent(/NOT FOR CLINICAL USE — AI ADVISORY ONLY/i);
    });
  });

  describe('2. Navigation & Responsive Header/Footer', () => {
    it('Header displays brand logo, public links, and hides Profile/Settings when unauthenticated', () => {
      renderWithProviders(<Header />);

      expect(screen.getByText(/AAROGYA DRISHTI/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /^home$/i })).toHaveAttribute('href', '/');
      expect(screen.getByRole('link', { name: /^about us$/i })).toHaveAttribute('href', '/about');
      expect(screen.getByRole('link', { name: /^services$/i })).toHaveAttribute('href', '/services');
      expect(screen.getByRole('link', { name: /^health workers$/i })).toHaveAttribute('href', '/health-workers');
      expect(screen.getByRole('link', { name: /^hospitals$/i })).toHaveAttribute('href', '/hospitals');
      expect(screen.getByRole('link', { name: /^doctors$/i })).toHaveAttribute('href', '/doctors');
      expect(screen.getByRole('link', { name: /^contact$/i })).toHaveAttribute('href', '/contact');
      expect(screen.getByRole('link', { name: /^registration$/i })).toHaveAttribute('href', '/register');

      // Profile & Settings must NOT be visible when not logged in
      expect(screen.queryByRole('link', { name: /^profile$/i })).not.toBeInTheDocument();
      expect(screen.queryByRole('link', { name: /^settings$/i })).not.toBeInTheDocument();
    });

    it('Mobile hamburger menu toggles mobile drawer navigation', () => {
      renderWithProviders(<Header />);

      const hamburgerBtn = screen.getByLabelText(/toggle navigation menu/i);
      expect(hamburgerBtn).toBeInTheDocument();
      expect(hamburgerBtn).toHaveAttribute('aria-expanded', 'false');

      fireEvent.click(hamburgerBtn);
      expect(hamburgerBtn).toHaveAttribute('aria-expanded', 'true');

      // Mobile links should now be visible in drawer
      const registerLinks = screen.getAllByRole('link', { name: /registration/i });
      expect(registerLinks.length).toBeGreaterThanOrEqual(1);

      fireEvent.click(hamburgerBtn);
      expect(hamburgerBtn).toHaveAttribute('aria-expanded', 'false');
    });

    it('Footer renders quick links, legal DPDP links, and prototype notice', () => {
      renderWithProviders(<Footer />);

      expect(screen.getByText(/ITDA Paderu, Alluri Sitharama Raju District/i)).toBeInTheDocument();
      expect(screen.getByRole('link', { name: /DPDP Act 2023/i })).toHaveAttribute('href', '/privacy');
      expect(screen.getByRole('link', { name: /Medical Device Disclaimer/i })).toHaveAttribute('href', '/terms');
      expect(screen.getByText(/Investigational decision-support prototype/i)).toBeInTheDocument();
    });
  });

  describe('3. Live Public Statistics Integration', () => {
    it('HomePage loads and displays live operational statistics from GET /api/v1/public/stats', async () => {
      vi.spyOn(publicApi, 'getPublicStats').mockResolvedValueOnce({
        totalScreenings: 462,
        doctorReviews: 184,
        referrals: 28,
        completedAppointments: 22,
        pendingInvestigations: 6,
      });

      renderWithProviders(<HomePage />);

      // Initially shows loading or elements
      await waitFor(() => {
        expect(screen.getByText('462')).toBeInTheDocument();
        expect(screen.getByText('184')).toBeInTheDocument();
        expect(screen.getByText('28')).toBeInTheDocument();
        expect(screen.getByText('22')).toBeInTheDocument();
        expect(screen.getByText('6')).toBeInTheDocument();
      });

      expect(screen.getByText(/Real-Time Platform Performance/i)).toBeInTheDocument();
      expect(screen.getByText(/Village encounters/i)).toBeInTheDocument();
      expect(screen.getByText(/PHC signed notes/i)).toBeInTheDocument();
    });

    it('HomePage displays honest real zeros when the platform has zero counts', async () => {
      vi.spyOn(publicApi, 'getPublicStats').mockResolvedValueOnce({
        totalScreenings: 0,
        doctorReviews: 0,
        referrals: 0,
        completedAppointments: 0,
        pendingInvestigations: 0,
      });

      renderWithProviders(<HomePage />);

      await waitFor(() => {
        const zeros = screen.getAllByText('0');
        expect(zeros.length).toBe(5);
      });
    });

    it('HomePage displays honest error message when API call fails', async () => {
      vi.spyOn(publicApi, 'getPublicStats').mockRejectedValue(new Error('Network Failed'));

      renderWithProviders(<HomePage />);

      await waitFor(() => {
        const errorMessages = screen.getAllByText(/Unable to load live statistics at this time/i);
        expect(errorMessages.length).toBeGreaterThanOrEqual(1);
      });
    });
  });

  describe('4. Bilingual Internationalization (Telugu & English)', () => {
    it('LanguageToggle switches all text between English and Telugu', async () => {
      renderWithProviders(<LanguageToggle />);

      // Default is English in this test run
      expect(screen.getByRole('button', { name: /switch language/i })).toHaveTextContent('English');

      // Click Language Toggle to switch to Telugu
      const toggleBtn = screen.getByRole('button', { name: /switch language/i });
      fireEvent.click(toggleBtn);

      await waitFor(() => {
        expect(i18n.language).toBe('te');
        expect(document.documentElement.lang).toBe('te');
        expect(document.body.classList.contains('font-telugu')).toBe(true);
      });
      expect(toggleBtn).toHaveTextContent('తెలుగు');

      // Click toggle again to switch back to English
      fireEvent.click(toggleBtn);

      await waitFor(() => {
        expect(i18n.language).toBe('en');
        expect(document.documentElement.lang).toBe('en');
        expect(document.body.classList.contains('font-telugu')).toBe(false);
      });

      expect(toggleBtn).toHaveTextContent('English');
    });
  });

  describe('5. Interactive 3D Mouth Cavity Model & 2D SVG Fallback', () => {
    it('Renders 3D anatomical viewer with all 5 oral cavity zones', () => {
      renderWithProviders(<MouthViewer3D />);

      expect(screen.getByText(/Anatomical Triage Zone/i)).toBeInTheDocument();
      expect(screen.getByText(/Tongue \(Lateral Border\)/i)).toBeInTheDocument();

      // Region buttons exist
      expect(screen.getByRole('button', { name: /^Tongue/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Buccal/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Hard/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Gingiva/i })).toBeInTheDocument();
      expect(screen.getByRole('button', { name: /^Floor/i })).toBeInTheDocument();

      // Selecting Buccal Cheeks updates inspection panel
      fireEvent.click(screen.getByRole('button', { name: /^Buccal/i }));
      expect(screen.getByText(/Buccal Mucosa \(Cheeks\)/i)).toBeInTheDocument();
      expect(screen.getByText(/Highest Agency Risk/i)).toBeInTheDocument();
      expect(screen.getByText(/ఖైనీ, గుట్కా నమలడం వల్ల బుగ్గ లోపలి పొరపై/i)).toBeInTheDocument();
    });

    it('Switches to lightweight 2D SVG anatomical fallback map for low-end mobile hardware', () => {
      renderWithProviders(<MouthViewer3D />);

      const toggle2dBtn = screen.getByRole('button', { name: /switch to 2d map/i });
      expect(toggle2dBtn).toBeInTheDocument();

      fireEvent.click(toggle2dBtn);

      // 2D SVG diagram should be rendered
      expect(screen.getByRole('img', { name: /oral cavity anatomy diagram/i })).toBeInTheDocument();
      expect(screen.getByText(/Interactive 2D anatomical map active/i)).toBeInTheDocument();

      // Switch back to 3D
      const toggle3dBtn = screen.getByRole('button', { name: /switch to 3d/i });
      fireEvent.click(toggle3dBtn);
      expect(screen.queryByRole('img', { name: /oral cavity anatomy diagram/i })).not.toBeInTheDocument();
    });
  });

  describe('6. Authentication & Public Self-Registration Controls', () => {
    it('LoginPage offers all 6 authorized roles with evaluator credentials', () => {
      renderWithProviders(<LoginPage />);

      expect(screen.getByText(/Select Portal Role & Sign In/i)).toBeInTheDocument();

      // 6 authorized roles
      expect(screen.getByText(/Patient \/ Citizen/i)).toBeInTheDocument();
      expect(screen.getByText(/Health Worker \(ASHA \/ ANM\)/i)).toBeInTheDocument();
      expect(screen.getByText(/PHC Medical Officer/i)).toBeInTheDocument();
      expect(screen.getByText(/Specialist Oncologist/i)).toBeInTheDocument();
      expect(screen.getByText(/Diagnostic Staff \(Lab\)/i)).toBeInTheDocument();
      expect(screen.getByText(/System \/ District Admin/i)).toBeInTheDocument();

      // Selecting MO role changes email field
      const moTile = screen.getByText(/PHC Medical Officer/i).closest('button');
      fireEvent.click(moTile);

      const emailInput = screen.getByLabelText(/Mobile Number, Email, or Username/i);
      expect(emailInput.value).toBe('mo.gmadugula@aarogya.gov.in');

      // Demo password hint
      expect(screen.getByText(/Pass@12345/i)).toBeInTheDocument();
    });

    it('RegisterPage strictly restricts self-registration to Patients and explicitly marks Aadhaar optional', () => {
      renderWithProviders(<RegisterPage />);

      // Role notice
      expect(screen.getByText(/Privileged Role Notice:/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Public self-registration is strictly for Patients. Healthcare worker, doctor, and administrator accounts are created and provisioned by administrators./i)
      ).toBeInTheDocument();

      // Patient fields
      expect(screen.getByLabelText(/Full Name/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Approx Age/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Sex/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Mandal/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Village/i)).toBeInTheDocument();
      expect(screen.getByLabelText(/Mobile Number/i)).toBeInTheDocument();

      // Aadhaar clearly optional per DPDP Act
      expect(screen.getByText(/Aadhaar Number \(ఐచ్ఛికం - OPTIONAL, NOT REQUIRED\)/i)).toBeInTheDocument();
      expect(
        screen.getByText(/Per Section 6 of DPDP Act 2023, Aadhaar is strictly optional and never mandatory for oral screening./i)
      ).toBeInTheDocument();
    });
  });

  describe('7. App Route Coverage', () => {
    it('All requested public routes render without crashing', async () => {
      const routes = [
        { path: '/', text: /Early Detection Saves Lives/i },
        { path: '/about', text: /About AAROGYA DRISHTI/i },
        { path: '/services', text: /Comprehensive Clinical Services/i },
        { path: '/health-workers', text: /Village Health Worker/i },
        { path: '/hospitals', text: /Empaneled Hospitals & Health Facilities/i },
        { path: '/doctors', text: /Participating Doctors & Oncologists/i },
        { path: '/contact', text: /Facility Directory/i },
        { path: '/privacy', text: /Privacy Policy & DPDP Act 2023 Principles/i },
        { path: '/terms', text: /Terms of Use & Clinical SaMD Disclaimer/i },
        { path: '/login', text: /Select Portal Role & Sign In/i },
        { path: '/register', text: /Register as a Rural Citizen \/ Patient/i },
      ];

      for (const route of routes) {
        const { unmount } = renderWithProviders(<App />, { route: route.path });
        await waitFor(() => {
          expect(screen.getByText(route.text)).toBeInTheDocument();
        });
        unmount();
      }
    });

    it('Unmatched routes render the 404 Not Found fallback', () => {
      renderWithProviders(<App />, { route: '/non-existent-route-xyz' });
      expect(screen.getByText('404')).toBeInTheDocument();
      expect(screen.getByText(/Page Not Found \/ పేజీ కనుగొనబడలేదు/i)).toBeInTheDocument();
    });
  });
});
