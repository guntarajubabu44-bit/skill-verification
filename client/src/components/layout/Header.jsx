import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth } from '../../context/AuthContext.jsx';
import LanguageToggle from '../common/LanguageToggle.jsx';
import OnlineStatusIndicator from '../common/OnlineStatusIndicator.jsx';
import NotificationCenter from '../notification/NotificationCenter.jsx';
import {
  Menu,
  X,
  Activity,
  User,
  Settings,
  LogOut,
  LogIn,
  UserPlus,
} from 'lucide-react';

export const Header = () => {
  const { t } = useTranslation();
  const location = useLocation();
  const navigate = useNavigate();
  const { user, isAuthenticated, logout } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isActive = (path) => location.pathname === path;

  const publicNavLinks = [
    { to: '/', label: t('nav.home') },
    { to: '/register-patient', label: 'New Patient Registration' },
    { to: '/about', label: t('nav.about') },
    { to: '/services', label: t('nav.services') },
    { to: '/health-workers', label: t('nav.healthWorkers') },
    { to: '/doctors', label: t('nav.doctors') },
    { to: '/hospitals', label: t('nav.hospitals') },
    { to: '/contact', label: t('nav.contact') },
  ];

  const handleLogout = () => {
    logout();
    navigate('/');
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-slate-200 shadow-2xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Brand Logo */}
          <Link
            to="/"
            className="flex items-center gap-3 focus:outline-none focus:ring-2 focus:ring-brand-teal rounded-xl p-1"
          >
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-tr from-brand-teal-700 to-brand-teal flex items-center justify-center text-white shadow-md shadow-brand-teal/20">
              <Activity className="w-6 h-6 animate-pulse" />
            </div>
            <div>
              <span className="font-extrabold text-lg sm:text-xl text-slate-900 tracking-tight block">
                {t('brand.name')}
              </span>
              <span className="text-[11px] text-brand-teal font-semibold tracking-wide block uppercase">
                {t('brand.sub')}
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden lg:flex items-center gap-1 xl:gap-2" aria-label="Main Navigation">
            {publicNavLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                  isActive(item.to)
                    ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                    : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                }`}
              >
                {item.label}
              </Link>
            ))}

            {/* Profile & Settings (Only when authenticated) */}
            {isAuthenticated && (
              <>
                {(user?.role === 'mo' || user?.role === 'specialist') && (
                  <>
                    <Link
                      to="/doctor/dashboard"
                      className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                        isActive('/doctor') || isActive('/doctor/dashboard')
                          ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      Doctor Dashboard
                    </Link>
                    <Link
                      to="/investigations"
                      className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                        isActive('/investigations')
                          ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      Investigations
                    </Link>
                  </>
                )}
                {(user?.role === 'navigator' || user?.role === 'mo' || user?.role === 'specialist' || user?.role === 'admin') && (
                  <Link
                    to="/navigator"
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                      isActive('/navigator')
                        ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Navigator Desk
                  </Link>
                )}
                {(user?.role === 'admin' || user?.role === 'district_admin' || user?.role === 'mo' || user?.role === 'specialist') && (
                  <>
                    <Link
                      to="/district"
                      className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                        isActive('/district')
                          ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      District Analytics
                    </Link>
                    {(user?.role === 'admin' || user?.role === 'district_admin') && (
                      <Link
                        to="/admin/hospitals"
                        className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                          isActive('/admin/hospitals')
                            ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                            : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                        }`}
                      >
                        Manage Hospitals
                      </Link>
                    )}
                    <Link
                      to="/audit"
                      className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                        isActive('/audit')
                          ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                          : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                      }`}
                    >
                      Audit Trail
                    </Link>
                  </>
                )}
                {(user?.role === 'hospital_manager' || user?.role === 'admin') && (
                  <Link
                    to="/hospital-manager"
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                      isActive('/hospital-manager')
                        ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Hospital Operations
                  </Link>
                )}
                {user?.role === 'patient' && (
                  <Link
                    to="/patient/dashboard"
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                      isActive('/patient') || isActive('/patient/dashboard')
                        ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    My Health Portal
                  </Link>
                )}
                {user?.role === 'diagnostic_staff' && (
                  <Link
                    to="/diagnostic/orders"
                    className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center ${
                      isActive('/diagnostic/orders')
                        ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                        : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                    }`}
                  >
                    Diagnostic Portal
                  </Link>
                )}
                <Link
                  to="/profile"
                  className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center gap-1.5 ${
                    isActive('/profile')
                      ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <User className="w-4 h-4" />
                  <span>{t('nav.profile')}</span>
                </Link>
                <Link
                  to="/settings"
                  className={`px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[44px] flex items-center gap-1.5 ${
                    isActive('/settings')
                      ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  <Settings className="w-4 h-4" />
                  <span>{t('nav.settings')}</span>
                </Link>
              </>
            )}
          </nav>

          {/* Header Action Controls */}
          <div className="hidden lg:flex items-center gap-3">
            <NotificationCenter />
            <OnlineStatusIndicator />
            <LanguageToggle />

            {isAuthenticated ? (
              <button
                onClick={handleLogout}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium text-slate-700 hover:bg-slate-100 active:bg-slate-200 transition-colors min-h-[44px]"
              >
                <LogOut className="w-4 h-4 text-slate-500" />
                <span>{t('nav.logout')}</span>
              </button>
            ) : (
              <div className="flex items-center gap-2">
                <Link
                  to="/register"
                  className="px-4 py-2 text-sm font-semibold text-brand-teal hover:bg-brand-teal-50 rounded-xl transition-colors min-h-[44px] flex items-center"
                >
                  {t('nav.register')}
                </Link>
                <Link
                  to="/login"
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-brand-teal hover:bg-brand-teal-700 active:bg-brand-teal-800 rounded-xl shadow-sm transition-all min-h-[44px] flex items-center gap-1.5"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{t('nav.login')}</span>
                </Link>
              </div>
            )}
          </div>

          {/* Mobile Hamburger Button */}
          <div className="flex lg:hidden items-center gap-2">
            <NotificationCenter />
            <OnlineStatusIndicator className="hidden sm:inline-flex" />
            <LanguageToggle compact />
            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px] min-w-[44px] flex items-center justify-center"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {mobileMenuOpen && (
        <div className="lg:hidden border-t border-slate-200 bg-white px-4 pt-3 pb-6 space-y-2 shadow-xl animate-in slide-in-from-top duration-200">
          <nav className="flex flex-col space-y-1">
            {publicNavLinks.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileMenuOpen(false)}
                className={`px-4 py-3 rounded-xl text-base font-medium min-h-[44px] flex items-center ${
                  isActive(item.to)
                    ? 'text-brand-teal bg-brand-teal-50 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </Link>
            ))}

            {isAuthenticated ? (
              <>
                {(user?.role === 'mo' || user?.role === 'specialist') && (
                  <>
                    <Link
                      to="/doctor/dashboard"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] flex items-center"
                    >
                      Doctor Dashboard
                    </Link>
                    <Link
                      to="/investigations"
                      onClick={() => setMobileMenuOpen(false)}
                      className="px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] flex items-center"
                    >
                      Investigations
                    </Link>
                  </>
                )}
                {(user?.role === 'admin' || user?.role === 'district_admin' || user?.role === 'mo' || user?.role === 'specialist') && (
                  <Link
                    to="/district"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] flex items-center"
                  >
                    District Analytics
                  </Link>
                )}
                {user?.role === 'diagnostic_staff' && (
                  <Link
                    to="/diagnostic/orders"
                    onClick={() => setMobileMenuOpen(false)}
                    className="px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] flex items-center"
                  >
                    Diagnostic Portal
                  </Link>
                )}
                <Link
                  to="/profile"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] flex items-center gap-2"
                >
                  <User className="w-5 h-5 text-slate-500" />
                  <span>{t('nav.profile')}</span>
                </Link>
                <Link
                  to="/settings"
                  onClick={() => setMobileMenuOpen(false)}
                  className="px-4 py-3 rounded-xl text-base font-medium text-slate-700 hover:bg-slate-50 min-h-[44px] flex items-center gap-2"
                >
                  <Settings className="w-5 h-5 text-slate-500" />
                  <span>{t('nav.settings')}</span>
                </Link>
                <button
                  onClick={handleLogout}
                  className="w-full text-left px-4 py-3 rounded-xl text-base font-medium text-red-600 hover:bg-red-50 min-h-[44px] flex items-center gap-2"
                >
                  <LogOut className="w-5 h-5 text-red-500" />
                  <span>{t('nav.logout')}</span>
                </button>
              </>
            ) : (
              <div className="pt-4 border-t border-slate-100 flex flex-col gap-2">
                <Link
                  to="/register"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-3 text-base font-semibold text-brand-teal border border-brand-teal rounded-xl min-h-[44px] flex items-center justify-center gap-2"
                >
                  <UserPlus className="w-5 h-5" />
                  <span>{t('nav.register')}</span>
                </Link>
                <Link
                  to="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="w-full text-center py-3 text-base font-semibold text-white bg-brand-teal rounded-xl min-h-[44px] flex items-center justify-center gap-2 shadow-sm"
                >
                  <LogIn className="w-5 h-5" />
                  <span>{t('nav.login')}</span>
                </Link>
              </div>
            )}
          </nav>
        </div>
      )}
    </header>
  );
};

export default Header;
