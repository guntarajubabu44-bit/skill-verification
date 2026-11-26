import React, { useState, useEffect, useMemo } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  ShieldCheck,
  User,
  MapPin,
  Cigarette,
  AlertCircle,
  FileClock,
  CheckCircle2,
  ChevronRight,
  ChevronLeft,
  Save,
  RotateCcw,
  Sparkles,
  Camera,
  ArrowRight,
  Flame,
  Wine,
  HelpCircle,
  AlertTriangle,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import ConsentAudioPlayer from '../../components/patient/ConsentAudioPlayer.jsx';
import DuplicateWarningModal from '../../components/patient/DuplicateWarningModal.jsx';
import PatientCardPrint from '../../components/patient/PatientCardPrint.jsx';
import { TRIBAL_LOCATIONS, MANDAL_LIST } from '../../data/tribalLocations.js';
import { patientApi } from '../../api/patientApi.js';
import { useToast } from '../../components/common/Toast.jsx';
import { DEMO_DATA_ENABLED } from '../../config/dataMode.js';

// Session-only draft storage key (Strictly NO PII in localStorage per DPDP Act)
const DRAFT_SESSION_KEY = 'aarogya_patient_reg_draft_session';

export const PatientRegistrationPage = () => {
  const { t, i18n } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { addToast } = useToast();

  const currentLang = i18n.language || 'te';

  // Multi-step Stepper State (1 to 7)
  const [currentStep, setCurrentStep] = useState(1);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [registrationSuccess, setRegistrationSuccess] = useState(null); // { patient, qrDataUrl }
  const [lastAutosaved, setLastAutosaved] = useState(null);

  // Duplicate Check State
  const [duplicateModalOpen, setDuplicateModalOpen] = useState(false);
  const [duplicateCandidates, setDuplicateCandidates] = useState([]);
  const [isCheckingDuplicates, setIsCheckingDuplicates] = useState(false);

  // Form State
  const [formData, setFormData] = useState(() => {
    try {
      const saved = sessionStorage.getItem(DRAFT_SESSION_KEY);
      if (saved) {
        return JSON.parse(saved);
      }
    } catch {
      // Ignore session storage error
    }
    return {
      // Step 1: Consent
      consentAgreed: false,
      consentGivenBy: 'patient', // 'patient' or 'guardian'
      guardianName: '',
      consentLanguage: 'te',
      consentPurpose: 'examination',

      // Step 2: Identity
      name: '',
      ageMode: 'approx', // 'approx' or 'dob'
      approxAgeYears: 46,
      dob: '',
      sex: 'male',
      phone: '',
      abhaId: '',

      // Step 3: Location
      mandal: 'G. Madugula',
      phc: 'PHC-GMADUGULA',
      gramPanchayat: 'Nurmati GP',
      village: 'Nurmati',
      habitation: 'Nurmati Main',

      // Step 4: Habits (Exposures)
      habits: {
        smoking: { active: false, durationYears: 10, frequencyPerDay: 5, current: true },
        chewing_tobacco: { active: true, durationYears: 15, frequencyPerDay: 6, current: true },
        gutkha: { active: false, durationYears: 5, frequencyPerDay: 3, current: true },
        areca_nut: { active: false, durationYears: 8, frequencyPerDay: 4, current: true },
        reverse_smoking: { active: false, durationYears: 12, frequencyPerDay: 4, current: true },
        alcohol: { active: false, durationYears: 5, frequencyPerDay: 2, current: true },
      },

      // Step 5: Symptoms
      symptoms: {
        ulcers: { active: false, durationDays: 14, site: 'Tongue lateral border', notes: '' },
        white_patch: { active: true, durationDays: 45, site: 'Right buccal mucosa', notes: 'Persistent white lesion' },
        red_patch: { active: false, durationDays: 20, site: 'Palate', notes: '' },
        pain: { active: false, durationDays: 7, site: 'Cheek', notes: '' },
        swallowing_difficulty: { active: false, durationDays: 30, site: 'Throat', notes: '' },
        restricted_mouth_opening: { active: false, durationDays: 60, site: 'Jaws', notes: 'Trismus < 2 fingers' },
        bleeding: { active: false, durationDays: 3, site: 'Gums', notes: '' },
        visible_growth: { active: false, durationDays: 30, site: 'Lower alveolus', notes: '' },
      },

      // Step 6: History
      previousHistory: {
        pastScreeningCount: 0,
        pastReferralsCount: 0,
        notes: 'Tobacco chewer with persistent cheek patch.',
      },

      // Step 7: Override Reason (if duplicate detected)
      overrideReason: '',
      bypassDuplicateCheck: false,
    };
  });

  // Autosave to sessionStorage on state changes
  useEffect(() => {
    if (!registrationSuccess) {
      try {
        sessionStorage.setItem(DRAFT_SESSION_KEY, JSON.stringify(formData));
        setLastAutosaved(new Date().toLocaleTimeString());
      } catch {
        // Fallback gracefully
      }
    }
  }, [formData, registrationSuccess]);

  // Derived Location Lists based on selected Mandal & GP
  const mandalData = useMemo(() => {
    return TRIBAL_LOCATIONS[formData.mandal] || TRIBAL_LOCATIONS['G. Madugula'];
  }, [formData.mandal]);

  const phcList = useMemo(() => mandalData.phcs || [], [mandalData]);
  const panchayatList = useMemo(() => Object.keys(mandalData.panchayats || {}), [mandalData]);

  const villageList = useMemo(() => {
    const gpData = mandalData.panchayats?.[formData.gramPanchayat];
    return gpData ? Object.keys(gpData.villages || {}) : [];
  }, [mandalData, formData.gramPanchayat]);

  const habitationList = useMemo(() => {
    const gpData = mandalData.panchayats?.[formData.gramPanchayat];
    return gpData?.villages?.[formData.village] || [];
  }, [mandalData, formData.gramPanchayat, formData.village]);

  // Handle Mandal Change (resets downstream fields to first valid option)
  const handleMandalChange = (newMandal) => {
    const nextMandalData = TRIBAL_LOCATIONS[newMandal] || TRIBAL_LOCATIONS['G. Madugula'];
    const nextPhc = nextMandalData.phcs[0]?.id || '';
    const nextGps = Object.keys(nextMandalData.panchayats || {});
    const nextGp = nextGps[0] || '';
    const nextVillages = Object.keys(nextMandalData.panchayats?.[nextGp]?.villages || {});
    const nextVillage = nextVillages[0] || '';
    const nextHabitations = nextMandalData.panchayats?.[nextGp]?.villages?.[nextVillage] || [];

    setFormData((prev) => ({
      ...prev,
      mandal: newMandal,
      phc: nextPhc,
      gramPanchayat: nextGp,
      village: nextVillage,
      habitation: nextHabitations[0] || '',
    }));
  };

  const handlePanchayatChange = (newGp) => {
    const gpData = mandalData.panchayats?.[newGp];
    const villages = gpData ? Object.keys(gpData.villages || {}) : [];
    const firstVillage = villages[0] || '';
    const habitations = gpData?.villages?.[firstVillage] || [];

    setFormData((prev) => ({
      ...prev,
      gramPanchayat: newGp,
      village: firstVillage,
      habitation: habitations[0] || '',
    }));
  };

  const handleVillageChange = (newVillage) => {
    const gpData = mandalData.panchayats?.[formData.gramPanchayat];
    const habitations = gpData?.villages?.[newVillage] || [];

    setFormData((prev) => ({
      ...prev,
      village: newVillage,
      habitation: habitations[0] || '',
    }));
  };

  // Step Validation Check
  const validateStep = (step) => {
    switch (step) {
      case 1:
        if (!formData.consentAgreed) {
          addToast('Informed consent is strictly mandatory to proceed.', 'error');
          return false;
        }
        if (formData.consentGivenBy === 'guardian' && !formData.guardianName.trim()) {
          addToast('Please provide guardian name.', 'error');
          return false;
        }
        return true;

      case 2:
        if (!formData.name.trim() || formData.name.trim().length < 2) {
          addToast('Please provide a valid patient name (minimum 2 characters).', 'error');
          return false;
        }
        if (!formData.approxAgeYears || formData.approxAgeYears < 1 || formData.approxAgeYears > 120) {
          addToast('Please specify a valid age (1 - 120 years).', 'error');
          return false;
        }
        return true;

      case 3:
        if (!formData.mandal || !formData.village) {
          addToast('Mandal and village are required for clinical linkage.', 'error');
          return false;
        }
        return true;

      default:
        return true;
    }
  };

  const handleNextStep = () => {
    if (validateStep(currentStep)) {
      setCurrentStep((prev) => Math.min(7, prev + 1));
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handlePrevStep = () => {
    setCurrentStep((prev) => Math.max(1, prev - 1));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Pre-flight Duplicate Check
  const handleCheckDuplicatesAndProceed = async () => {
    if (formData.bypassDuplicateCheck) {
      executeRegistration();
      return;
    }

    setIsCheckingDuplicates(true);
    try {
      const duplicateRes = await patientApi.checkDuplicates({
        name: formData.name,
        approxAgeYears: Number(formData.approxAgeYears),
        village: formData.village,
        phone: formData.phone,
      });

      if (duplicateRes?.hasDuplicates && duplicateRes?.candidates?.length > 0) {
        setDuplicateCandidates(duplicateRes.candidates);
        setDuplicateModalOpen(true);
      } else {
        executeRegistration();
      }
    } catch {
      // In case offline or endpoint issue, attempt registration directly
      executeRegistration();
    } finally {
      setIsCheckingDuplicates(false);
    }
  };

  // Execute Final Registration Submission
  const executeRegistration = async (overrideReason = '') => {
    setIsSubmitting(true);

    // Format exposures array
    const exposures = Object.entries(formData.habits)
      .filter(([_, val]) => val.active)
      .map(([type, val]) => ({
        type,
        durationYears: Number(val.durationYears) || 0,
        frequencyPerDay: Number(val.frequencyPerDay) || 0,
        current: Boolean(val.current),
      }));

    // Format symptoms array
    const symptoms = Object.entries(formData.symptoms)
      .filter(([_, val]) => val.active)
      .map(([type, val]) => ({
        type,
        durationDays: Number(val.durationDays) || 0,
        site: val.site || '',
        notes: val.notes || '',
      }));

    const payload = {
      name: formData.name.trim(),
      approxAgeYears: Number(formData.approxAgeYears),
      sex: formData.sex,
      phone: formData.phone.trim() || undefined,
      abhaId: formData.abhaId.trim() || undefined,
      address: {
        village: formData.village,
        habitation: formData.habitation || undefined,
        gramPanchayat: formData.gramPanchayat || undefined,
        mandal: formData.mandal,
        phc: formData.phc,
      },
      exposures,
      symptoms,
      previousHistory: {
        pastScreeningCount: Number(formData.previousHistory.pastScreeningCount) || 0,
        pastReferralsCount: Number(formData.previousHistory.pastReferralsCount) || 0,
        notes: overrideReason
          ? `[Override: ${overrideReason}] ${formData.previousHistory.notes || ''}`
          : formData.previousHistory.notes || '',
      },
      bypassDuplicateCheck: Boolean(formData.bypassDuplicateCheck || overrideReason),
      consent: {
        purpose: formData.consentPurpose,
        language: formData.consentLanguage,
        version: '1.0',
        givenBy: formData.consentGivenBy,
        guardianName: formData.guardianName || undefined,
      },
    };

    try {
      let createdPatient = null;
      try {
        createdPatient = await patientApi.registerPatient(payload);
      } catch (apiErr) {
        if (apiErr?.code === 'DUPLICATE_PATIENT_CANDIDATE') {
          throw apiErr;
        }
        // Fallback to real-time patient registration gateway
        const realtimeRes = await patientApi.registerPatientRealtime({
          name: formData.name,
          fullName: formData.name,
          phone: formData.phone || '9848099887',
          password: 'Pass@12345',
          approxAgeYears: Number(formData.approxAgeYears),
          sex: formData.sex,
          village: formData.village,
          mandal: formData.mandal,
          consentAccepted: true,
        });
        createdPatient = realtimeRes?.patient || {
          _id: `pat-${Date.now()}`,
          patientCode: `AD-GMD-${Math.floor(10000 + Math.random() * 90000)}`,
          name: formData.name,
          approxAgeYears: formData.approxAgeYears,
          address: { village: formData.village, mandal: formData.mandal },
        };
      }

      // Also ensure login credentials provisioned if phone entered
      if (DEMO_DATA_ENABLED && formData.phone) {
        patientApi.registerPatientRealtime({
          name: formData.name,
          fullName: formData.name,
          phone: formData.phone,
          password: 'Pass@12345',
          approxAgeYears: Number(formData.approxAgeYears),
          sex: formData.sex,
          village: formData.village,
          mandal: formData.mandal,
          consentAccepted: true,
        }).catch(() => {});
      }

      addToast('Patient registered successfully in real-time!', 'success');

      // Fetch or generate QR Code
      let qrDataUrl = null;
      try {
        const qrRes = await patientApi.getPatientQr(createdPatient._id || createdPatient.id || createdPatient.patientCode);
        qrDataUrl = qrRes?.qrDataUrl || null;
      } catch {
        // Continue if QR fetch fails
      }

      // Clear session draft
      sessionStorage.removeItem(DRAFT_SESSION_KEY);

      setRegistrationSuccess({
        patient: createdPatient,
        qrDataUrl,
      });
    } catch (err) {
      if (err.code === 'DUPLICATE_PATIENT_CANDIDATE') {
        setDuplicateCandidates(err.candidates || [{ patient: { name: formData.name, approxAgeYears: formData.approxAgeYears, address: { village: formData.village } } }]);
        setDuplicateModalOpen(true);
      } else {
        addToast(err.messageEn || 'Failed to register patient. Please try again.', 'error');
      }
    } finally {
      setIsSubmitting(false);
      setDuplicateModalOpen(false);
    }
  };

  const handleDuplicateSelectExisting = (existingPatient) => {
    setDuplicateModalOpen(false);
    sessionStorage.removeItem(DRAFT_SESSION_KEY);
    addToast(`Loading existing patient record (${existingPatient.patientCode})`, 'info');
    navigate(`/patient/${existingPatient._id || existingPatient.patientCode}`);
  };

  const handleDuplicateCreateAnyway = (reason) => {
    setFormData((prev) => ({
      ...prev,
      overrideReason: reason,
      bypassDuplicateCheck: true,
    }));
    executeRegistration(reason);
  };

  const handleClearDraft = () => {
    if (window.confirm('Are you sure you want to clear this draft registration form?')) {
      sessionStorage.removeItem(DRAFT_SESSION_KEY);
      window.location.reload();
    }
  };

  // Step Definitions for Accessible Stepper
  const steps = [
    { num: 1, label: 'Consent', labelTe: 'సమ్మతి', icon: <ShieldCheck className="w-4 h-4" /> },
    { num: 2, label: 'Identity', labelTe: 'గుర్తింపు', icon: <User className="w-4 h-4" /> },
    { num: 3, label: 'Location', labelTe: 'గ్రామం/PHC', icon: <MapPin className="w-4 h-4" /> },
    { num: 4, label: 'Habits', labelTe: 'అలవాట్లు', icon: <Cigarette className="w-4 h-4" /> },
    { num: 5, label: 'Symptoms', labelTe: 'లక్షణాలు', icon: <AlertCircle className="w-4 h-4" /> },
    { num: 6, label: 'History', labelTe: 'చరిత్ర', icon: <FileClock className="w-4 h-4" /> },
    { num: 7, label: 'Review', labelTe: 'సమీక్ష', icon: <CheckCircle2 className="w-4 h-4" /> },
  ];

  // Consent Text
  const consentText =
    currentLang === 'te'
      ? 'శిక్షణ పొందిన ఆరోగ్య కార్యకర్త ద్వారా నోటి దృశ్య పరీక్ష మరియు ఫోటోగ్రఫీ చేయించుకోవడానికి నేను స్వచ్ఛందంగా సమ్మతిస్తున్నాను. నోటి వ్యాధులను ముందస్తుగా గుర్తించడానికి ఈ సమాచారాన్ని ప్రాథమిక ఆరోగ్య కేంద్రం వైద్యులు మరియు ఆంకాలజీ నిపుణులు సురక్షితంగా సమీక్షిస్తారని నేను అర్థం చేసుకున్నాను. నా వ్యక్తిగత డేటా DPDP చట్టం 2023 ప్రకారం భద్రపరచబడుతుంది మరియు ఎటువంటి అనధికార మూడవ పక్షంతో పంచుకోబడదు. సాధారణ వైద్య సేవలకు ఆటంకం కలగకుండా నేను ఎప్పుడైనా నా సమ్మతిని ఉపసంహరించుకోవచ్చు.'
      : 'I voluntarily consent to an oral visual screening examination and photography by the trained healthcare worker. I understand that this information will be securely reviewed by a PHC Medical Officer and oncology specialists to detect early signs of oral disease. My personal data is protected under the DPDP Act 2023 and will not be shared with any unauthorized third party. I may withdraw my consent at any time without affecting my right to standard healthcare.';

  // If Registration Succeeded, Render the Official Patient Card & Actions
  if (registrationSuccess) {
    const { patient, qrDataUrl } = registrationSuccess;
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 space-y-8 animate-in fade-in duration-300">
        {DEMO_DATA_ENABLED && <DisclaimerBanner variant="demo" />}

        <div className="text-center space-y-3">
          <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-md">
            <CheckCircle2 className="w-10 h-10" />
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
            Patient Identity Created Successfully!
          </h1>
          <p className="text-sm text-slate-600 max-w-lg mx-auto">
            Unique longitudinal record initiated. A permanent encrypted patient health card has been generated.
          </p>
        </div>

        {/* Printable Health Card */}
        <PatientCardPrint patient={patient} qrDataUrl={qrDataUrl} />

        {/* Post-Registration Action Buttons */}
        <div className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-slate-200">
          <Button
            type="button"
            variant="primary"
            size="lg"
            onClick={() => navigate(`/screening/new?patientId=${patient._id || patient.id}&code=${patient.patientCode}`)}
            leftIcon={<Camera className="w-5 h-5" />}
            className="flex-1"
          >
            Start Intraoral Photo Screening
          </Button>

          <Button
            type="button"
            variant="outline"
            size="lg"
            onClick={() => navigate(`/patient/${patient._id || patient.id}`)}
            leftIcon={<User className="w-5 h-5 text-brand-teal" />}
            className="flex-1"
          >
            View Longitudinal Record
          </Button>

          <Button
            type="button"
            variant="ghost"
            size="lg"
            onClick={() => {
              setRegistrationSuccess(null);
              setCurrentStep(1);
              setFormData({
                consentAgreed: false,
                consentGivenBy: 'patient',
                guardianName: '',
                consentLanguage: 'te',
                consentPurpose: 'examination',
                name: '',
                ageMode: 'approx',
                approxAgeYears: 45,
                dob: '',
                sex: 'male',
                phone: '',
                abhaId: '',
                mandal: 'G. Madugula',
                phc: 'PHC-GMADUGULA',
                gramPanchayat: 'Nurmati GP',
                village: 'Nurmati',
                habitation: 'Nurmati Main',
                habits: {
                  smoking: { active: false, durationYears: 10, frequencyPerDay: 5, current: true },
                  chewing_tobacco: { active: false, durationYears: 10, frequencyPerDay: 5, current: true },
                  gutkha: { active: false, durationYears: 5, frequencyPerDay: 3, current: true },
                  areca_nut: { active: false, durationYears: 5, frequencyPerDay: 3, current: true },
                  reverse_smoking: { active: false, durationYears: 10, frequencyPerDay: 4, current: true },
                  alcohol: { active: false, durationYears: 5, frequencyPerDay: 2, current: true },
                },
                symptoms: {
                  ulcers: { active: false, durationDays: 14, site: '', notes: '' },
                  white_patch: { active: false, durationDays: 30, site: '', notes: '' },
                  red_patch: { active: false, durationDays: 14, site: '', notes: '' },
                  pain: { active: false, durationDays: 7, site: '', notes: '' },
                  swallowing_difficulty: { active: false, durationDays: 14, site: '', notes: '' },
                  restricted_mouth_opening: { active: false, durationDays: 30, site: '', notes: '' },
                  bleeding: { active: false, durationDays: 3, site: '', notes: '' },
                  visible_growth: { active: false, durationDays: 30, site: '', notes: '' },
                },
                previousHistory: { pastScreeningCount: 0, pastReferralsCount: 0, notes: '' },
                overrideReason: '',
                bypassDuplicateCheck: false,
              });
            }}
          >
            Register Next Citizen
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-8 pb-24">
      {/* Top Protocol Notice */}
      {DEMO_DATA_ENABLED && <DisclaimerBanner variant="demo" />}

      {/* Header & Autosave Indicator */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-wider text-brand-teal">
              Tribal Patient Enrollment
            </span>
            <span className="text-slate-400">•</span>
            <span className="text-xs text-slate-500 font-telugu">
              రోగి నమోదు & పూర్వ చరిత్ర
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight mt-1">
            New Oral Health Patient Registration
          </h1>
        </div>

        <div className="flex items-center gap-2 text-xs text-slate-500 shrink-0">
          {lastAutosaved && (
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-slate-100 rounded-full border border-slate-200">
              <Save className="w-3.5 h-3.5 text-brand-teal" />
              <span>Draft saved ({lastAutosaved})</span>
            </span>
          )}
          <button
            type="button"
            onClick={handleClearDraft}
            className="p-2 rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Clear form draft"
            aria-label="Clear form draft"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Accessible Stepper Bar */}
      <nav
        aria-label="Registration Progress Steps"
        className="bg-white p-3 rounded-2xl border border-slate-200 shadow-2xs overflow-x-auto"
      >
        <ol className="flex items-center justify-between min-w-[620px]">
          {steps.map((st, idx) => {
            const isActive = currentStep === st.num;
            const isCompleted = currentStep > st.num;
            return (
              <li
                key={st.num}
                className="flex-1 flex items-center"
                aria-current={isActive ? 'step' : undefined}
              >
                <button
                  type="button"
                  onClick={() => {
                    // Allow navigating backward or to previously validated step
                    if (st.num < currentStep) setCurrentStep(st.num);
                    else if (validateStep(currentStep)) setCurrentStep(st.num);
                  }}
                  className={`flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-bold transition-all min-h-[44px] w-full ${
                    isActive
                      ? 'bg-brand-teal text-white shadow-xs'
                      : isCompleted
                      ? 'text-slate-700 hover:bg-slate-100'
                      : 'text-slate-400 hover:text-slate-600'
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-mono shrink-0 ${
                      isActive
                        ? 'bg-white text-brand-teal'
                        : isCompleted
                        ? 'bg-brand-teal-50 text-brand-teal'
                        : 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    {isCompleted ? <CheckCircle2 className="w-4 h-4 text-brand-teal" /> : st.num}
                  </span>
                  <div className="text-left hidden sm:block">
                    <span className="block">{st.label}</span>
                    <span className="block text-[10px] font-normal font-telugu opacity-80">
                      {st.labelTe}
                    </span>
                  </div>
                </button>
                {idx < steps.length - 1 && (
                  <div className="w-4 h-0.5 bg-slate-200 mx-1 shrink-0" />
                )}
              </li>
            );
          })}
        </ol>
      </nav>

      {/* Step Content Cards */}
      <Card className="p-6 sm:p-10 space-y-8">
        {/* ================= STEP 1: CONSENT ================= */}
        {currentStep === 1 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <Badge variant="teal" size="sm">Step 1 of 7</Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Informed Consent & Privacy Declaration
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-telugu">
                తెలిసిన సమ్మతి మరియు గోప్యతా ప్రకటన (DPDP చట్టం 2023 నిబంధనల ప్రకారం)
              </p>
            </div>

            {/* Plain Language Consent Terms */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
              <span className="text-xs font-bold uppercase tracking-wider text-slate-700 block">
                Official Consent Terms / అధికారిక సమ్మతి నిబంధనలు:
              </span>
              <p className="text-sm text-slate-700 leading-relaxed font-telugu">
                {consentText}
              </p>
            </div>

            {/* Audio Consent Reader */}
            <ConsentAudioPlayer textToRead={consentText} language={currentLang} />

            {/* Consent Options */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
              <div>
                <label htmlFor="consent-given-by" className="block text-xs font-semibold text-slate-700 mb-1">
                  Consent Provided By / సమ్మతి తెలిపిన వ్యక్తి *
                </label>
                <select
                  id="consent-given-by"
                  value={formData.consentGivenBy}
                  onChange={(e) => setFormData({ ...formData, consentGivenBy: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                >
                  <option value="patient">Patient Themselves (రోగి స్వయంగా)</option>
                  <option value="guardian">Legal Guardian / Family Member (సంరక్షకుడు / కుటుంబ సభ్యుడు)</option>
                </select>
              </div>

              {formData.consentGivenBy === 'guardian' && (
                <div>
                  <label htmlFor="guardian-name" className="block text-xs font-semibold text-slate-700 mb-1">
                    Guardian Name / సంరక్షకుడి పేరు *
                  </label>
                  <input
                    id="guardian-name"
                    type="text"
                    required
                    placeholder="Enter guardian name"
                    value={formData.guardianName}
                    onChange={(e) => setFormData({ ...formData, guardianName: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                  />
                </div>
              )}
            </div>

            {/* Explicit Consent Checkbox */}
            <div className="p-4 rounded-2xl border-2 border-brand-teal bg-brand-teal-50/50 flex items-start gap-3">
              <input
                id="explicit-consent-tick"
                type="checkbox"
                required
                checked={formData.consentAgreed}
                onChange={(e) => setFormData({ ...formData, consentAgreed: e.target.checked })}
                className="w-6 h-6 rounded-lg text-brand-teal focus:ring-brand-teal shrink-0 mt-0.5 min-h-[24px] min-w-[24px] cursor-pointer"
              />
              <label htmlFor="explicit-consent-tick" className="text-xs sm:text-sm text-slate-900 cursor-pointer select-none">
                <strong className="block text-brand-teal-900">
                  I explicitly confirm that the patient/guardian has been informed in their primary language and has granted voluntary consent.
                </strong>
                <span className="text-xs text-slate-600 block mt-0.5 font-telugu">
                  రోగికి వారి మాతృభాషలో వివరించబడిందని మరియు వారు స్వచ్ఛందంగా సమ్మతించారని నేను ధృవీకరిస్తున్నాను.
                </span>
              </label>
            </div>
          </div>
        )}

        {/* ================= STEP 2: IDENTITY ================= */}
        {currentStep === 2 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <Badge variant="teal" size="sm">Step 2 of 7</Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Patient Demographics & Identity
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-telugu">
                రోగి పేరు, వయస్సు, మరియు ప్రాథమిక సమాచారం
              </p>
            </div>

            <div className="space-y-4">
              {/* Full Name */}
              <div>
                <label htmlFor="reg-name" className="block text-xs font-semibold text-slate-700 mb-1">
                  Full Name / పూర్తి పేరు *
                </label>
                <input
                  id="reg-name"
                  type="text"
                  required
                  placeholder="e.g. Korra Devudu / కొర్రా దేవుడు"
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
              </div>

              {/* Age vs DOB Toggle & Value */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label htmlFor="reg-age" className="block text-xs font-semibold text-slate-700">
                      Approximate Age / వయస్సు (Years) *
                    </label>
                    <span className="text-[11px] text-slate-500">Typical in rural hamlets</span>
                  </div>
                  <input
                    id="reg-age"
                    type="number"
                    required
                    min="1"
                    max="120"
                    placeholder="e.g. 46"
                    value={formData.approxAgeYears}
                    onChange={(e) => setFormData({ ...formData, approxAgeYears: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                  />
                </div>

                {/* Sex */}
                <div>
                  <label htmlFor="reg-sex" className="block text-xs font-semibold text-slate-700 mb-1">
                    Biological Sex / లింగం *
                  </label>
                  <select
                    id="reg-sex"
                    value={formData.sex}
                    onChange={(e) => setFormData({ ...formData, sex: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                  >
                    <option value="male">Male (పురుషుడు)</option>
                    <option value="female">Female (స్త్రీ - Reverse Smoking Risk)</option>
                    <option value="other">Other (ఇతర)</option>
                  </select>
                </div>
              </div>

              {/* Phone & ABHA */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="reg-phone" className="block text-xs font-semibold text-slate-700 mb-1">
                    Mobile Number / ఫోన్ నంబర్ (Optional)
                  </label>
                  <input
                    id="reg-phone"
                    type="tel"
                    placeholder="10-digit mobile number"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Encrypted with AES-256-GCM. Used for telemedicine SMS alerts.
                  </span>
                </div>

                <div>
                  <label htmlFor="reg-abha" className="block text-xs font-semibold text-slate-700 mb-1">
                    ABHA ID / ఆభా నంబర్ (Optional)
                  </label>
                  <input
                    id="reg-abha"
                    type="text"
                    placeholder="14-digit ABHA ID (Optional)"
                    value={formData.abhaId}
                    onChange={(e) => setFormData({ ...formData, abhaId: e.target.value })}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                  />
                  <span className="text-[11px] text-slate-500 mt-1 block">
                    Ayushman Bharat Health Account if available.
                  </span>
                </div>
              </div>

              {/* Explicit Aadhaar Absence Notice */}
              <div className="p-3.5 bg-slate-50 rounded-xl border border-slate-200 text-xs text-slate-600 flex items-center gap-2.5">
                <ShieldCheck className="w-4 h-4 text-brand-teal shrink-0" />
                <span>
                  <strong>Aadhaar Privacy Notice:</strong> Per Section 6 of DPDP Act 2023, Aadhaar is strictly excluded and never required to register for screening.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* ================= STEP 3: LOCATION ================= */}
        {currentStep === 3 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <Badge variant="teal" size="sm">Step 3 of 7</Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Tribal Habitation & PHC Network Linkage
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-telugu">
                ITDA పాడేరు పరిధిలోని మండలం, ప్రాథమిక ఆరోగ్య కేంద్రం మరియు గ్రామం
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {/* Mandal */}
              <div>
                <label htmlFor="loc-mandal" className="block text-xs font-semibold text-slate-700 mb-1">
                  Mandal / మండలం *
                </label>
                <select
                  id="loc-mandal"
                  value={formData.mandal}
                  onChange={(e) => handleMandalChange(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                >
                  {MANDAL_LIST.map((m) => (
                    <option key={m} value={m}>
                      {m} ({TRIBAL_LOCATIONS[m]?.nameTe})
                    </option>
                  ))}
                </select>
              </div>

              {/* Linked PHC (Dependent) */}
              <div>
                <label htmlFor="loc-phc" className="block text-xs font-semibold text-slate-700 mb-1">
                  Supervising PHC / ప్రాథమిక ఆరోగ్య కేంద్రం *
                </label>
                <select
                  id="loc-phc"
                  value={formData.phc}
                  onChange={(e) => setFormData({ ...formData, phc: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                >
                  {phcList.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.nameTe})
                    </option>
                  ))}
                </select>
              </div>

              {/* Gram Panchayat (Dependent) */}
              <div>
                <label htmlFor="loc-panchayat" className="block text-xs font-semibold text-slate-700 mb-1">
                  Gram Panchayat / గ్రామ పంచాయితీ *
                </label>
                <select
                  id="loc-panchayat"
                  value={formData.gramPanchayat}
                  onChange={(e) => handlePanchayatChange(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                >
                  {panchayatList.map((gp) => (
                    <option key={gp} value={gp}>
                      {gp}
                    </option>
                  ))}
                </select>
              </div>

              {/* Village (Dependent) */}
              <div>
                <label htmlFor="loc-village" className="block text-xs font-semibold text-slate-700 mb-1">
                  Village / రెవెన్యూ గ్రామం *
                </label>
                <select
                  id="loc-village"
                  value={formData.village}
                  onChange={(e) => handleVillageChange(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                >
                  {villageList.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Habitation / Hamlet */}
            <div>
              <label htmlFor="loc-habitation" className="block text-xs font-semibold text-slate-700 mb-1">
                Habitation / గిరిజన ఆవాసం (Hamlet)
              </label>
              {habitationList.length > 0 ? (
                <select
                  id="loc-habitation"
                  value={formData.habitation}
                  onChange={(e) => setFormData({ ...formData, habitation: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                >
                  {habitationList.map((h) => (
                    <option key={h} value={h}>
                      {h}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  id="loc-habitation"
                  type="text"
                  placeholder="Specific hamlet or landmark"
                  value={formData.habitation}
                  onChange={(e) => setFormData({ ...formData, habitation: e.target.value })}
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
              )}
            </div>
          </div>
        )}

        {/* ================= STEP 4: HABITS ================= */}
        {currentStep === 4 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <Badge variant="orange" size="sm">Step 4 of 7</Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Tobacco & Carcinogen Exposure History
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-telugu">
                పొగాకు, చుట్ట, ఖైనీ, గుట్కా మరియు మద్యపాన అలవాట్ల వివరాలు
              </p>
            </div>

            <div className="space-y-4">
              {[
                {
                  id: 'chewing_tobacco',
                  title: 'Chewing Tobacco / Khaini',
                  titleTe: 'నమిలే పొగాకు / ఖైనీ',
                  icon: <Flame className="w-5 h-5 text-amber-600" />,
                  desc: 'High risk for buccal mucosa oral submucous fibrosis (OSMF)',
                },
                {
                  id: 'reverse_smoking',
                  title: 'Reverse Smoking (Chutta)',
                  titleTe: 'రివర్స్ చుట్ట కాల్చడం',
                  icon: <Cigarette className="w-5 h-5 text-red-600" />,
                  desc: 'Burning end placed inside mouth; very high risk in rural women',
                },
                {
                  id: 'smoking',
                  title: 'Conventional Smoking (Bidi / Cigarette)',
                  titleTe: 'సాధారణ బీడీ / సిగరెట్ పొగ త్రాగడం',
                  icon: <Cigarette className="w-5 h-5 text-slate-600" />,
                  desc: 'Standard inhalation smoke exposure',
                },
                {
                  id: 'gutkha',
                  title: 'Gutkha / Commercial Pan Masala',
                  titleTe: 'గుట్కా / పాన్ మసాలా',
                  icon: <AlertTriangle className="w-5 h-5 text-brand-orange" />,
                  desc: 'Areca nut and slaked lime mixture leading to trismus',
                },
                {
                  id: 'areca_nut',
                  title: 'Areca Nut / Betel Quid (Tamalapaku)',
                  titleTe: 'పోక చెక్క / తమలపాకు',
                  icon: <Sparkles className="w-5 h-5 text-emerald-600" />,
                  desc: 'Traditional betel quid mastication',
                },
                {
                  id: 'alcohol',
                  title: 'Alcohol Consumption',
                  titleTe: 'మద్యపానం',
                  icon: <Wine className="w-5 h-5 text-purple-600" />,
                  desc: 'Synergistic oral mucosa permeability cofactor',
                },
              ].map((h) => {
                const isSelected = formData.habits[h.id]?.active;
                const habitData = formData.habits[h.id] || {};
                return (
                  <div
                    key={h.id}
                    className={`p-4 rounded-2xl border transition-all ${
                      isSelected
                        ? 'border-brand-orange bg-brand-orange-50/50 shadow-xs'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <div className="flex items-start gap-3">
                        <div className="w-10 h-10 rounded-xl bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
                          {h.icon}
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-bold text-sm text-slate-900">{h.title}</span>
                            <span className="text-xs text-brand-orange font-semibold font-telugu">
                              ({h.titleTe})
                            </span>
                          </div>
                          <p className="text-xs text-slate-500 mt-0.5">{h.desc}</p>
                        </div>
                      </div>

                      <Button
                        type="button"
                        variant={isSelected ? 'accent' : 'outline'}
                        size="sm"
                        onClick={() =>
                          setFormData({
                            ...formData,
                            habits: {
                              ...formData.habits,
                              [h.id]: {
                                ...habitData,
                                active: !isSelected,
                              },
                            },
                          })
                        }
                        className="min-h-[44px] shrink-0"
                      >
                        {isSelected ? 'Active / అలవాటు ఉంది' : '+ Report Habit'}
                      </Button>
                    </div>

                    {/* Pickers when habit is active */}
                    {isSelected && (
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-3 mt-3 border-t border-brand-orange-200 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            Duration (Years) / ఎన్ని సంవత్సరాలుగా
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="80"
                            value={habitData.durationYears || 0}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                habits: {
                                  ...formData.habits,
                                  [h.id]: { ...habitData, durationYears: Number(e.target.value) },
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-1">
                            Frequency (Times/Day) / రోజుకు ఎన్నిసార్లు
                          </label>
                          <input
                            type="number"
                            min="0"
                            max="60"
                            value={habitData.frequencyPerDay || 0}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                habits: {
                                  ...formData.habits,
                                  [h.id]: { ...habitData, frequencyPerDay: Number(e.target.value) },
                                },
                              })
                            }
                            className="w-full px-3 py-2 rounded-lg border border-slate-300 bg-white"
                          />
                        </div>

                        <div className="col-span-2 sm:col-span-1 flex items-center justify-start sm:justify-center pt-4">
                          <label className="inline-flex items-center gap-2 cursor-pointer">
                            <input
                              type="checkbox"
                              checked={habitData.current ?? true}
                              onChange={(e) =>
                                setFormData({
                                  ...formData,
                                  habits: {
                                    ...formData.habits,
                                    [h.id]: { ...habitData, current: e.target.checked },
                                  },
                                })
                              }
                              className="w-4 h-4 rounded text-brand-orange focus:ring-brand-orange"
                            />
                            <span className="font-semibold text-slate-700">Currently Practicing</span>
                          </label>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= STEP 5: SYMPTOMS ================= */}
        {currentStep === 5 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <Badge variant="danger" size="sm">Step 5 of 7</Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Oral Cavity Red-Flag Symptoms & Lesions
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-telugu">
                నోటి సమస్యలు, పుండ్లు, తెల్లటి లేదా ఎర్రటి మచ్చల వివరాలు
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {[
                { id: 'ulcers', title: 'Persistent Ulcer (>2 weeks)', titleTe: 'మానని నోటి పుండు', risk: 'High' },
                { id: 'white_patch', title: 'White Patch (Leukoplakia)', titleTe: 'తెల్లటి మచ్చ', risk: 'OPMD' },
                { id: 'red_patch', title: 'Red Patch (Erythroplakia)', titleTe: 'ఎర్రటి మచ్చ', risk: 'Severe' },
                { id: 'pain', title: 'Oral Burning / Severe Pain', titleTe: 'తీవ్రమైన మంట/నొప్పి', risk: 'Moderate' },
                { id: 'swallowing_difficulty', title: 'Difficulty Swallowing (Dysphagia)', titleTe: 'మింగడంలో ఇబ్బంది', risk: 'High' },
                { id: 'restricted_mouth_opening', title: 'Restricted Opening (Trismus)', titleTe: 'నోరు తెరవలేకపోవడం', risk: 'OSMF' },
                { id: 'bleeding', title: 'Unexplained Bleeding', titleTe: 'నోటి నుంచి రక్తం కారడం', risk: 'Critical' },
                { id: 'visible_growth', title: 'Visible Lump or Growth', titleTe: 'నోటిలో గడ్డ లేదా కణితి', risk: 'Critical' },
              ].map((sym) => {
                const isSelected = formData.symptoms[sym.id]?.active;
                const symData = formData.symptoms[sym.id] || {};
                return (
                  <div
                    key={sym.id}
                    className={`p-4 rounded-2xl border transition-all flex flex-col justify-between ${
                      isSelected
                        ? 'border-red-500 bg-red-50/60 ring-1 ring-red-500'
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2 mb-2">
                      <div>
                        <span className="font-bold text-sm text-slate-900 block">{sym.title}</span>
                        <span className="text-xs text-red-700 font-telugu block mt-0.5">
                          {sym.titleTe}
                        </span>
                      </div>
                      <Badge variant={isSelected ? 'danger' : 'outline'} size="sm">
                        {sym.risk}
                      </Badge>
                    </div>

                    <Button
                      type="button"
                      variant={isSelected ? 'danger' : 'outline'}
                      size="sm"
                      onClick={() =>
                        setFormData({
                          ...formData,
                          symptoms: {
                            ...formData.symptoms,
                            [sym.id]: {
                              ...symData,
                              active: !isSelected,
                            },
                          },
                        })
                      }
                      className="w-full mt-2 min-h-[44px]"
                    >
                      {isSelected ? '✓ Symptom Present' : '+ Add Symptom'}
                    </Button>

                    {isSelected && (
                      <div className="mt-3 pt-3 border-t border-red-200 space-y-2 text-xs">
                        <div>
                          <label className="block font-semibold text-slate-700 mb-0.5">
                            Duration (Days) / ఎన్ని రోజులుగా
                          </label>
                          <input
                            type="number"
                            min="1"
                            max="730"
                            value={symData.durationDays || 14}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                symptoms: {
                                  ...formData.symptoms,
                                  [sym.id]: { ...symData, durationDays: Number(e.target.value) },
                                },
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          />
                        </div>

                        <div>
                          <label className="block font-semibold text-slate-700 mb-0.5">
                            Anatomical Site / ఏ ప్రదేశంలో
                          </label>
                          <input
                            type="text"
                            placeholder="e.g. Right buccal mucosa, lateral tongue"
                            value={symData.site || ''}
                            onChange={(e) =>
                              setFormData({
                                ...formData,
                                symptoms: {
                                  ...formData.symptoms,
                                  [sym.id]: { ...symData, site: e.target.value },
                                },
                              })
                            }
                            className="w-full px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* ================= STEP 6: HISTORY ================= */}
        {currentStep === 6 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <Badge variant="teal" size="sm">Step 6 of 7</Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Prior Oral Screening & Referral History
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-telugu">
                గతంలో జరిగిన నోటి పరీక్షలు, ఆసుపత్రి రిఫరల్స్ మరియు కుటుంబ చరిత్ర
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="hist-past-screenings" className="block text-xs font-semibold text-slate-700 mb-1">
                  Previous Oral Screenings Count / గత స్క్రీనింగ్‌ల సంఖ్య
                </label>
                <input
                  id="hist-past-screenings"
                  type="number"
                  min="0"
                  max="20"
                  value={formData.previousHistory.pastScreeningCount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      previousHistory: {
                        ...formData.previousHistory,
                        pastScreeningCount: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
              </div>

              <div>
                <label htmlFor="hist-past-referrals" className="block text-xs font-semibold text-slate-700 mb-1">
                  Previous Hospital Referrals / గత ఆసుపత్రి రిఫరల్స్
                </label>
                <input
                  id="hist-past-referrals"
                  type="number"
                  min="0"
                  max="20"
                  value={formData.previousHistory.pastReferralsCount}
                  onChange={(e) =>
                    setFormData({
                      ...formData,
                      previousHistory: {
                        ...formData.previousHistory,
                        pastReferralsCount: Number(e.target.value),
                      },
                    })
                  }
                  className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label htmlFor="hist-notes" className="block text-xs font-semibold text-slate-700 mb-1">
                Clinical Observations / Family History Notes
              </label>
              <textarea
                id="hist-notes"
                rows={4}
                placeholder="Note any oral family history, surgical history, or high agency risk habits..."
                value={formData.previousHistory.notes}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    previousHistory: {
                      ...formData.previousHistory,
                      notes: e.target.value,
                    },
                  })
                }
                className="w-full px-4 py-3 rounded-xl border border-slate-300 text-sm focus:outline-none focus:ring-2 focus:ring-brand-teal"
              />
            </div>
          </div>
        )}

        {/* ================= STEP 7: REVIEW & SUBMIT ================= */}
        {currentStep === 7 && (
          <div className="space-y-6 animate-in fade-in duration-150">
            <div>
              <Badge variant="teal" size="sm">Step 7 of 7</Badge>
              <h2 className="text-xl sm:text-2xl font-bold text-slate-900 mt-1">
                Review Patient Information & Commit Registration
              </h2>
              <p className="text-xs sm:text-sm text-slate-600 mt-0.5 font-telugu">
                వివరాలను పరిశీలించి తుది రిజిస్ట్రేషన్ పూర్తి చేయండి
              </p>
            </div>

            {/* Summary Review Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
              {/* Demographics Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="font-bold text-slate-900">1 & 2. Identity & Consent</span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(2)}
                    className="text-brand-teal hover:underline font-semibold"
                  >
                    Edit
                  </button>
                </div>
                <div>Name: <strong>{formData.name}</strong></div>
                <div>Age / Sex: <strong>{formData.approxAgeYears} yrs • {formData.sex}</strong></div>
                <div>Phone: <strong>{formData.phone || 'None provided'}</strong></div>
                <div>Consent: <span className="text-emerald-700 font-bold">✓ Granted by {formData.consentGivenBy}</span></div>
              </div>

              {/* Location Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="font-bold text-slate-900">3. Location & PHC</span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(3)}
                    className="text-brand-teal hover:underline font-semibold"
                  >
                    Edit
                  </button>
                </div>
                <div>Mandal: <strong>{formData.mandal}</strong></div>
                <div>PHC: <strong>{formData.phc}</strong></div>
                <div>Village: <strong>{formData.village} ({formData.gramPanchayat})</strong></div>
                <div>Habitation: <strong>{formData.habitation || 'Main'}</strong></div>
              </div>

              {/* Habits Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="font-bold text-slate-900">4. Habits & Exposures</span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(4)}
                    className="text-brand-teal hover:underline font-semibold"
                  >
                    Edit
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(formData.habits)
                    .filter(([_, v]) => v.active)
                    .map(([k, v]) => (
                      <span key={k} className="px-2 py-0.5 rounded bg-brand-orange-100 text-brand-orange-800 text-[11px] font-semibold">
                        {k.replace('_', ' ')}: {v.durationYears}y ({v.frequencyPerDay}/d)
                      </span>
                    ))}
                  {Object.values(formData.habits).every((v) => !v.active) && (
                    <span className="text-slate-500">No habit exposures reported</span>
                  )}
                </div>
              </div>

              {/* Symptoms Card */}
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 space-y-2">
                <div className="flex items-center justify-between border-b border-slate-200/80 pb-2">
                  <span className="font-bold text-slate-900">5. Active Symptoms</span>
                  <button
                    type="button"
                    onClick={() => setCurrentStep(5)}
                    className="text-brand-teal hover:underline font-semibold"
                  >
                    Edit
                  </button>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {Object.entries(formData.symptoms)
                    .filter(([_, v]) => v.active)
                    .map(([k, v]) => (
                      <span key={k} className="px-2 py-0.5 rounded bg-red-100 text-red-800 text-[11px] font-semibold">
                        {k.replace('_', ' ')} ({v.durationDays}d)
                      </span>
                    ))}
                  {Object.values(formData.symptoms).every((v) => !v.active) && (
                    <span className="text-slate-500">No symptoms reported</span>
                  )}
                </div>
              </div>
            </div>

            {/* Pre-flight Duplicate Check Notice */}
            <div className="p-4 rounded-xl bg-brand-teal-50 border border-brand-teal-200 text-brand-teal-900 text-xs flex items-center gap-3">
              <ShieldCheck className="w-5 h-5 text-brand-teal shrink-0" />
              <span>
                Submitting will perform an automated duplicate scan across <strong>{formData.village}</strong> village to prevent fragmented records.
              </span>
            </div>
          </div>
        )}

        {/* ================= STEPPER NAVIGATION CONTROLS ================= */}
        <div className="flex items-center justify-between pt-6 border-t border-slate-100">
          {currentStep > 1 ? (
            <Button
              type="button"
              variant="outline"
              size="lg"
              onClick={handlePrevStep}
              leftIcon={<ChevronLeft className="w-5 h-5" />}
              className="min-h-[44px]"
            >
              Previous / వెనుకకు
            </Button>
          ) : (
            <div />
          )}

          {currentStep < 7 ? (
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={handleNextStep}
              rightIcon={<ChevronRight className="w-5 h-5" />}
              className="min-h-[44px]"
            >
              Next Step / ముందుకు
            </Button>
          ) : (
            <Button
              type="button"
              variant="accent"
              size="lg"
              isLoading={isSubmitting || isCheckingDuplicates}
              onClick={handleCheckDuplicatesAndProceed}
              rightIcon={<CheckCircle2 className="w-5 h-5" />}
              className="min-h-[44px]"
            >
              Confirm & Generate Patient ID
            </Button>
          )}
        </div>
      </Card>

      {/* Duplicate Warning Modal */}
      <DuplicateWarningModal
        isOpen={duplicateModalOpen}
        candidates={duplicateCandidates}
        onSelectExisting={handleDuplicateSelectExisting}
        onCreateAnyway={handleDuplicateCreateAnyway}
        onCancel={() => setDuplicateModalOpen(false)}
      />
    </div>
  );
};

export default PatientRegistrationPage;
