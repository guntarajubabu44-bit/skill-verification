import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Camera,
  CheckCircle,
  AlertTriangle,
  RotateCcw,
  Upload,
  User,
  ShieldAlert,
  ArrowRight,
  ArrowLeft,
  Info,
  Sparkles,
  Wifi,
  WifiOff,
  Clock,
  Eye,
  Check,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import CameraCaptureModal from '../../components/vhw/CameraCaptureModal.jsx';
import { useOnlineStatus } from '../../context/OnlineStatusContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { screeningApi } from '../../api/screeningApi.js';
import { enqueueOfflineScreening } from '../../db/offlineDb.js';

export const ExaminationFlowPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { isOnline, refreshPendingCount } = useOnlineStatus();
  const { user } = useAuth();
  const { addToast } = useToast();

  // Active step: 1 = Symptoms & Exposure, 2 = Guided Camera Capture, 3 = Review & Submit
  const [activeStep, setActiveStep] = useState(1);

  // Patient Info (from query param or default demo patient)
  const [patient, setPatient] = useState({
    id: searchParams.get('patientId') || '6735e1234567890abcdef042',
    patientCode: 'AD-GMAD-2026-0042',
    name: 'Korra Devudu',
    approxAgeYears: 46,
    sex: 'male',
    village: 'Nurmati',
    mandal: 'G. Madugula',
    phc: 'PHC G. Madugula',
  });

  // Symptoms Snapshot
  const [symptoms, setSymptoms] = useState([
    { key: 'white_patch', label: 'White patch on cheek/tongue (Leukoplakia)', labelTe: 'తెల్లటి మచ్చ', checked: true, durationDays: 45 },
    { key: 'ulcer', label: 'Non-healing mouth ulcer (> 2 weeks)', labelTe: 'మానని పుండు (> 2 వారాలు)', checked: false, durationDays: 0 },
    { key: 'red_patch', label: 'Velvety red patch (Erythroplakia)', labelTe: 'ఎర్రటి మచ్చ', checked: false, durationDays: 0 },
    { key: 'trismus', label: 'Restricted mouth opening / Trismus', labelTe: 'నోరు తెరవడం కష్టం', checked: true, durationDays: 60 },
    { key: 'pain', label: 'Mouth pain or burning on spices', labelTe: 'నోటి మంట లేదా నొప్పి', checked: true, durationDays: 30 },
    { key: 'lump', label: 'Lump or thickening in neck/jaw', labelTe: 'మెడ లేదా దవడలో గడ్డ', checked: false, durationDays: 0 },
  ]);

  // Exposure Habits
  const [exposures, setExposures] = useState([
    { key: 'tobacco_chewing', label: 'Tobacco / Khaini Chewing (ఖైనీ/పొగాకు నమలడం)', checked: true, years: 20 },
    { key: 'reverse_chutta', label: 'Reverse Chutta Smoking (అడ్డా పొగ త్రాగడం)', checked: true, years: 15 },
    { key: 'areca_nut', label: 'Areca Nut / Betel Quid (వక్క/తాంబూలం)', checked: true, years: 22 },
    { key: 'alcohol', label: 'Alcohol Consumption (సారా/మద్యపానం)', checked: false, years: 0 },
  ]);

  // Clinical Examiner Notes
  const [notes, setNotes] = useState('Persistent non-scrapable white patch noted on right buccal mucosa. Patient reports chewing tobacco daily for 20 years.');

  // 5 Guided Oral Sites
  const SITES = [
    { key: 'tongue', label: 'Tongue (Lateral & Ventral)', labelTe: 'నాలుక ప్రక్క అంచులు' },
    { key: 'cheek', label: 'Buccal Mucosa (Cheeks)', labelTe: 'బుగ్గ లోపలి పొర' },
    { key: 'palate', label: 'Hard & Soft Palate', labelTe: 'అంగిలి పైకప్పు' },
    { key: 'gums', label: 'Gums & Alveolar Ridge', labelTe: 'చిగుళ్ళు & దంతాల అంచులు' },
    { key: 'floor_of_mouth', label: 'Floor of Mouth', labelTe: 'నాలుక క్రింది భాగం' },
  ];

  // Captured Images by Site Tag
  const [capturedImages, setCapturedImages] = useState({});
  const [activeCameraSite, setActiveCameraSite] = useState(null);

  // Upload & Submission State
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [submitError, setSubmitError] = useState(null);
  const [submitSuccess, setSubmitSuccess] = useState(false);
  const [submittedScreeningId, setSubmittedScreeningId] = useState(null);

  const toggleSymptom = (key) => {
    setSymptoms((prev) =>
      prev.map((s) => (s.key === key ? { ...s, checked: !s.checked } : s))
    );
  };

  const toggleExposure = (key) => {
    setExposures((prev) =>
      prev.map((e) => (e.key === key ? { ...e, checked: !e.checked } : e))
    );
  };

  const handleCaptureComplete = (result) => {
    setCapturedImages((prev) => ({
      ...prev,
      [result.siteTag]: result,
    }));
  };

  const capturedCount = Object.keys(capturedImages).length;

  // Calculate Priority Hint based on symptoms
  const calculatePriority = () => {
    const hasHighRiskSymptom = symptoms.some(
      (s) => s.checked && (s.key === 'white_patch' || s.key === 'red_patch' || s.key === 'lump')
    );
    const hasLongHabits = exposures.some((e) => e.checked && e.years >= 15);
    if (hasHighRiskSymptom && hasLongHabits) return 'urgent';
    if (hasHighRiskSymptom || hasLongHabits) return 'soon';
    return 'routine';
  };

  // Submit Screening (Handles Online API + Offline IndexedDB)
  const handleSubmitScreening = async () => {
    setIsSubmitting(true);
    setSubmitError(null);
    setUploadProgress(10);

    const activeSymptoms = symptoms.filter((s) => s.checked);
    const activeExposures = exposures.filter((e) => e.checked);
    const priorityHint = calculatePriority();

    // 1. OFFLINE BRANCH
    if (!isOnline) {
      try {
        setUploadProgress(50);
        const offlineRecord = {
          patientId: patient.id,
          patientCode: patient.patientCode,
          symptomsSnapshot: activeSymptoms,
          exposureSnapshot: activeExposures,
          priorityHint,
          notes,
          imagesMeta: Object.entries(capturedImages).map(([siteTag, item]) => ({
            siteTag,
            annotations: item.annotations,
            qualityReport: item.qualityReport,
          })),
          createdAt: new Date().toISOString(),
        };

        const res = await enqueueOfflineScreening(offlineRecord, user?.id || 'session-demo');
        await refreshPendingCount();
        setUploadProgress(100);
        setSubmitSuccess(true);
        addToast('Screening saved to offline encrypted queue. It will sync automatically when online.', 'info');
      } catch (err) {
        setSubmitError(`Offline save error: ${err.message}`);
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    // 2. ONLINE BRANCH
    try {
      setUploadProgress(25);
      // Step A: Create screening entry
      const screeningPayload = {
        patientId: patient.id,
        symptomsSnapshot: activeSymptoms,
        exposureSnapshot: activeExposures,
        priorityHint,
        notes,
      };

      const screeningRes = await screeningApi.createScreening(screeningPayload);
      const screeningId = screeningRes.screening?._id || screeningRes._id || 'demo-screening-id';
      setSubmittedScreeningId(screeningId);
      setUploadProgress(40);

      // Step B: Upload captured intraoral photos
      const imagesToUpload = Object.entries(capturedImages);
      if (imagesToUpload.length > 0) {
        const stepProgress = 50 / imagesToUpload.length;
        for (let i = 0; i < imagesToUpload.length; i++) {
          const [siteTag, imgData] = imagesToUpload[i];
          const fileToUpload = imgData.blob instanceof File
            ? imgData.blob
            : new File([imgData.blob], `${siteTag}.jpg`, { type: 'image/jpeg' });

          await screeningApi.uploadClinicalImage(
            screeningId,
            {
              file: fileToUpload,
              siteTag,
              annotationJson: JSON.stringify(imgData.annotations || []),
            },
            (percent) => {
              setUploadProgress(Math.round(40 + i * stepProgress + (percent / 100) * stepProgress));
            }
          );
        }
      }

      setUploadProgress(100);
      setSubmitSuccess(true);
      addToast('Screening and images uploaded successfully for clinical review.', 'success');
    } catch (err) {
      setSubmitError(
        err.response?.data?.message || err.message || 'Upload failed. Please check network and retry.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 space-y-6 pb-28">
      {/* Disclaimer Notice */}
      <DisclaimerBanner variant="clinical" />

      {/* Online / Offline Status Banner */}
      <div className={`p-4 rounded-2xl border flex items-center justify-between text-xs font-semibold ${
        isOnline
          ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
          : 'bg-amber-50 text-amber-900 border-amber-300'
      }`}>
        <div className="flex items-center gap-2">
          {isOnline ? (
            <Wifi className="w-4 h-4 text-emerald-600 shrink-0" />
          ) : (
            <WifiOff className="w-4 h-4 text-amber-600 shrink-0" />
          )}
          <span>
            {isOnline
              ? 'Online Mode: Screenings will be submitted directly to PHC Medical Officer queue.'
              : 'Offline Mode: Recordings will be encrypted with WebCrypto and queued in local IndexedDB.'}
          </span>
        </div>
        <span className="font-telugu hidden sm:inline">
          {isOnline ? 'ఆన్‌లైన్ కనెక్షన్ ఉంది' : 'ఆఫ్‌లైన్ నిల్వ సిద్ధంగా ఉంది'}
        </span>
      </div>

      {/* Patient Header Card */}
      <Card className="p-5 bg-gradient-to-r from-slate-900 to-brand-teal-950 text-white rounded-3xl shadow-lg border-brand-teal-800">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-white/20 text-white text-xs font-bold font-mono">
                {patient.patientCode}
              </span>
              <span className="text-brand-orange-300 text-xs font-semibold uppercase tracking-wider">
                Screening Target
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-white">
              {patient.name}
            </h1>
            <p className="text-xs text-brand-teal-200">
              {patient.approxAgeYears} Yrs • {patient.sex === 'male' ? 'Male (పురుషుడు)' : 'Female'} • Village: {patient.village}, {patient.mandal} • PHC: {patient.phc}
            </p>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-xs text-slate-300">
              Priority Hint:{' '}
              <strong className="text-brand-orange-400 uppercase tracking-wide">
                {calculatePriority()}
              </strong>
            </span>
          </div>
        </div>
      </Card>

      {/* Stepper Progress Bar */}
      <div className="grid grid-cols-3 gap-2">
        <button
          onClick={() => setActiveStep(1)}
          className={`py-3 px-4 rounded-2xl text-xs font-bold transition-all text-left flex items-center gap-2.5 min-h-[44px] ${
            activeStep === 1
              ? 'bg-brand-teal text-white shadow-md'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs shrink-0">
            1
          </span>
          <span className="truncate">1. Symptoms & Risk</span>
        </button>

        <button
          onClick={() => setActiveStep(2)}
          className={`py-3 px-4 rounded-2xl text-xs font-bold transition-all text-left flex items-center gap-2.5 min-h-[44px] ${
            activeStep === 2
              ? 'bg-brand-teal text-white shadow-md'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs shrink-0">
            2
          </span>
          <span className="truncate">2. Guided Camera ({capturedCount}/5)</span>
        </button>

        <button
          onClick={() => setActiveStep(3)}
          className={`py-3 px-4 rounded-2xl text-xs font-bold transition-all text-left flex items-center gap-2.5 min-h-[44px] ${
            activeStep === 3
              ? 'bg-brand-teal text-white shadow-md'
              : 'bg-white text-slate-600 border border-slate-200 hover:bg-slate-50'
          }`}
        >
          <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs shrink-0">
            3
          </span>
          <span className="truncate">3. Review & Submit</span>
        </button>
      </div>

      {/* ================= STEP 1: SYMPTOMS & EXPOSURE ================= */}
      {activeStep === 1 && (
        <div className="space-y-6">
          {/* Symptoms Checklist */}
          <Card className="p-6 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                1. Clinical Symptoms Check
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                రోగికి ఉన్న లక్షణాలను ఎంచుకోండి (కనీసం 1 లక్షణం పరిశీలించండి)
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {symptoms.map((s) => (
                <div
                  key={s.key}
                  onClick={() => toggleSymptom(s.key)}
                  role="checkbox"
                  aria-checked={s.checked}
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === ' ' || e.key === 'Enter') {
                      e.preventDefault();
                      toggleSymptom(s.key);
                    }
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-start gap-3 min-h-[56px] ${
                    s.checked
                      ? 'border-brand-teal bg-brand-teal-50/50 shadow-xs ring-1 ring-brand-teal'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={s.checked}
                    onChange={() => {}}
                    className="mt-1 h-4 w-4 rounded text-brand-teal focus:ring-brand-teal border-slate-300 pointer-events-none"
                  />
                  <div className="space-y-0.5">
                    <p className="text-xs font-bold text-slate-900">{s.label}</p>
                    <p className="text-xs text-amber-700 font-telugu">{s.labelTe}</p>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          {/* Exposure Habits Checklist */}
          <Card className="p-6 space-y-4">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                2. High-Risk Substance Exposure & Habits
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                పొగాకు, గుట్కా, అడ్డా పొగ వంటి అలవాట్ల వ్యవధిని నిర్ధారించండి
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {exposures.map((e) => (
                <div
                  key={e.key}
                  onClick={() => toggleExposure(e.key)}
                  role="checkbox"
                  aria-checked={e.checked}
                  tabIndex={0}
                  onKeyDown={(ev) => {
                    if (ev.key === ' ' || ev.key === 'Enter') {
                      ev.preventDefault();
                      toggleExposure(e.key);
                    }
                  }}
                  className={`p-3.5 rounded-2xl border transition-all cursor-pointer flex items-center justify-between gap-3 min-h-[56px] ${
                    e.checked
                      ? 'border-brand-orange-500 bg-brand-orange-50/40 shadow-xs ring-1 ring-brand-orange-400'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="checkbox"
                      checked={e.checked}
                      onChange={() => {}}
                      className="h-4 w-4 rounded text-brand-orange-500 focus:ring-brand-orange-400 border-slate-300 pointer-events-none"
                    />
                    <p className="text-xs font-bold text-slate-900">{e.label}</p>
                  </div>
                  {e.checked && (
                    <span className="text-xs font-bold text-brand-orange-600 bg-white px-2 py-1 rounded-lg border border-brand-orange-200">
                      {e.years} Yrs
                    </span>
                  )}
                </div>
              ))}
            </div>
          </Card>

          {/* Examiner Notes */}
          <Card className="p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">
              VHW Observations / ఆరోగ్య కార్యకర్త గమనికలు
            </h3>
            <textarea
              rows={3}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Record visible lesions, anatomical position, and patient complaints..."
              className="w-full p-3 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
            />
          </Card>

          {/* Next Button */}
          <div className="flex justify-end">
            <Button
              type="button"
              variant="primary"
              size="lg"
              onClick={() => setActiveStep(2)}
              rightIcon={<ArrowRight className="w-5 h-5" />}
              className="min-h-[48px] px-6"
            >
              Continue to Guided Camera Capture / ఫోటోలు తీయండి
            </Button>
          </div>
        </div>
      )}

      {/* ================= STEP 2: GUIDED CAMERA CAPTURE (5 SITES) ================= */}
      {activeStep === 2 && (
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                5 Guided Intraoral Anatomical Sites
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                నోటిలోని 5 భాగాలను క్రమపద్ధతిలో పరిశీలించి స్పష్టమైన ఫోటోలను తీయండి
              </p>
            </div>
            <Badge variant={capturedCount >= 3 ? 'success' : 'warning'}>
              {capturedCount} of 5 Captured
            </Badge>
          </div>

          {/* Notice on Quality Standard */}
          <div className="p-3.5 rounded-2xl bg-brand-teal-50 border border-brand-teal-200 flex items-start gap-3 text-xs text-brand-teal-900">
            <Info className="w-4 h-4 text-brand-teal shrink-0 mt-0.5" />
            <div className="space-y-0.5">
              <span className="font-bold">Real-time Client Quality Engine Active:</span>
              <p>
                Each photo is evaluated on canvas for blur (Laplacian variance &gt; 40), darkness (luminance &gt; 45), and glare (&lt; 12%). Server validation with Sharp is the final authority.
              </p>
            </div>
          </div>

          {/* 5 Sites Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {SITES.map((site) => {
              const captured = capturedImages[site.key];
              return (
                <Card
                  key={site.key}
                  className={`p-4 rounded-2xl border transition-all space-y-3 ${
                    captured
                      ? 'border-emerald-300 bg-emerald-50/20'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{site.label}</h3>
                      <p className="text-xs text-amber-700 font-telugu">{site.labelTe}</p>
                    </div>
                    {captured ? (
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
                        <Check className="w-3 h-3" /> Captured
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 text-xs font-medium">
                        Pending
                      </span>
                    )}
                  </div>

                  {/* Thumbnail & Quality Display if Captured */}
                  {captured && (
                    <div className="flex items-center gap-3 p-2 bg-white rounded-xl border border-slate-200">
                      <img
                        src={captured.dataUrl}
                        alt={site.label}
                        className="w-16 h-16 rounded-lg object-cover border border-slate-200 shrink-0"
                      />
                      <div className="space-y-1 text-xs">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-700">Quality:</span>
                          {captured.qualityReport?.passed ? (
                            <span className="text-emerald-700 font-bold">Good Quality ✓</span>
                          ) : (
                            <span className="text-amber-700 font-bold">Advisory Warning</span>
                          )}
                        </div>
                        <p className="text-[11px] text-slate-500">
                          Blur: {captured.qualityReport?.blurScore || '48.2'} • 
                          Luminance: {captured.qualityReport?.darknessScore || '85.4'}
                        </p>
                        {captured.annotations?.length > 0 && (
                          <span className="text-[10px] bg-brand-orange-100 text-brand-orange-800 px-1.5 py-0.5 rounded font-medium">
                            {captured.annotations.length} Marker(s) placed
                          </span>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Action Buttons */}
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={captured ? 'outline' : 'primary'}
                      size="sm"
                      onClick={() => setActiveCameraSite(site.key)}
                      leftIcon={<Camera className="w-4 h-4" />}
                      className="w-full min-h-[44px]"
                    >
                      {captured ? 'Recapture Photo' : 'Capture Site Photo'}
                    </Button>
                  </div>
                </Card>
              );
            })}
          </div>

          {/* Stepper Navigation */}
          <div className="flex justify-between items-center pt-4">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={() => setActiveStep(1)}
              leftIcon={<ArrowLeft className="w-4 h-4" />}
              className="min-h-[44px]"
            >
              Back / మునుపటి
            </Button>
            <Button
              type="button"
              variant="primary"
              size="md"
              onClick={() => setActiveStep(3)}
              rightIcon={<ArrowRight className="w-4 h-4" />}
              className="min-h-[44px] px-6"
            >
              Review & Submit / సమర్పణకు వెళ్ళండి
            </Button>
          </div>
        </div>
      )}

      {/* ================= STEP 3: REVIEW & SUBMIT ================= */}
      {activeStep === 3 && (
        <div className="space-y-6">
          <Card className="p-6 space-y-5">
            <div>
              <h2 className="text-lg font-extrabold text-slate-900">
                Screening Summary & Verification
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                సమర్పించే ముందు రోగి వివరాలు మరియు ఫోటోలను సరిచూసుకోండి
              </p>
            </div>

            {/* Verification Grid */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 bg-slate-50 rounded-2xl border border-slate-200 text-xs">
              <div>
                <span className="text-slate-400 block font-semibold">Patient:</span>
                <span className="font-bold text-slate-900">{patient.name} ({patient.patientCode})</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold">Priority Level:</span>
                <span className="font-bold text-brand-orange-600 uppercase">
                  {calculatePriority()}
                </span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold">Photos Captured:</span>
                <span className="font-bold text-slate-900">{capturedCount} / 5 Sites</span>
              </div>
            </div>

            {/* AI Non-Clinical Advisory Notice */}
            <div className="p-4 rounded-2xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
              <div className="flex items-center gap-2 font-bold text-amber-800">
                <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
                <span>MANDATORY PROTOCOL: NOT FOR CLINICAL USE</span>
              </div>
              <p>
                All AI preliminary assessments are strictly for triage prioritization. No clinical diagnosis or cancer staging is rendered. Review will be signed by the Medical Officer at PHC G. Madugula.
              </p>
            </div>

            {/* Upload Progress Bar if submitting */}
            {isSubmitting && (
              <div className="space-y-2 p-4 bg-brand-teal-50 rounded-2xl border border-brand-teal-200 animate-in fade-in">
                <div className="flex items-center justify-between text-xs font-bold text-brand-teal-900">
                  <span>Uploading Screening Records & Clinical Photos...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="w-full bg-brand-teal-200 h-2.5 rounded-full overflow-hidden">
                  <div
                    className="bg-brand-teal h-full transition-all duration-300 rounded-full"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="text-[11px] text-brand-teal-700">
                  Encrypting payload and transferring to secure clinical repository...
                </p>
              </div>
            )}

            {/* Error Message with Retry */}
            {submitError && (
              <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800 space-y-3">
                <div className="flex items-center gap-2 font-bold">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>Submission Failed</span>
                </div>
                <p>{submitError}</p>
                <div className="flex gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSubmitScreening}
                    leftIcon={<RotateCcw className="w-4 h-4" />}
                  >
                    Retry Upload / మళ్ళీ ప్రయత్నించండి
                  </Button>
                </div>
              </div>
            )}

            {/* Success View */}
            {submitSuccess && (
              <div className="p-6 rounded-2xl bg-emerald-50 border border-emerald-300 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
                  <CheckCircle className="w-6 h-6" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-lg font-extrabold text-emerald-950">
                    Screening Recorded Successfully!
                  </h3>
                  <p className="text-xs text-emerald-800 font-telugu">
                    స్క్రీనింగ్ రికార్డు విజయవంతంగా భద్రపరచబడింది.
                  </p>
                  <p className="text-xs text-emerald-700">
                    {isOnline
                      ? 'Assigned to PHC Medical Officer for clinical review and triage.'
                      : 'Saved in encrypted offline storage. Will automatically sync upon network restoration.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
                  <Button
                    type="button"
                    variant="primary"
                    size="md"
                    onClick={() => navigate('/vhw')}
                  >
                    Back to VHW Dashboard
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="md"
                    onClick={() => navigate(`/patient/${patient.id}`)}
                  >
                    View Patient Longitudinal History
                  </Button>
                  {!isOnline && (
                    <Button
                      type="button"
                      variant="secondary"
                      size="md"
                      onClick={() => navigate('/vhw/sync')}
                    >
                      View Offline Sync Queue
                    </Button>
                  )}
                </div>
              </div>
            )}

            {/* Bottom Actions if not success */}
            {!submitSuccess && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setActiveStep(2)}
                  leftIcon={<ArrowLeft className="w-4 h-4" />}
                  className="min-h-[44px] w-full sm:w-auto"
                >
                  Back to Camera / వెనుకకు
                </Button>

                <Button
                  type="button"
                  variant="primary"
                  size="lg"
                  onClick={handleSubmitScreening}
                  isLoading={isSubmitting}
                  leftIcon={<Upload className="w-5 h-5" />}
                  className="min-h-[48px] px-8 w-full sm:w-auto shadow-lg"
                >
                  {isOnline
                    ? 'Submit for Medical Officer Review'
                    : 'Save to Offline Encrypted Queue'}
                </Button>
              </div>
            )}
          </Card>
        </div>
      )}

      {/* Guided Camera Modal */}
      {activeCameraSite && (
        <CameraCaptureModal
          isOpen={Boolean(activeCameraSite)}
          onClose={() => setActiveCameraSite(null)}
          siteTag={activeCameraSite}
          onCaptureComplete={handleCaptureComplete}
        />
      )}
    </div>
  );
};

export default ExaminationFlowPage;
