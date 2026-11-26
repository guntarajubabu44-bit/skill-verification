import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  Menu,
  X,
  Activity,
  LogOut,
  Bell,
  Globe,
  User,
  Shield,
  Stethoscope,
  UserCheck,
  Heart,
  ChevronDown,
} from 'lucide-react';
import LanguageToggle from '../common/LanguageToggle.jsx';
import OnlineStatusIndicator from '../common/OnlineStatusIndicator.jsx';
import NotificationCenter from '../notification/NotificationCenter.jsx';

export const DashboardLayout = ({
  role = 'patient',
  title = 'AAROGYA DRISHTI',
  subtitle = 'Tele-Oncology Care',
  sidebar: SidebarComponent,
  activeSection,
  onSelectSection,
  children,
}) => {
  const { user, logout } = useAuth();
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const roleConfigs = {
    patient: {
      label: 'Patient Portal',
      labelTe: 'రోగి పోర్టల్',
      badgeBg: 'bg-teal-50 border-teal-200 text-teal-800',
      icon: <Heart className="w-4 h-4 text-[#0FB5B5]" />,
      accentColor: '#0FB5B5',
      homeRoute: '/patient/dashboard',
    },
    admin: {
      label: 'System Admin',
      labelTe: 'సిస్టమ్ అడ్మిన్',
      badgeBg: 'bg-slate-100 border-slate-300 text-slate-800',
      icon: <Shield className="w-4 h-4 text-slate-700" />,
      accentColor: '#1e293b',
      homeRoute: '/admin/dashboard',
    },
    doctor: {
      label: 'Doctor Portal',
      labelTe: 'వైద్యుల పోర్టల్',
      badgeBg: 'bg-emerald-50 border-emerald-200 text-emerald-800',
      icon: <Stethoscope className="w-4 h-4 text-emerald-600" />,
      accentColor: '#059669',
      homeRoute: '/doctor/dashboard',
    },
    staff: {
      label: 'Healthcare Staff',
      labelTe: 'ఆరోగ్య సిబ్బంది',
      badgeBg: 'bg-amber-50 border-amber-200 text-amber-800',
      icon: <UserCheck className="w-4 h-4 text-[#FF8C42]" />,
      accentColor: '#FF8C42',
      homeRoute: '/staff/dashboard',
    },
  };

  const config = roleConfigs[role] || roleConfigs.patient;

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-800 flex flex-col antialiased">
      {/* Top Bar for Dashboard */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
        <div className="px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Mobile hamburger & Brand */}
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                className="lg:hidden p-2 rounded-xl text-slate-600 hover:text-slate-900 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-teal-500"
                aria-label="Toggle navigation menu"
              >
                {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
              </button>

              <Link to={config.homeRoute} className="flex items-center gap-2.5">
                <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-[#0D9488] to-[#0FB5B5] flex items-center justify-center text-white shadow-sm">
                  <Activity className="w-5 h-5" />
                </div>
                <div className="hidden sm:block">
                  <div className="flex items-center gap-2">
                    <span className="font-extrabold text-base tracking-tight text-slate-900">
                      AAROGYA DRISHTI
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${config.badgeBg}`}
                    >
                      {config.icon}
                      <span>{language === 'te' ? config.labelTe : config.label}</span>
                    </span>
                  </div>
                  <span className="text-[10px] text-slate-500 font-medium block">
                    {subtitle}
                  </span>
                </div>
              </Link>
            </div>

            {/* Right: Quick actions, language, user profile & logout */}
            <div className="flex items-center gap-2 sm:gap-3">
              <OnlineStatusIndicator />
              <NotificationCenter />
              <LanguageToggle />

              {/* User Identity Chip */}
              <div className="hidden md:flex items-center gap-2.5 pl-3 border-l border-slate-200">
                <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-700 font-bold text-xs">
                  {user?.fullName ? user.fullName.charAt(0).toUpperCase() : 'U'}
                </div>
                <div className="text-left text-xs">
                  <div className="font-semibold text-slate-900 truncate max-w-[140px]">
                    {user?.fullName || user?.name || 'Authenticated User'}
                  </div>
                  <div className="text-[10px] text-slate-500 capitalize">
                    {user?.facility || user?.role || config.label}
                  </div>
                </div>
              </div>

              {/* Logout button */}
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:text-red-700 hover:bg-red-50 border border-slate-200 hover:border-red-200 transition-colors"
              >
                <LogOut className="w-4 h-4 text-slate-500 group-hover:text-red-600" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Body Layout: Sidebar + Content */}
      <div className="flex-1 flex max-w-[1600px] w-full mx-auto">
        {/* Desktop Sidebar (Permanent) */}
        <aside className="hidden lg:block w-72 shrink-0 border-r border-slate-200 bg-white/80 backdrop-blur-md p-4 sticky top-16 h-[calc(100vh-4rem)] overflow-y-auto">
          {SidebarComponent && (
            React.isValidElement(SidebarComponent) ? (
              React.cloneElement(SidebarComponent, { activeSection, onSelectSection })
            ) : (
              <SidebarComponent
                activeSection={activeSection}
                onSelectSection={onSelectSection}
              />
            )
          )}
        </aside>

        {/* Mobile Drawer (Collapsible) */}
        {mobileMenuOpen && (
          <div className="lg:hidden fixed inset-0 z-50 flex">
            {/* Backdrop */}
            <div
              className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs transition-opacity"
              onClick={() => setMobileMenuOpen(false)}
            />
            {/* Drawer */}
            <div className="relative flex-1 flex flex-col max-w-xs w-full bg-white p-4 shadow-2xl overflow-y-auto z-10">
              <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-4">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-teal-600 flex items-center justify-center text-white">
                    <Activity className="w-5 h-5" />
                  </div>
                  <span className="font-bold text-sm text-slate-900">
                    {config.label}
                  </span>
                </div>
                <button
                  onClick={() => setMobileMenuOpen(false)}
                  className="p-1.5 rounded-lg text-slate-500 hover:bg-slate-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {SidebarComponent && (
                React.isValidElement(SidebarComponent) ? (
                  React.cloneElement(SidebarComponent, {
                    activeSection,
                    onSelectSection: (sec) => {
                      if (onSelectSection) onSelectSection(sec);
                      setMobileMenuOpen(false);
                    },
                  })
                ) : (
                  <SidebarComponent
                    activeSection={activeSection}
                    onSelectSection={(sec) => {
                      if (onSelectSection) onSelectSection(sec);
                      setMobileMenuOpen(false);
                    }}
                  />
                )
              )}
            </div>
          </div>
        )}

        {/* Primary Page Content Area */}
        <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8 overflow-y-auto">
          {children}
        </main>
      </div>
    </div>
  );
};

export default DashboardLayout;
