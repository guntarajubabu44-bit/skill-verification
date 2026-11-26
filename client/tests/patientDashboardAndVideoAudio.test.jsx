import React from 'react';
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { MemoryRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider } from '../src/context/AuthContext.jsx';
import { LanguageProvider } from '../src/context/LanguageContext.jsx';
import PatientDashboardPage from '../src/pages/patient/PatientDashboardPage.jsx';
import LoginPage from '../src/pages/public/LoginPage.jsx';
import JitsiVideoRoom from '../src/components/telemedicine/JitsiVideoRoom.jsx';
import { teleAudio } from '../src/utils/telemedicineAudio.js';

vi.mock('../src/utils/telemedicineAudio.js', () => {
  return {
    teleAudio: {
      speak: vi.fn(),
      playChime: vi.fn(),
      playTestTone: vi.fn(),
      unlock: vi.fn(),
      stopSpeaking: vi.fn(),
    },
  };
});

const renderTestApp = (initialRoute = '/patient/dashboard') => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <LanguageProvider>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialRoute]}>
            <Routes>
              <Route path="/login" element={<LoginPage />} />
              <Route path="/patient/dashboard" element={<PatientDashboardPage />} />
              <Route path="/patient" element={<PatientDashboardPage />} />
              <Route
                path="/telemedicine/room/:id"
                element={<JitsiVideoRoom roomToken="demo-test-token" />}
              />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </LanguageProvider>
    </QueryClientProvider>
  );
};

describe('Patient Dashboard, Instant Login & Telemedicine Audio/Video Tests', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.setItem('aarogya_language', 'en');
  });

  it('1. Renders Patient Dashboard with hero greeting and synthetic identity', () => {
    renderTestApp('/patient/dashboard');

    expect(screen.getByText(/Pangi Nani|Korra Seethamma/i)).toBeInTheDocument();
    expect(screen.getByText(/AD-GMD-00461/i)).toBeInTheDocument();
    expect(screen.getByText(/Nurmati Habitation/i)).toBeInTheDocument();
  });

  it('2. Live Specialist Video Consultation card is prominent with 1-click Join button', () => {
    renderTestApp('/patient/dashboard');

    expect(screen.getByText(/TODAY'S SPECIALIST VIDEO CONSULTATION ACTIVE/i)).toBeInTheDocument();
    expect(screen.getAllByText(/Dr. A. K. Rao/i).length).toBeGreaterThanOrEqual(1);

    const joinBtn = screen.getByRole('link', { name: /Join Video Call Now/i });
    expect(joinBtn).toBeInTheDocument();
    expect(joinBtn.getAttribute('href')).toContain('/telemedicine/consultations/apt-001');
  });

  it('3. Clinical screening summary and Biopsy investigation tracker are displayed', () => {
    renderTestApp('/patient/dashboard');

    expect(screen.getByText(/Oral Screening & Medical Officer Review/i)).toBeInTheDocument();
    expect(screen.getByText(/Biopsy Histopathology Status/i)).toBeInTheDocument();
    expect(screen.getByText(/1. Biopsy Investigation Ordered/i)).toBeInTheDocument();
  });

  it('4. Voice Audio Guide button triggers speech synthesis via teleAudio', () => {
    renderTestApp('/patient/dashboard');

    const voiceBtn = screen.getByRole('button', { name: /Voice Audio Guide/i });
    expect(voiceBtn).toBeInTheDocument();

    fireEvent.click(voiceBtn);
    expect(teleAudio.speak).toHaveBeenCalled();
  });

  it('5. JitsiVideoRoom renders active video presentation and audible voice controls', () => {
    renderTestApp('/telemedicine/room/apt-tele-001');

    // Doctor & Patient presence
    expect(screen.getByText(/Specialist: Dr. A. K. Rao/i)).toBeInTheDocument();
    expect(screen.getByText(/Patient:\s*(Pangi Nani|Korra Devudu)/i)).toBeInTheDocument();

    // Voice action buttons
    const doctorSpeakBtn = screen.getByTestId('doctor-speak-btn');
    expect(doctorSpeakBtn).toBeInTheDocument();

    fireEvent.click(doctorSpeakBtn);
    expect(teleAudio.speak).toHaveBeenCalled();

    const patientSpeakBtn = screen.getByTestId('patient-speak-btn');
    expect(patientSpeakBtn).toBeInTheDocument();

    fireEvent.click(patientSpeakBtn);
    expect(teleAudio.speak).toHaveBeenCalled();

    // Sound test button
    const testToneBtn = screen.getByRole('button', { name: /Test Audio Beep/i });
    fireEvent.click(testToneBtn);
    expect(teleAudio.playTestTone).toHaveBeenCalled();
  });

  it('6. LoginPage offers 1-Click Fast Entry to Patient Portal', () => {
    renderTestApp('/login');

    const patientTile = screen.getByText(/Patient \/ Citizen/i);
    expect(patientTile).toBeInTheDocument();

    // Clicking tile selects patient
    fireEvent.click(patientTile.closest('button'));
    const emailInput = screen.getByLabelText(/Mobile Number, Email, or Username/i);
    expect(emailInput.value).toMatch(/patient\.(pangi|korra)@aarogya\.gov\.in/);

    // 1-Click action button exists
    const directLoginBtn = screen.getByRole('button', { name: /Enter Portal Directly Now/i });
    expect(directLoginBtn).toBeInTheDocument();
  });
});
