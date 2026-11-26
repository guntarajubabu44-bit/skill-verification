import React from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';

import { AdminDashboardPage } from '../src/pages/admin/AdminDashboardPage.jsx';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import { AccessibilityProvider } from '../src/context/AccessibilityContext.jsx';
import { ToastProvider } from '../src/components/common/Toast.jsx';
import adminApi from '../src/api/adminApi.js';

vi.mock('../src/api/adminApi.js', () => ({
  default: {
    getStats: vi.fn(),
    getPatients: vi.fn(),
    getDoctors: vi.fn(),
    getStaff: vi.fn(),
    getFacilities: vi.fn(),
    getAuditLogs: vi.fn(),
    createStaffAccount: vi.fn(),
  },
}));

const renderDashboard = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false, cacheTime: 0 } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <AccessibilityProvider>
            <ToastProvider>
              <MemoryRouter>
                <AdminDashboardPage />
              </MemoryRouter>
            </ToastProvider>
          </AccessibilityProvider>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

describe('Admin dashboard', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('aarogya_language', 'en');
    adminApi.getStats.mockResolvedValue({
      totalPatients: 37,
      totalDoctors: 4,
      totalStaff: 9,
      totalHospitals: 2,
      totalScreenings: 65,
      totalSuspicious: 5,
      totalReferrals: 3,
      totalAppointments: 7,
      mandalDistribution: [],
      platformHealth: { rssMemoryMb: 0 },
    });
    adminApi.getPatients.mockResolvedValue({
      patients: [{
        _id: 'patient-1',
        patientCode: 'AD-TEST-001',
        name: 'Test Patient',
        approxAgeYears: 34,
        sex: 'female',
        address: { mandal: 'Paderu', village: 'Sample Village' },
        riskTier: 'HIGH',
      }],
    });
    adminApi.getDoctors.mockResolvedValue({
      doctors: [{
        _id: 'doctor-1',
        fullName: 'Dr. Example',
        role: 'specialist',
        status: 'suspended',
        facilityId: { name: 'Sample Hospital' },
        email: 'doctor@example.test',
      }],
    });
    adminApi.getStaff.mockResolvedValue({ staff: [] });
    adminApi.getFacilities.mockResolvedValue({ facilities: [] });
    adminApi.getAuditLogs.mockResolvedValue({ logs: [] });
  });

  it('uses live API metrics and renders patient and doctor records from server fields', async () => {
    renderDashboard();

    await waitFor(() => {
      expect(screen.getByText('37')).toBeInTheDocument();
    });
    expect(screen.queryByText('412')).not.toBeInTheDocument();
    expect(screen.getByText('0 MB')).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Patient Management/i }));
    expect(await screen.findByText('AD-TEST-001')).toBeInTheDocument();
    expect(screen.getByText(/34y \/ female/)).toBeInTheDocument();
    expect(screen.getByText(/Paderu, Sample Village/)).toBeInTheDocument();

    fireEvent.click(screen.getByRole('button', { name: /Doctor Management/i }));
    expect(await screen.findByText('Dr. Example')).toBeInTheDocument();
    expect(screen.getByText('Sample Hospital')).toBeInTheDocument();
    expect(screen.getByText(/Status: suspended/i)).toBeInTheDocument();
  });

  it('lets an administrator provision doctor and administrator accounts with MFA required', async () => {
    adminApi.createStaffAccount
      .mockResolvedValueOnce({
        user: { fullName: 'Doctor One', role: 'doctor', status: 'pending_mfa' },
      })
      .mockResolvedValueOnce({
        user: { fullName: 'Admin Two', role: 'admin', status: 'pending_mfa' },
      });

    renderDashboard();
    fireEvent.click(screen.getByRole('button', { name: /Doctor & Admin Registration/i }));

    const fillAccount = (name, username, email) => {
      fireEvent.change(screen.getByLabelText(/Full name/i), { target: { value: name } });
      fireEvent.change(screen.getByLabelText(/Username/i), { target: { value: username } });
      fireEvent.change(screen.getByLabelText(/Email/i), { target: { value: email } });
      fireEvent.change(screen.getByLabelText(/Temporary password/i), { target: { value: 'StrongPass1' } });
    };

    fillAccount('Doctor One', 'doctor.one', 'doctor.one@example.test');
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText(/Account created: Doctor One \(doctor\)/i)).toBeInTheDocument();
    expect(screen.getByText(/complete MFA enrollment at first sign-in/i)).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText(/Account role/i), { target: { value: 'admin' } });
    fillAccount('Admin Two', 'admin.two', 'admin.two@example.test');
    fireEvent.click(screen.getByRole('button', { name: /Create Account/i }));

    expect(await screen.findByText(/Account created: Admin Two \(admin\)/i)).toBeInTheDocument();
    expect(adminApi.createStaffAccount).toHaveBeenNthCalledWith(1, expect.objectContaining({
      role: 'doctor',
      username: 'doctor.one',
    }));
    expect(adminApi.createStaffAccount).toHaveBeenNthCalledWith(2, expect.objectContaining({
      role: 'admin',
      username: 'admin.two',
    }));
  });
});
