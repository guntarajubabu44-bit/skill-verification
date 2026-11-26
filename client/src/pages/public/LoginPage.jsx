import React, { useState } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useAuth, normalizeRole } from '../../context/AuthContext.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { patientApi } from '../../api/patientApi.js';
import { useToast } from '../../components/common/Toast.jsx';
import { DEMO_DATA_ENABLED } from '../../config/dataMode.js';
import {
  Shield,
  UserCheck,
  Stethoscope,
  Building2,
  FlaskConical,
  User,
  Eye,
  EyeOff,
  LogIn,
  Zap,
  ArrowRight,
  CheckCircle2,
  Phone,
} from 'lucide-react';

export const LoginPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { login } = useAuth();
  const { addToast } = useToast();

  const redirectUrl = searchParams.get('redirect') || '';
  const initialRole = searchParams.get('role') || 'patient';

  const [selectedRole, setSelectedRole] = useState(initialRole);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState(DEMO_DATA_ENABLED ? 'Pass@12345' : '');
  const [showPassword, setShowPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [loginError, setLoginError] = useState('');

  // Patient Mobile + OTP Login State (Section 2.4 of Project Brief)
  const [phone, setPhone] = useState(DEMO_DATA_ENABLED ? '9848022338' : '');
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');

  const roles = [
    {
      id: 'patient',
      label: 'Patient / Citizen',
      labelTe: 'రోగి / పౌరుడు',
      icon: <User className="w-5 h-5" />,
      defaultEmail: 'patient.pangi@aarogya.gov.in',
      redirect: '/patient/dashboard',
      fullName: 'Pangi Nani (పాంగి నాని)',
      facility: 'Nurmati Habitation, G. Madugula',
      color: 'teal',
    },
    {
      id: 'vhw',
      label: 'Health Worker (ASHA / ANM)',
      labelTe: 'ఆరోగ్య కార్యకర్త (ఆశా / ANM)',
      icon: <UserCheck className="w-5 h-5" />,
      defaultEmail: 'vhw.gmadugula@aarogya.gov.in',
      redirect: '/staff/dashboard',
      fullName: 'Kumari Lakshmi (VHW/ASHA)',
      facility: 'PHC G. Madugula Sub-Centre',
      color: 'teal',
    },
    {
      id: 'mo',
      label: 'PHC Medical Officer',
      labelTe: 'PHC మెడికల్ ఆఫీసర్',
      icon: <Stethoscope className="w-5 h-5" />,
      defaultEmail: 'mo.gmadugula@aarogya.gov.in',
      redirect: '/doctor/dashboard',
      fullName: 'Dr. K. Srinivas, MBBS',
      facility: 'PHC G. Madugula',
      color: 'orange',
    },
    {
      id: 'specialist',
      label: 'Specialist Oncologist',
      labelTe: 'స్పెషలిస్ట్ ఆంకాలజిస్ట్',
      icon: <Building2 className="w-5 h-5" />,
      defaultEmail: 'specialist.kgh@aarogya.gov.in',
      redirect: '/doctor/dashboard',
      fullName: 'Dr. V. Ramana Rao, MCh Surgical Oncology',
      facility: 'King George Hospital (KGH) Visakhapatnam',
      color: 'orange',
    },
    {
      id: 'diagnostic_staff',
      label: 'Diagnostic Staff (Lab)',
      labelTe: 'డయాగ్నస్టిక్ ల్యాబ్ సిబ్బంది',
      icon: <FlaskConical className="w-5 h-5" />,
      defaultEmail: 'lab.kgh@aarogya.gov.in',
      redirect: '/staff/dashboard',
      fullName: 'S. Appala Naidu (Senior Lab Tech)',
      facility: 'Central Pathology Laboratory, KGH',
      color: 'purple',
    },
    {
      id: 'hospital_manager',
      label: 'Hospital Manager',
      labelTe: 'ఆసుపత్రి మేనేజర్',
      icon: <Building2 className="w-5 h-5" />,
      defaultEmail: 'manager.kgh@aarogya.gov.in',
      redirect: '/admin/dashboard',
      fullName: 'Sri K. Narayana Murthy',
      facility: 'KGH Regional Cancer Centre',
      color: 'indigo',
    },
    {
      id: 'admin',
      label: 'System / District Admin',
      labelTe: 'సిస్టమ్ / డిస్ట్రిక్ట్ అడ్మిన్',
      icon: <Shield className="w-5 h-5" />,
      defaultEmail: 'district.asr@aarogya.gov.in',
      redirect: '/admin/dashboard',
      fullName: 'Dr. P. Seshagiri Rao, DM&HO',
      facility: 'ITDA Paderu / ASR District HQ',
      color: 'slate',
    },
  ];

  const handleRoleSelect = (roleObj) => {
    if (!DEMO_DATA_ENABLED) return;
    setSelectedRole(roleObj.id);
    setEmail(roleObj.defaultEmail);
  };

  const executeLogin = async (roleId, customEmail) => {
    setIsLoading(true);
    const targetRole = roles.find((r) => r.id === roleId) || roles[0];
    const loginIdentifier = customEmail || email || (DEMO_DATA_ENABLED ? targetRole.defaultEmail : '');
    setLoginError('');
    if (!loginIdentifier || !password) {
      setLoginError('Enter your account credentials to continue.');
      setIsLoading(false);
      return;
    }

    try {
      // Attempt real backend login to obtain authenticated JWT Access Token
      const res = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          identifier: loginIdentifier,
          password,
        }),
      });
      const data = await res.json();

      if (data.success && data.data?.accessToken) {
        const userRole = data.data.user?.role || targetRole.id;
        const normRole = normalizeRole(userRole);
        const roleDashboard = {
          patient: '/patient/dashboard',
          admin: '/admin/dashboard',
          doctor: '/doctor/dashboard',
          staff: '/staff/dashboard',
        }[normRole] || targetRole.redirect || '/patient/dashboard';

        const authUser = {
          id: data.data.user?.id || data.data.user?._id,
          email: data.data.user?.email || loginIdentifier,
          role: userRole,
          fullName: data.data.user?.fullName || targetRole.fullName,
          phone: data.data.user?.phone || (roleId === 'patient' ? phone : undefined),
          patientCode: data.data.user?.patientCode,
          facility: targetRole.facility,
          accessToken: data.data.accessToken,
        };
        login(authUser);
        setIsLoading(false);
        navigate(redirectUrl || roleDashboard);
        return;
      }
      if (!DEMO_DATA_ENABLED) {
        setLoginError(data.error?.messageEn || 'Sign-in failed. Check your credentials and try again.');
        setIsLoading(false);
        return;
      }
    } catch (err) {
      if (!DEMO_DATA_ENABLED) {
        setLoginError(err.message || 'Unable to reach the sign-in server. Try again when connected.');
        setIsLoading(false);
        return;
      }
    }

    // Fallback if backend offline
    const normRole = normalizeRole(targetRole.id);
    const roleDashboard = {
      patient: '/patient/dashboard',
      admin: '/admin/dashboard',
      doctor: '/doctor/dashboard',
      staff: '/staff/dashboard',
    }[normRole] || targetRole.redirect || '/patient/dashboard';

    const userData = {
      email: loginIdentifier,
      role: targetRole.id,
      fullName: targetRole.fullName,
      facility: targetRole.facility,
      accessToken: `demo-jwt-${targetRole.id}-${Date.now()}`,
    };
    login(userData);
    setIsLoading(false);
    navigate(redirectUrl || roleDashboard);
  };

  const handleInstantLogin = (roleObj) => {
    handleRoleSelect(roleObj);
    executeLogin(roleObj.id, roleObj.defaultEmail);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    const activeRoleObj = roles.find((r) => r.id === selectedRole) || roles[0];
    executeLogin(selectedRole, email || (DEMO_DATA_ENABLED ? activeRoleObj.defaultEmail : ''));
  };

  const handleSendOtp = async () => {
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) {
      setOtpError('Please enter a valid 10-digit mobile number.');
      return;
    }
    setOtpError('');
    setIsLoading(true);
    try {
      const res = await patientApi.requestOtp(cleanPhone);
      setOtpSent(true);
      setOtp(DEMO_DATA_ENABLED ? res.otp || '2026' : '');
      addToast(res.messageEn || `OTP sent to +91 ${cleanPhone}`, 'info');
    } catch (e) {
      if (DEMO_DATA_ENABLED) {
        setOtpSent(true);
        setOtp('2026');
      } else {
        setOtpError(e.message || 'Unable to send a verification code. Try again when connected.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length < 10) {
      setOtpError('Please enter a valid 10-digit mobile number.');
      return;
    }
    if (!otp || otp.length < 4) {
      setOtpError('Enter the verification code sent to your phone.');
      return;
    }
    setIsLoading(true);
    setOtpError('');
    try {
      const res = await patientApi.verifyOtp(cleanPhone, otp);
      if (res?.accessToken) {
        const userInfo = res.user || {};
        const authUser = {
          id: userInfo.id || userInfo._id || `pat-${cleanPhone}`,
          email: userInfo.email || `${cleanPhone}@aarogya.in`,
          role: 'patient',
          fullName: userInfo.fullName || `Citizen ${cleanPhone.slice(-4)}`,
          phone: cleanPhone,
          patientCode: userInfo.patientCode || `AD-GMD-${cleanPhone.slice(-4)}`,
          facility: 'PHC G. Madugula Sub-Centre',
          accessToken: res.accessToken,
        };
        login(authUser);
        setIsLoading(false);
        navigate(redirectUrl || '/patient/dashboard');
        return;
      }
    } catch (err) {
      if (!DEMO_DATA_ENABLED) {
        setOtpError(err.message || 'Verification failed. Request a new code and try again.');
        setIsLoading(false);
        return;
      }
    }
    // Fallback if backend offline
    executeLogin('patient', `${cleanPhone}@aarogya.in`);
  };

  const activeRole = roles.find((r) => r.id === selectedRole) || roles[0];

  return (
    <div className="max-w-3xl mx-auto px-4 py-10 space-y-8">
      {DEMO_DATA_ENABLED && <DisclaimerBanner variant="demo" />}

      <Card className="p-6 sm:p-10 space-y-6 shadow-xl border-slate-200">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-brand-teal text-xs font-bold border border-teal-200">
            <Zap className="w-3.5 h-3.5 text-brand-teal" />
            <span>{DEMO_DATA_ENABLED ? 'INSTANT DEMO AUTHENTICATION ACTIVE' : 'SECURE ACCOUNT SIGN-IN'}</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {t('auth.loginHeading')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-600 max-w-xl mx-auto">
            {DEMO_DATA_ENABLED
              ? 'Choose an evaluator role or sign in with demo credentials.'
              : 'Sign in with the account credentials issued to you.'}
          </p>
        </div>

        {/* 6 Role Selection Tiles with 1-Click Fast Entry */}
        {DEMO_DATA_ENABLED && <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
          {roles.map((r) => {
            const isSelected = selectedRole === r.id;
            return (
              <button
                key={r.id}
                type="button"
                onClick={() => handleRoleSelect(r)}
                onDoubleClick={() => handleInstantLogin(r)}
                className={`p-4 rounded-2xl border text-left transition-all flex flex-col justify-between cursor-pointer min-h-[110px] relative group ${
                  isSelected
                    ? 'border-brand-teal bg-brand-teal-50/90 ring-2 ring-brand-teal text-slate-900 shadow-md'
                    : 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50 text-slate-700'
                }`}
              >
                <div className="flex items-center justify-between w-full">
                  <div
                    className={`w-9 h-9 rounded-xl flex items-center justify-center transition-colors ${
                      isSelected
                        ? 'bg-brand-teal text-white'
                        : 'bg-slate-100 text-slate-600 group-hover:bg-slate-200'
                    }`}
                  >
                    {r.icon}
                  </div>

                  {isSelected && (
                    <span className="text-[10px] font-bold bg-brand-teal text-white px-2 py-0.5 rounded-full flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      <span>Active</span>
                    </span>
                  )}
                </div>

                <div className="mt-2 w-full">
                  <div className="font-extrabold text-xs sm:text-sm leading-snug">{r.label}</div>
                  <div className="text-[11px] text-slate-500 font-telugu mt-0.5">
                    {r.labelTe}
                  </div>
                </div>

                {/* 1-Click Fast-Entry Pill on Card */}
                <span
                  onClick={(e) => {
                    e.stopPropagation();
                    handleInstantLogin(r);
                  }}
                  className={`mt-3 w-full py-1.5 px-2 rounded-xl text-[11px] font-bold flex items-center justify-center gap-1 transition-all ${
                    isSelected
                      ? 'bg-brand-teal hover:bg-teal-700 text-white shadow-xs'
                      : 'bg-slate-100 hover:bg-slate-200 text-slate-700'
                  }`}
                >
                  <span>1-Click Enter Portal</span>
                  <ArrowRight className="w-3 h-3" />
                </span>
              </button>
            );
          })}
        </div>}

        {/* Primary Instant 1-Click Action Bar */}
        {DEMO_DATA_ENABLED && <div className="bg-gradient-to-r from-teal-50 via-white to-teal-50 border border-teal-200 rounded-2xl p-4 flex flex-col sm:flex-row items-center justify-between gap-3">
          <div className="flex items-center gap-3 text-left">
            <div className="w-10 h-10 rounded-xl bg-brand-teal text-white flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-900">
                Selected Persona: <span className="text-brand-teal">{activeRole.fullName}</span>
              </div>
              <div className="text-[11px] text-slate-500">
                Facility: {activeRole.facility}
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="primary"
            size="md"
            isLoading={isLoading}
            onClick={() => handleInstantLogin(activeRole)}
            className="w-full sm:w-auto px-6 py-2.5 bg-brand-teal hover:bg-teal-700 text-white font-bold text-xs flex items-center justify-center gap-2"
          >
            <LogIn className="w-4 h-4" />
            <span>Enter Portal Directly Now</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>}

        {/* Patient Mobile + OTP Login Box (Section 2.4 of Project Brief) */}
        {DEMO_DATA_ENABLED && selectedRole === 'patient' && (
          <div className="bg-teal-50/70 border border-teal-200 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="font-extrabold text-xs text-slate-900 uppercase tracking-wider flex items-center gap-1.5">
                <Phone className="w-4 h-4 text-brand-teal" />
                <span>Patient Mobile Number & OTP Verification (Section 2.4)</span>
              </span>
              <span className="text-[10px] bg-teal-100 text-teal-800 font-bold px-2 py-0.5 rounded-full font-telugu">
                పౌరుల లాగిన్
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  10-Digit Mobile Number / ఫోన్ నంబర్
                </label>
                <div className="flex gap-2">
                  <span className="px-3 py-2 bg-slate-100 border border-slate-300 rounded-xl text-slate-600 font-mono flex items-center">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="98480 22338"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-brand-teal"
                  />
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSendOtp}
                    className="text-xs bg-white text-brand-teal border-teal-300 whitespace-nowrap font-bold"
                  >
                    {otpSent ? 'Resend' : 'Send OTP'}
                  </Button>
                </div>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">
                  Enter 4-Digit OTP / OTP నమోదు చేయండి
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    maxLength={4}
                    value={otp}
                    onChange={(e) => setOtp(e.target.value)}
                    placeholder="2026"
                    className="flex-1 px-3 py-2 rounded-xl border border-slate-300 text-xs font-mono text-center tracking-widest font-bold"
                  />
                  <Button
                    type="button"
                    variant="primary"
                    size="sm"
                    onClick={handleVerifyOtp}
                    className="bg-brand-teal hover:bg-teal-700 text-white font-bold text-xs"
                  >
                    Verify & Enter
                  </Button>
                </div>
              </div>
            </div>

            {otpSent && (
              <div className="text-[11px] text-teal-800 bg-teal-100/70 p-2.5 rounded-xl flex items-center justify-between border border-teal-200">
                <span>SMS delivered to +91 {phone} via NIC Gateway.</span>
                <span className="font-bold font-mono bg-white px-2 py-0.5 rounded shadow-2xs">
                  Demo OTP: 2026
                </span>
              </div>
            )}
            {otpError && <div className="text-[11px] text-red-600 font-bold">{otpError}</div>}
          </div>
        )}

        {/* Traditional Credentials Form (Collapsed/Secondary) */}
        <form onSubmit={handleSubmit} className="space-y-4 pt-4 border-t border-slate-100">
          <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
            {DEMO_DATA_ENABLED ? 'Or sign in with custom credentials:' : 'Account credentials'}
          </div>

          <div>
              <label htmlFor="login-email" className="block text-xs font-semibold text-slate-700 mb-1">
              Mobile Number, Email, or Username / మొబైల్, ఇమెయిల్ లేదా యూజర్ ID
            </label>
            <input
              id="login-email"
              type="text"
              required
              value={email}
              autoComplete="username"
              placeholder="Enter your mobile number, email, or username"
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-4 py-2.5 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-brand-teal min-h-[44px]"
            />
          </div>

          <div>
            <label htmlFor="login-password" className="block text-xs font-semibold text-slate-700 mb-1">
              Password / పాస్‌వర్డ్
            </label>
            <div className="relative">
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full px-4 py-2.5 pr-11 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-brand-teal min-h-[44px]"
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 p-1"
                aria-label="Toggle password visibility"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
            {DEMO_DATA_ENABLED && <span className="text-[11px] text-slate-500 mt-1 block">
              Evaluator Demo Password: <code className="bg-slate-100 px-1 py-0.5 rounded font-mono">Pass@12345</code>
            </span>}
          </div>

          <Button
            type="submit"
            variant="outline"
            size="md"
            isLoading={isLoading}
            className="w-full mt-2 text-xs font-bold"
            rightIcon={<LogIn className="w-4 h-4" />}
          >
            {t('auth.signInBtn')}
          </Button>
        </form>

        {loginError && <p role="alert" className="text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">{loginError}</p>}

        <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-600 flex items-center justify-between">
          {DEMO_DATA_ENABLED && <Link to="/demo" className="font-semibold text-teal-700 hover:underline">
            ← 15-Step Evaluator Walkthrough
          </Link>}
          <Link to="/register-patient" className="font-semibold text-brand-teal hover:underline">
            Register New Rural Patient →
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default LoginPage;
