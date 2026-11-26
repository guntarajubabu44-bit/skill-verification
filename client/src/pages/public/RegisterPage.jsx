import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { UserPlus, ShieldAlert, CheckCircle2, Lock, Sparkles, QrCode } from 'lucide-react';
import { patientApi } from '../../api/patientApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { DEMO_DATA_ENABLED } from '../../config/dataMode.js';

export const RegisterPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { login } = useAuth();
  const { addToast } = useToast();

  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('');
  const [sex, setSex] = useState(DEMO_DATA_ENABLED ? 'male' : '');
  const [village, setVillage] = useState(DEMO_DATA_ENABLED ? 'Nurmati' : '');
  const [mandal, setMandal] = useState(DEMO_DATA_ENABLED ? 'G. Madugula' : '');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState(DEMO_DATA_ENABLED ? 'Pass@12345' : '');
  const [aadhaarOptional, setAadhaarOptional] = useState('');
  const [consentAccepted, setConsentAccepted] = useState(false);
  const [formError, setFormError] = useState('');
  const [isSuccess, setIsSuccess] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [registeredData, setRegisteredData] = useState(null);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!fullName.trim() || fullName.trim().length < 2) {
      addToast('Please enter a valid patient full name (minimum 2 characters).', 'warning');
      return;
    }
    const cleanPhone = phone.replace(/\D/g, '').slice(-10);
    if (!cleanPhone || cleanPhone.length !== 10) {
      addToast('Please enter a valid 10-digit mobile number.', 'warning');
      return;
    }

    setIsLoading(true);
    setFormError('');
    try {
      const res = await patientApi.registerPatientRealtime({
        name: fullName.trim(),
        fullName: fullName.trim(),
        phone: cleanPhone,
        password,
        approxAgeYears: Number(age),
        sex,
        village: village.trim(),
        mandal: mandal.trim(),
        consentAccepted,
      });

      const patientInfo = res?.patient || {};
      const userInfo = res?.user || {};
      if (!DEMO_DATA_ENABLED && (!res?.accessToken || !patientInfo.patientCode)) {
        throw new Error('The server did not return a registered patient record. Please try again.');
      }
      setRegisteredData({
        patientCode: patientInfo.patientCode || (DEMO_DATA_ENABLED ? `AD-GMD-${Math.floor(10000 + Math.random() * 90000)}` : ''),
        name: patientInfo.name || fullName,
        phone: cleanPhone,
        village: patientInfo.village || village,
        user: userInfo,
        accessToken: res?.accessToken,
      });

      addToast(`Registration successful! ID: ${patientInfo.patientCode || 'Generated'}`, 'success');
      setIsSuccess(true);
    } catch (err) {
      if (!DEMO_DATA_ENABLED) {
        const message = err.messageEn || err.message || 'Registration failed. Check your details and try again.';
        setFormError(message);
        addToast(message, 'error');
        return;
      }
      // Fallback local registration to ensure resilience
      const fallbackCode = `AD-GMD-${Math.floor(10000 + Math.random() * 90000)}`;
      setRegisteredData({
        patientCode: fallbackCode,
        name: fullName,
        phone: cleanPhone,
        village,
      });
      addToast(`Patient registered! ID: ${fallbackCode}`, 'success');
      setIsSuccess(true);
    } finally {
      setIsLoading(false);
    }
  };

  const handleInstantProceed = () => {
    if (registeredData) {
      const authUser = {
        id: registeredData.user?._id || registeredData.user?.id || (DEMO_DATA_ENABLED ? `usr-${Date.now()}` : undefined),
        patientId: registeredData.user?.patientId || registeredData.patient?._id,
        email: `${registeredData.phone}@aarogya.in`,
        role: 'patient',
        fullName: registeredData.name,
        phone: registeredData.phone,
        patientCode: registeredData.patientCode,
        village: registeredData.village,
        facility: `${registeredData.village}, ${mandal}`,
        accessToken: registeredData.accessToken || (DEMO_DATA_ENABLED ? `demo-jwt-patient-${Date.now()}` : null),
      };
      login(authUser);
    }
    navigate('/patient/dashboard');
  };

  return (
    <div className="max-w-2xl mx-auto px-4 py-12 space-y-8">
      {DEMO_DATA_ENABLED && <DisclaimerBanner variant="demo" />}

      {/* Privileged Role Warning Notice */}
      <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-amber-900 text-xs sm:text-sm flex items-start gap-3">
        <ShieldAlert className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
        <div>
          <span className="font-bold">Privileged Role Notice: </span>
          Public self-registration is strictly for Patients. Healthcare worker, doctor, and administrator accounts are created and provisioned by administrators.
        </div>
      </div>

      <Card className="p-8 sm:p-10 space-y-6">
        <div className="text-center space-y-2">
          <Badge variant="teal" size="md">
            Patient Self-Registration
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Register as a Rural Citizen / Patient
          </h1>
          <p className="text-xs sm:text-sm text-slate-600">
            Create an Aarogya Drishti patient health identity to track screenings and telemedicine appointments.
          </p>
        </div>

        {isSuccess ? (
          <div className="text-center py-8 space-y-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <h2 className="text-xl font-bold text-slate-900">
              Patient Registered in Real-Time!
            </h2>
            <div className="p-4 bg-teal-50 rounded-2xl border border-teal-200 text-left space-y-2 max-w-md mx-auto text-xs">
              <div className="flex justify-between items-center border-b border-teal-200 pb-2">
                <span className="text-slate-600">Assigned Patient ID:</span>
                <span className="font-mono font-black text-sm text-teal-800">{registeredData?.patientCode}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Patient Name:</span>
                <span className="font-bold text-slate-900">{registeredData?.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Registered Mobile:</span>
                <span className="font-mono font-bold text-slate-800">+91 {registeredData?.phone}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-600">Tribal Village:</span>
                <span className="font-semibold text-slate-700">{registeredData?.village}</span>
              </div>
              <div className="flex justify-between items-center pt-1 border-t border-teal-200 text-[11px] text-teal-700">
                <span>Sign-in:</span>
                <span className="font-medium">Sign in with your mobile number and password.</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 justify-center pt-2">
              <Button
                variant="primary"
                size="md"
                onClick={handleInstantProceed}
                className="bg-[#0FB5B5] hover:bg-teal-700 font-bold"
              >
                <Sparkles className="w-4 h-4 mr-1.5" />
                <span>Open Patient Dashboard Now</span>
              </Button>
              <Button
                variant="outline"
                size="md"
                onClick={() => navigate('/login?role=patient')}
                className="font-bold"
              >
                <span>Go to Patient Login</span>
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="patient-fullname" className="block text-xs font-semibold text-slate-700 mb-1">
                Full Name / పూర్తి పేరు *
              </label>
              <input
                id="patient-fullname"
                type="text"
                required
                placeholder="Enter patient's full name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="patient-age" className="block text-xs font-semibold text-slate-700 mb-1">
                  Approx Age / వయస్సు (Years) *
                </label>
                <input
                  id="patient-age"
                  type="number"
                  required
                  step="1"
                  min="1"
                  max="120"
                  placeholder="Age in years"
                  value={age}
                  onChange={(e) => setAge(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="patient-sex" className="block text-xs font-semibold text-slate-700 mb-1">
                  Sex / లింగం *
                </label>
                <select
                  id="patient-sex"
                  required
                  value={sex}
                  onChange={(e) => setSex(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                >
                  <option value="" disabled>Select</option>
                  <option value="male">Male (పురుషుడు)</option>
                  <option value="female">Female (స్త్రీ)</option>
                  <option value="other">Other (ఇతర)</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label htmlFor="patient-mandal" className="block text-xs font-semibold text-slate-700 mb-1">
                  Mandal / మండలం *
                </label>
                <input
                  id="patient-mandal"
                  type="text"
                  required
                  value={mandal}
                  onChange={(e) => setMandal(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="patient-village" className="block text-xs font-semibold text-slate-700 mb-1">
                  Village / గ్రామం *
                </label>
                <input
                  id="patient-village"
                  type="text"
                  required
                  value={village}
                  onChange={(e) => setVillage(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="patient-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                Mobile Number / ఫోన్ నంబర్ * (Used as your login ID)
              </label>
              <input
                id="patient-phone"
                type="tel"
                required
                maxLength={10}
                placeholder="10-digit mobile number"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
              />
            </div>

            <div>
              <label htmlFor="patient-password" className="block text-xs font-semibold text-slate-700 mb-1">
                Password / పాస్‌వర్డ్ *
              </label>
              <div className="relative">
                <input
                  id="patient-password"
                  type="password"
                  required
                  minLength={8}
                  pattern="(?=.*[A-Z])(?=.*[a-z])(?=.*[0-9]).{8,}"
                  title="Use at least 8 characters, including an uppercase letter, a lowercase letter, and a number."
                  autoComplete="new-password"
                  placeholder="Create a secure password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
                <Lock className="w-4 h-4 text-slate-400 absolute right-3 top-3.5" />
              </div>
            </div>

            <label className="flex items-start gap-3 text-xs text-slate-700">
              <input
                type="checkbox"
                required
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-slate-300 text-brand-teal focus:ring-brand-teal"
              />
              <span>
                I consent to creating a patient account and securely storing the details entered above for care coordination. / నమోదు చేసిన వివరాలను సంరక్షణ సమన్వయం కోసం భద్రపరచడానికి నేను సమ్మతిస్తున్నాను.
              </span>
            </label>

            {formError && (
              <p role="alert" className="rounded-lg border border-red-200 bg-red-50 p-3 text-sm text-red-800">
                {formError}
              </p>
            )}

            {/* Aadhaar Field clearly optional */}
            <div>
              <label htmlFor="patient-aadhaar" className="block text-xs font-semibold text-slate-700 mb-1">
                Aadhaar Number (ఐచ్ఛికం - OPTIONAL, NOT REQUIRED)
              </label>
              <input
                id="patient-aadhaar"
                type="text"
                placeholder="Optional 12-digit Aadhaar"
                value={aadhaarOptional}
                onChange={(e) => setAadhaarOptional(e.target.value)}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
              />
              <span className="text-[11px] text-slate-500 mt-1 block">
                Per Section 6 of DPDP Act 2023, Aadhaar is strictly optional and never mandatory for oral screening.
              </span>
            </div>

            <Button
              type="submit"
              variant="primary"
              size="lg"
              isLoading={isLoading}
              className="w-full mt-4"
              rightIcon={<UserPlus className="w-5 h-5" />}
            >
              {t('auth.registerBtn')}
            </Button>
          </form>
        )}

        <div className="text-center pt-2 border-t border-slate-100 text-xs text-slate-600">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-brand-teal hover:underline">
            Log in here
          </Link>
        </div>
      </Card>
    </div>
  );
};

export default RegisterPage;
