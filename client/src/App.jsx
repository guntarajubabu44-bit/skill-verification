import React from 'react';
import { Routes, Route, Link, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { AuthProvider, useAuth } from './context/AuthContext.jsx';
import { LanguageProvider } from './context/LanguageContext.jsx';
import { AccessibilityProvider } from './context/AccessibilityContext.jsx';
import { ToastProvider } from './components/common/Toast.jsx';
import { OnlineStatusProvider } from './context/OnlineStatusContext.jsx';
import { SocketProvider } from './context/SocketContext.jsx';
import Header from './components/layout/Header.jsx';
import Footer from './components/layout/Footer.jsx';
import DisclaimerBanner from './components/common/DisclaimerBanner.jsx';
import SessionTimeoutModal from './components/security/SessionTimeoutModal.jsx';
import useSessionTimeout from './hooks/useSessionTimeout.js';
import ProtectedRoute from './components/auth/ProtectedRoute.jsx';

// Pages
import HomePage from './pages/public/HomePage.jsx';
import AboutPage from './pages/public/AboutPage.jsx';
import ServicesPage from './pages/public/ServicesPage.jsx';
import ContactPage from './pages/public/ContactPage.jsx';
import PrivacyPolicyPage from './pages/public/PrivacyPolicyPage.jsx';
import TermsPage from './pages/public/TermsPage.jsx';
import DoctorsPage from './pages/public/DoctorsPage.jsx';
import DoctorDetailsPage from './pages/public/DoctorDetailsPage.jsx';
import DoctorDashboardPage from './pages/doctor/DoctorDashboardPage.jsx';
import AdminDashboardPage from './pages/admin/AdminDashboardPage.jsx';
import StaffDashboardPage from './pages/staff/StaffDashboardPage.jsx';
import HospitalsPage from './pages/public/HospitalsPage.jsx';
import HealthWorkersPage from './pages/public/HealthWorkersPage.jsx';
import LoginPage from './pages/public/LoginPage.jsx';
import RegisterPage from './pages/public/RegisterPage.jsx';
import ProfilePage from './pages/public/ProfilePage.jsx';
import SettingsPage from './pages/public/SettingsPage.jsx';
import PatientRegistrationPage from './pages/patient/PatientRegistrationPage.jsx';
import PatientRecordPage from './pages/patient/PatientRecordPage.jsx';
import PatientDashboardPage from './pages/patient/PatientDashboardPage.jsx';
import VhwDashboardPage from './pages/vhw/VhwDashboardPage.jsx';
import ExaminationFlowPage from './pages/vhw/ExaminationFlowPage.jsx';
import SyncQueuePage from './pages/vhw/SyncQueuePage.jsx';
import VhwPatientSearchPage from './pages/vhw/VhwPatientSearchPage.jsx';
import VhwReferralsPage from './pages/vhw/VhwReferralsPage.jsx';
import VhwTasksPage from './pages/vhw/VhwTasksPage.jsx';
import AIProvenancePage from './pages/public/AIProvenancePage.jsx';
import ScreeningDetailPage from './pages/screening/ScreeningDetailPage.jsx';
import MoQueuePage from './pages/mo/MoQueuePage.jsx';
import MoCaseReviewPage from './pages/mo/MoCaseReviewPage.jsx';
import SpecialistDashboardPage from './pages/specialist/SpecialistDashboardPage.jsx';
import VideoConsultationPage from './pages/telemedicine/VideoConsultationPage.jsx';
import AppointmentBookingPage from './pages/telemedicine/AppointmentBookingPage.jsx';
import PatientReferralsPage from './pages/patient/PatientReferralsPage.jsx';
import HospitalReferralsPage from './pages/hospital/HospitalReferralsPage.jsx';
import InvestigationBoardPage from './pages/clinician/InvestigationBoardPage.jsx';
import DiagnosticStaffPortalPage from './pages/diagnostic/DiagnosticStaffPortalPage.jsx';
import PatientTimelinePage from './pages/timeline/PatientTimelinePage.jsx';
import AuditHistoryPage from './pages/audit/AuditHistoryPage.jsx';
import NavigatorDashboardPage from './pages/navigator/NavigatorDashboardPage.jsx';
import DistrictDashboardPage from './pages/district/DistrictDashboardPage.jsx';
import HospitalManagerDashboardPage from './pages/hospital/HospitalManagerDashboardPage.jsx';
import AdminHospitalsPage from './pages/admin/AdminHospitalsPage.jsx';
import DemoRoleSwitcherPage from './pages/public/DemoRoleSwitcherPage.jsx';
import ApiDocsPage from './pages/public/ApiDocsPage.jsx';
import SyntheticDataRibbon from './components/common/SyntheticDataRibbon.jsx';
import { DEMO_DATA_ENABLED } from './config/dataMode.js';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      staleTime: 30000,
      retry: 1,
    },
  },
});

const AppContent = () => {
  const { showWarning, secondsRemaining, extendSession, logout } = useSessionTimeout();
  const location = useLocation();

  const isDashboardRoute =
    /^\/(patient|admin|doctor|staff|vhw|mo|specialist|hospital-manager)(\/|$)/.test(location.pathname);

  return (
    <div className="flex flex-col min-h-screen bg-surface-app text-surface-dark font-sans">
      {/* Session Timeout Warning Modal */}
      <SessionTimeoutModal
        isOpen={showWarning}
        secondsRemaining={secondsRemaining}
        onExtend={extendSession}
        onLogout={logout}
      />

      {/* Evaluator Synthetic Data Demo Ribbon */}
      {DEMO_DATA_ENABLED && <SyntheticDataRibbon />}

      {/* Mandatory Top Clinical Prototype Banner (Only on public pages) */}
      {!isDashboardRoute && <DisclaimerBanner variant="clinical" />}

      {/* Navigation Header (Only on public pages; dashboards feature dedicated role headers) */}
      {!isDashboardRoute && <Header />}

      {/* Main View Area */}
      <main className="flex-1">
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          <Route path="/services" element={<ServicesPage />} />
          <Route path="/health-workers" element={<HealthWorkersPage />} />
          <Route path="/hospitals" element={<HospitalsPage />} />
          <Route path="/doctors" element={<DoctorsPage />} />
          <Route path="/doctors/:id" element={<DoctorDetailsPage />} />
          <Route path="/contact" element={<ContactPage />} />
          <Route path="/privacy" element={<PrivacyPolicyPage />} />
          <Route path="/terms" element={<TermsPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/register-patient" element={<PatientRegistrationPage />} />
          <Route path="/patient/register" element={<PatientRegistrationPage />} />
          <Route path="/patient" element={<ProtectedRoute allowedRoles={['patient', 'admin']}><PatientDashboardPage /></ProtectedRoute>} />
          <Route path="/patient/dashboard" element={<ProtectedRoute allowedRoles={['patient', 'admin']}><PatientDashboardPage /></ProtectedRoute>} />
          <Route path="/patient/portal" element={<ProtectedRoute allowedRoles={['patient', 'admin']}><PatientDashboardPage /></ProtectedRoute>} />
          <Route path="/patient/record" element={<PatientRecordPage />} />
          <Route path="/patient/record/:id" element={<PatientRecordPage />} />
          <Route path="/patient/:id" element={<PatientDashboardPage />} />
          <Route path="/patient/:id/timeline" element={<PatientTimelinePage />} />
          <Route path="/timeline" element={<PatientTimelinePage />} />
          <Route path="/timeline/:id" element={<PatientTimelinePage />} />
          <Route path="/audit" element={<AuditHistoryPage />} />
          <Route path="/audit-logs" element={<AuditHistoryPage />} />
          <Route path="/navigator" element={<NavigatorDashboardPage />} />
          <Route path="/navigator/worklist" element={<NavigatorDashboardPage />} />
          <Route path="/referrals" element={<PatientReferralsPage />} />
          <Route path="/patient/referrals" element={<PatientReferralsPage />} />
          <Route path="/hospital/referrals" element={<HospitalReferralsPage />} />
          <Route path="/appointments" element={<PatientReferralsPage />} />
          <Route path="/appointments/book" element={<AppointmentBookingPage />} />
          <Route path="/investigations" element={<InvestigationBoardPage />} />
          <Route path="/clinician/investigations" element={<InvestigationBoardPage />} />
          <Route path="/diagnostic" element={<DiagnosticStaffPortalPage />} />
          <Route path="/diagnostics" element={<DiagnosticStaffPortalPage />} />
          <Route path="/diagnostic/orders" element={<DiagnosticStaffPortalPage />} />
          <Route path="/diagnostic/portal" element={<DiagnosticStaffPortalPage />} />
          <Route path="/diagnostic-staff" element={<DiagnosticStaffPortalPage />} />
          <Route path="/district" element={<DistrictDashboardPage />} />
          <Route path="/analytics/district" element={<DistrictDashboardPage />} />
          <Route path="/hospital-manager" element={<HospitalManagerDashboardPage />} />
          <Route path="/hospital/dashboard" element={<HospitalManagerDashboardPage />} />
          <Route path="/hospital/manage" element={<HospitalManagerDashboardPage />} />
          <Route path="/admin/hospitals" element={<AdminHospitalsPage />} />
          <Route path="/district/hospitals" element={<AdminHospitalsPage />} />
          <Route path="/screenings" element={<VhwDashboardPage />} />
          <Route path="/screenings/new" element={<ExaminationFlowPage />} />
          <Route path="/screenings/:id" element={<ScreeningDetailPage />} />
          <Route path="/screening/details/:id" element={<ScreeningDetailPage />} />
          <Route path="/staff" element={<ProtectedRoute allowedRoles={['staff', 'admin']}><StaffDashboardPage /></ProtectedRoute>} />
          <Route path="/staff/dashboard" element={<ProtectedRoute allowedRoles={['staff', 'admin']}><StaffDashboardPage /></ProtectedRoute>} />
          <Route path="/vhw" element={<ProtectedRoute allowedRoles={['staff', 'admin']}><StaffDashboardPage /></ProtectedRoute>} />
          <Route path="/vhw/dashboard" element={<ProtectedRoute allowedRoles={['staff', 'admin']}><StaffDashboardPage /></ProtectedRoute>} />
          <Route path="/screening/new" element={<ExaminationFlowPage />} />
          <Route path="/vhw/screening/new" element={<ExaminationFlowPage />} />
          <Route path="/vhw/sync" element={<SyncQueuePage />} />
          <Route path="/vhw/search" element={<VhwPatientSearchPage />} />
          <Route path="/vhw/referrals" element={<VhwReferralsPage />} />
          <Route path="/vhw/tasks" element={<VhwTasksPage />} />
          <Route path="/screening" element={<VhwDashboardPage />} />
          <Route path="/screening/:id" element={<ScreeningDetailPage />} />
          <Route path="/ai/provenance" element={<AIProvenancePage />} />
          <Route path="/mo" element={<MoQueuePage />} />
          <Route path="/mo/queue" element={<MoQueuePage />} />
          <Route path="/mo/dashboard" element={<ProtectedRoute allowedRoles={['doctor', 'admin']}><DoctorDashboardPage /></ProtectedRoute>} />
          <Route path="/mo/review" element={<MoQueuePage />} />
          <Route path="/mo/review/:id" element={<MoCaseReviewPage />} />
          <Route path="/review" element={<MoQueuePage />} />
          <Route path="/reviews" element={<MoQueuePage />} />
          <Route path="/doctor" element={<ProtectedRoute allowedRoles={['doctor', 'admin']}><DoctorDashboardPage /></ProtectedRoute>} />
          <Route path="/doctor/dashboard" element={<ProtectedRoute allowedRoles={['doctor', 'admin']}><DoctorDashboardPage /></ProtectedRoute>} />
          <Route path="/doctors/dashboard" element={<ProtectedRoute allowedRoles={['doctor', 'admin']}><DoctorDashboardPage /></ProtectedRoute>} />
          <Route path="/doctor/:id" element={<DoctorDetailsPage />} />
          <Route path="/specialist" element={<SpecialistDashboardPage />} />
          <Route path="/specialist/dashboard" element={<SpecialistDashboardPage />} />
          <Route path="/specialist/consultation" element={<VideoConsultationPage />} />
          <Route path="/specialist/consultation/:id" element={<VideoConsultationPage />} />
          <Route path="/telemedicine" element={<AppointmentBookingPage />} />
          <Route path="/telemedicine/book" element={<AppointmentBookingPage />} />
          <Route path="/telemedicine/room" element={<VideoConsultationPage />} />
          <Route path="/telemedicine/room/:id" element={<VideoConsultationPage />} />
          <Route path="/telemedicine/consultation" element={<VideoConsultationPage />} />
          <Route path="/telemedicine/consultation/:id" element={<VideoConsultationPage />} />
          <Route path="/telemedicine/consultations" element={<VideoConsultationPage />} />
          <Route path="/telemedicine/consultations/:id" element={<VideoConsultationPage />} />
          <Route path="/consultation" element={<VideoConsultationPage />} />
          <Route path="/consultation/:id" element={<VideoConsultationPage />} />
          <Route path="/consultations" element={<VideoConsultationPage />} />
          <Route path="/consultations/:id" element={<VideoConsultationPage />} />
          <Route path="/call" element={<VideoConsultationPage />} />
          <Route path="/call/:id" element={<VideoConsultationPage />} />
          <Route path="/video" element={<VideoConsultationPage />} />
          <Route path="/video/:id" element={<VideoConsultationPage />} />
          <Route path="/meet" element={<VideoConsultationPage />} />
          <Route path="/meet/:id" element={<VideoConsultationPage />} />
          <Route path="/admin" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/admin/dashboard" element={<ProtectedRoute allowedRoles={['admin']}><AdminDashboardPage /></ProtectedRoute>} />
          <Route path="/hospital" element={<HospitalManagerDashboardPage />} />
          <Route path="/manager" element={<HospitalManagerDashboardPage />} />
          <Route path="/manager/dashboard" element={<HospitalManagerDashboardPage />} />
          <Route path="/dashboard" element={<DoctorDashboardPage />} />
          <Route path="/signin" element={<LoginPage />} />
          <Route path="/auth" element={<LoginPage />} />
          <Route path="/auth/login" element={<LoginPage />} />
          <Route path="/signup" element={<RegisterPage />} />
          <Route path="/lab" element={<DiagnosticStaffPortalPage />} />
          <Route path="/laboratory" element={<DiagnosticStaffPortalPage />} />
          <Route path="/patient/portal" element={<PatientDashboardPage />} />
          <Route path="/api/v1/docs" element={<Navigate to="/" replace />} />
          <Route path="/docs" element={<ApiDocsPage />} />
          <Route path="/api-docs" element={<ApiDocsPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/demo" element={DEMO_DATA_ENABLED ? <DemoRoleSwitcherPage /> : <Navigate to="/login" replace />} />

          {/* Enhanced 404 Page with Smart Navigation Portals */}
          <Route
            path="*"
            element={
              <div className="max-w-3xl mx-auto py-16 px-4 text-center space-y-6">
                <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-50 text-brand-teal text-xs font-bold border border-teal-200">
                  <span>AAROGYA DRISHTI NAVIGATION RECOVERY</span>
                </div>
                <div className="text-7xl font-black text-brand-teal tracking-tighter">404</div>
                <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900">
                  Page Not Found / పేజీ కనుగొనబడలేదు
                </h1>
                <p className="text-sm text-slate-600 max-w-md mx-auto leading-relaxed">
                  The requested page was moved, entered with alternate parameters, or does not exist. Choose one of the verified direct portals below:
                </p>

                {/* 1-Click Fast Destination Grid */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 max-w-xl mx-auto text-left pt-2">
                  <Link
                    to="/"
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-brand-teal hover:shadow-md transition-all group"
                  >
                    <span className="text-xs font-extrabold text-slate-900 group-hover:text-brand-teal block">
                      🏠 Home Page
                    </span>
                    <span className="text-[11px] text-slate-500">Public portal & stats</span>
                  </Link>

                  <Link
                    to="/doctor/dashboard"
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-brand-teal hover:shadow-md transition-all group"
                  >
                    <span className="text-xs font-extrabold text-slate-900 group-hover:text-brand-teal block">
                      🩺 Doctor Dashboard
                    </span>
                    <span className="text-[11px] text-slate-500">Case reviews & notes</span>
                  </Link>

                  <Link
                    to="/hospital-manager"
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-brand-teal hover:shadow-md transition-all group"
                  >
                    <span className="text-xs font-extrabold text-slate-900 group-hover:text-brand-teal block">
                      🏢 Hospital Ops
                    </span>
                    <span className="text-[11px] text-slate-500">Manage doctors & triage</span>
                  </Link>

                  <Link
                    to="/patient/dashboard"
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-brand-teal hover:shadow-md transition-all group"
                  >
                    <span className="text-xs font-extrabold text-slate-900 group-hover:text-brand-teal block">
                      👤 Patient Portal
                    </span>
                    <span className="text-[11px] text-slate-500">Survey, photos & triage</span>
                  </Link>

                  <Link
                    to="/telemedicine/room/apt-tele-001"
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-brand-teal hover:shadow-md transition-all group"
                  >
                    <span className="text-xs font-extrabold text-slate-900 group-hover:text-brand-teal block">
                      📹 Tele-Consultation
                    </span>
                    <span className="text-[11px] text-slate-500">Live WebRTC room</span>
                  </Link>

                  <Link
                    to="/admin/hospitals"
                    className="p-3.5 rounded-2xl bg-white border border-slate-200 hover:border-brand-teal hover:shadow-md transition-all group"
                  >
                    <span className="text-xs font-extrabold text-slate-900 group-hover:text-brand-teal block">
                      🛡️ Admin Console
                    </span>
                    <span className="text-[11px] text-slate-500">Hospital registration</span>
                  </Link>
                </div>

                <div className="pt-2">
                  <Link
                    to="/"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-brand-teal text-white font-bold hover:bg-brand-teal-700 min-h-[44px] shadow-md transition-transform active:scale-95"
                  >
                    Return to Homepage / హోమ్‌కు తిరిగి వెళ్ళండి
                  </Link>
                </div>
              </div>
            }
          />
        </Routes>
      </main>

      {/* Footer (Only on public pages; dashboards feature dedicated role viewports) */}
      {!isDashboardRoute && <Footer />}
    </div>
  );
};

export const App = () => {
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <LanguageProvider>
          <AccessibilityProvider>
            <ToastProvider>
              <OnlineStatusProvider>
                <SocketProvider>
                  <AppContent />
                </SocketProvider>
              </OnlineStatusProvider>
            </ToastProvider>
          </AccessibilityProvider>
        </LanguageProvider>
      </AuthProvider>
    </QueryClientProvider>
  );
};

export default App;
