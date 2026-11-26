import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Stethoscope,
  Sparkles,
  UserCheck,
  CheckCircle2,
  AlertTriangle,
  RotateCcw,
  Share2,
  HelpCircle,
  FileCheck2,
  FileEdit,
  Lock,
  Clock,
  Shield,
  MapPin,
  Calendar,
  AlertCircle,
  ShieldAlert,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import ImageGalleryCompare from '../../components/mo/ImageGalleryCompare.jsx';
import AIResultPanel from '../../components/ai/AIResultPanel.jsx';
import SignReviewModal from '../../components/mo/SignReviewModal.jsx';
import RecaptureModal from '../../components/mo/RecaptureModal.jsx';
import CreateReferralModal from '../../components/mo/CreateReferralModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { reviewApi } from '../../api/reviewApi.js';

export const MoCaseReviewPage = ({ initialConflict = false }) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { addToast } = useToast();

  const screeningId = id || '6735e1234567890abcdef042';

  // Role Guard Check: Only MO or Admin can access
  const isAuthorizedRole = !user || user.role === 'mo' || user.role === 'admin';

  // Case Data
  const [patient] = useState({
    patientCode: 'AD-GMAD-2026-0042',
    name: 'Korra Devudu',
    approxAgeYears: 46,
    sex: 'male',
    village: 'Nurmati',
    mandal: 'G. Madugula',
    phc: 'PHC G. Madugula',
    symptoms: [
      'Non-scrapable white patch on right buccal mucosa (> 45 days)',
      'Restricted mouth opening / Trismus (30mm inter-incisal distance)',
      'Mouth burning sensation on consumption of spicy food',
    ],
    exposures: [
      'Daily tobacco & khaini chewing in right cheek groove for 20 years',
      'Reverse chutta smoking for 15 years',
      'Areca nut / betel quid daily',
    ],
  });

  // Oral photographs for gallery
  const [clinicalImages] = useState([
    {
      id: 'img-1',
      siteTag: 'cheek',
      siteName: 'Right Buccal Mucosa',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Right+Buccal+Mucosa+(Leukoplakia)',
      caption: 'Homogeneous non-scrapable leukoplakic plaque on right cheek mucosa (~2.5cm)',
    },
    {
      id: 'img-2',
      siteTag: 'tongue',
      siteName: 'Lateral Border of Tongue',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Lateral+Border+of+Tongue',
      caption: 'Right lateral border of tongue with mild erythema',
    },
    {
      id: 'img-3',
      siteTag: 'palate',
      siteName: 'Hard & Soft Palate',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Hard+Palate',
      caption: 'Palatal mucosa with stomatitis nicotina changes',
    },
    {
      id: 'img-4',
      siteTag: 'gums',
      siteName: 'Gingiva & Ridge',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Lower+Gingiva',
      caption: 'Lower gingival sulcus adjacent to tobacco placement site',
    },
    {
      id: 'img-5',
      siteTag: 'floor_of_mouth',
      siteName: 'Floor of Mouth',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Floor+of+Mouth',
      caption: 'Sublingual area inspected; clear of induration',
    },
  ]);

  // Read-only AI Advisory result
  const [aiAdvisoryResult] = useState({
    _id: 'ai-run-001',
    modelName: 'aarogya-vision-demo-v1',
    modelVersion: '1.0.0',
    timestamp: '2026-03-18T10:15:00.000Z',
    provider: 'demo',
    state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
    permittedUse: 'PRELIMINARY_TRIAGE_ONLY',
    confidence: 0.84,
    structuredFindings: {
      lesionObserved: true,
      mucosalSites: ['cheek'],
      morphology: ['Keratinized mucosal plaque', 'Erythematous border'],
      qualityGatePassed: true,
      qualityNotes: 'Quality criteria satisfied.',
    },
    localization: {
      boundingBoxes: [
        {
          x: 32,
          y: 28,
          width: 38,
          height: 42,
          label: 'Suspected Leukoplakic Plaque',
          confidence: 0.84,
        },
      ],
    },
  });

  // Clinician Decision Form State
  const [action, setAction] = useState('agree'); // 'agree', 'disagree', 'defer', 'request_recapture', 'request_info'
  const [aiStance, setAiStance] = useState('agree'); // 'agree', 'disagree', 'defer'
  const [disagreeRationale, setDisagreeRationale] = useState('');
  const [clinicalFindings, setClinicalFindings] = useState(
    'Homogeneous 2.5cm leukoplakic plaque on right buccal mucosa with indurated margin. Clinical impression: Oral Potentially Malignant Disorder (OPMD) with trismus.'
  );
  const [decision, setDecision] = useState('biopsy_recommended');
  const [notes, setNotes] = useState(
    'Instructed patient to immediately halt khaini placement in right sulcus. Initiated antioxidant therapy and booked urgent punch biopsy appointment at KGH.'
  );

  // Signed State & Version Tracking
  const [isSigned, setIsSigned] = useState(false);
  const [version, setVersion] = useState(1);
  const [signedReviewData, setSignedReviewData] = useState(null);
  const [amendmentReason, setAmendmentReason] = useState('');
  const [isAmending, setIsAmending] = useState(false);

  // Modals State
  const [signModalOpen, setSignModalOpen] = useState(false);
  const [recaptureModalOpen, setRecaptureModalOpen] = useState(false);
  const [referralModalOpen, setReferralModalOpen] = useState(false);

  // Errors & Guards State
  const [formError, setFormError] = useState('');
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [optimisticLockConflict, setOptimisticLockConflict] = useState(initialConflict);

  // Track unsaved changes
  const handleFieldChange = (setter) => (e) => {
    setter(e.target.value);
    setHasUnsavedChanges(true);
    setFormError('');
  };

  // Stance selection handler
  const handleStanceSelect = (stance) => {
    setAiStance(stance);
    setAction(stance);
    setHasUnsavedChanges(true);
    if (stance !== 'disagree') {
      setDisagreeRationale('');
    }
    setFormError('');
  };

  // Sign verification pre-check
  const handleOpenSignModal = () => {
    // MANDATORY RULE: Disagree requires clinical rationale
    if (aiStance === 'disagree' && (!disagreeRationale || disagreeRationale.trim().length < 5)) {
      setFormError('Clinical disagreement with AI advisory requires a documented rationale (min 5 characters).');
      return;
    }

    if (!clinicalFindings || clinicalFindings.trim().length < 3) {
      setFormError('Clinical findings description is mandatory before signing.');
      return;
    }

    setFormError('');
    setSignModalOpen(true);
  };

  // Confirm Sign Note
  const handleConfirmSign = async () => {
    setSignModalOpen(false);
    const signedData = {
      reviewerName: user?.fullName || 'Dr. K. Srinivas, MBBS',
      designation: 'PHC Medical Officer',
      registrationNumber: 'APMC/2018/48921',
      facility: 'PHC G. Madugula',
      signedAt: new Date().toISOString(),
      action,
      aiStance: {
        stance: aiStance,
        rationale: disagreeRationale,
      },
      clinicalFindings,
      decision,
      notes,
      version,
    };

    setIsSigned(true);
    setSignedReviewData(signedData);
    setHasUnsavedChanges(false);
    setIsAmending(false);
    addToast('Clinical note signed and locked. Record is now read-only for audit.', 'success');
  };

  // Amend Note action: unlocks form into Version 2
  const handleStartAmendment = () => {
    setIsAmending(true);
    setVersion((v) => v + 1);
    setIsSigned(false);
    setHasUnsavedChanges(true);
    addToast('Amendment mode active. Creating Version 2 note.', 'info');
  };

  // Request Recapture
  const handleRecaptureSubmit = (recapturePayload) => {
    setRecaptureModalOpen(false);
    addToast('Image recapture request sent to frontline health worker.', 'success');
  };

  // Create Referral
  const handleReferralSubmit = (referralPayload) => {
    setReferralModalOpen(false);
    addToast(`Oncology referral authorized for ${referralPayload.toFacilityName}. Opening booking slot...`, 'success');
    navigate('/appointments/book?referralCode=REF-GMD-00461');
  };

  // Simulated Optimistic Lock Trigger (for test demo)
  const triggerConflictDemo = () => {
    setOptimisticLockConflict(true);
  };

  if (!isAuthorizedRole) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Access Restricted: Medical Officer Portal
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          Medical Officer or Administrator role required to review clinical screenings.
        </p>
        <Button type="button" variant="outline" size="md" onClick={() => navigate('/')}>
          Return Home
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-32">
      {/* Top Clinical Prototype Banner */}
      <DisclaimerBanner variant="clinical" />

      {/* Optimistic Lock Conflict Alert Banner */}
      {optimisticLockConflict && (
        <div
          data-testid="optimistic-lock-banner"
          className="p-4 rounded-2xl bg-amber-500 text-slate-950 font-bold text-xs flex items-center justify-between gap-3 shadow-md animate-in fade-in"
        >
          <div className="flex items-center gap-2">
            <AlertCircle className="w-5 h-5 text-slate-950 shrink-0" />
            <span>
              Conflict detected: This screening was recently updated by another clinician. Please refresh the page before signing.
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setOptimisticLockConflict(false)}
            className="bg-white text-slate-900 min-h-[36px]"
          >
            Dismiss
          </Button>
        </div>
      )}

      {/* Header & Back Navigation */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (hasUnsavedChanges) {
                if (window.confirm('You have unsaved clinical notes. Discard and return to queue?')) {
                  navigate('/mo/queue');
                }
              } else {
                navigate('/mo/queue');
              }
            }}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            className="min-h-[44px]"
          >
            Review Queue
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-brand-teal-50 text-brand-teal border border-brand-teal-200">
                {patient.patientCode}
              </span>
              <span className="text-xs text-slate-500 font-telugu">
                వైద్య అధికారి పరిశీలన మరియు అధికారిక నిర్ణయం
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              Case Review: {patient.name} ({patient.approxAgeYears} Yrs • {patient.sex})
            </h1>
          </div>
        </div>

        {/* Action Shortcuts */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setRecaptureModalOpen(true)}
            leftIcon={<RotateCcw className="w-4 h-4" />}
            className="min-h-[40px]"
          >
            Request Recapture
          </Button>

          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setReferralModalOpen(true)}
            leftIcon={<Share2 className="w-4 h-4" />}
            className="min-h-[40px]"
          >
            Create Referral
          </Button>
        </div>
      </div>

      {/* Patient Clinical Profile Snapshot */}
      <Card className="p-5 bg-white border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2 text-xs text-slate-600">
            <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
            <span>
              Village: <strong>{patient.village}</strong>, {patient.mandal} • PHC: <strong>{patient.phc}</strong>
            </span>
          </div>
          <Badge variant="danger">Urgent Screening Case</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="font-bold text-slate-700 block">Reported Symptoms:</span>
            <ul className="list-disc list-inside text-slate-600 space-y-0.5">
              {patient.symptoms.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1">
            <span className="font-bold text-slate-700 block">Substance Exposure & Duration:</span>
            <ul className="list-disc list-inside text-slate-600 space-y-0.5">
              {patient.exposures.map((e, idx) => (
                <li key={idx}>{e}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      {/* Clinical Photograph Gallery with Zoom / Pan & Compare */}
      <section className="space-y-2">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
            High-Resolution Clinical Oral Photographs
          </h2>
          <span className="text-xs text-slate-500 font-mono">
            {clinicalImages.length} Anatomical Sites Captured
          </span>
        </div>

        <ImageGalleryCompare images={clinicalImages} />
      </section>

      {/* TWO STRICTLY SEPARATED PANELS: AI Advisory vs Clinician Decision */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-4">
        {/* PANEL 1: READ-ONLY AI ADVISORY PANEL (Dark / Amber Theme) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-amber-500" />
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                AI Advisory Output (Machine Generated)
              </h2>
            </div>
            <span className="text-[11px] font-mono text-amber-700 bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Read-Only
            </span>
          </div>

          {/* AI Result Component */}
          <AIResultPanel
            result={aiAdvisoryResult}
            primaryImageSrc={clinicalImages[0].url}
          />
        </div>

        {/* PANEL 2: CLINICIAN DECISION & REVIEW FORM (Medical Blue Theme) */}
        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Stethoscope className="w-4 h-4 text-blue-600" />
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Clinician Decision & Prescription Note
              </h2>
            </div>
            {isSigned ? (
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-xs font-bold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                Signed Note (Locked v{version})
              </span>
            ) : (
              <span className="px-2.5 py-0.5 rounded-full bg-blue-100 text-blue-800 text-xs font-bold">
                Draft Note (v{version})
              </span>
            )}
          </div>

          <Card
            data-testid="clinician-decision-panel"
            className="p-6 bg-blue-50/70 border-2 border-blue-400/80 rounded-3xl shadow-lg space-y-5"
          >
            {/* Clinician Identity Header */}
            <div className="flex items-start justify-between border-b border-blue-200 pb-3">
              <div>
                <span className="px-2 py-0.5 rounded-md bg-blue-600 text-white font-bold text-xs uppercase tracking-wider">
                  Clinician decision
                </span>
                <h3 className="text-base font-black text-slate-900 mt-1">
                  {user?.fullName || 'Dr. V. S. Ramana, MBBS, MD'}
                </h3>
                <p className="text-xs text-slate-600">
                  Medical Officer • Reg No: <strong>APMC/2018/48921</strong> • PHC G. Madugula
                </p>
              </div>

              {isSigned && (
                <div className="text-right text-xs text-slate-600">
                  <div className="flex items-center gap-1 text-emerald-800 font-bold">
                    <Lock className="w-3.5 h-3.5" />
                    <span>Locked for Audit</span>
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {new Date(signedReviewData?.signedAt || Date.now()).toLocaleTimeString()}
                  </span>
                </div>
              )}
            </div>

            {/* Read-Only View when Signed */}
            {isSigned ? (
              <div data-testid="signed-note-readonly" className="space-y-4 text-xs">
                <div className="p-3.5 rounded-xl bg-white border border-blue-200 space-y-1">
                  <span className="text-slate-400 block font-semibold">Clinician Stance on AI Advisory:</span>
                  <span className="font-bold uppercase text-slate-900">
                    {signedReviewData?.action}
                  </span>
                  {signedReviewData?.aiStance?.rationale && (
                    <p className="text-slate-700 italic pt-1">
                      Rationale: "{signedReviewData.aiStance.rationale}"
                    </p>
                  )}
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-blue-200 space-y-1">
                  <span className="text-slate-400 block font-semibold">Physical Examination & Findings:</span>
                  <p className="text-slate-900 font-medium leading-relaxed">
                    {signedReviewData?.clinicalFindings}
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div className="p-3 rounded-xl bg-white border border-blue-200 space-y-0.5">
                    <span className="text-slate-400 block font-semibold">Official Clinical Action:</span>
                    <span className="font-bold text-blue-900 uppercase">
                      {signedReviewData?.decision}
                    </span>
                  </div>
                  <div className="p-3 rounded-xl bg-white border border-blue-200 space-y-0.5">
                    <span className="text-slate-400 block font-semibold">Version:</span>
                    <span className="font-bold font-mono text-slate-800">
                      Version {signedReviewData?.version}
                    </span>
                  </div>
                </div>

                <div className="p-3.5 rounded-xl bg-white border border-blue-200 space-y-1">
                  <span className="text-slate-400 block font-semibold">Orders & Patient Instructions:</span>
                  <p className="text-slate-900 leading-relaxed">
                    {signedReviewData?.notes}
                  </p>
                </div>

                {/* Primary Actionable Next Steps Pathway */}
                <div className="p-4 rounded-2xl bg-emerald-50 border-2 border-emerald-300 space-y-3">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="w-5 h-5 text-emerald-600" />
                    <div>
                      <h4 className="text-xs font-black text-emerald-950 uppercase tracking-wide">
                        Clinical Review Signed & Recorded for Audit
                      </h4>
                      <p className="text-[11px] text-emerald-800">
                        Select an immediate clinical next step below to progress the patient along the care continuum:
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => navigate('/telemedicine/room/apt-tele-001')}
                      className="p-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs flex items-center justify-between shadow-xs transition-transform active:scale-95"
                    >
                      <span className="flex items-center gap-2">
                        <span>📹</span>
                        <span>Launch Video Consultation</span>
                      </span>
                      <span>→</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate('/appointments/book?referralCode=REF-GMD-00461')}
                      className="p-2.5 rounded-xl bg-teal-700 hover:bg-teal-800 text-white font-bold text-xs flex items-center justify-between shadow-xs transition-transform active:scale-95"
                    >
                      <span className="flex items-center gap-2">
                        <span>📅</span>
                        <span>Book Specialist Slot</span>
                      </span>
                      <span>→</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate('/investigations')}
                      className="p-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs flex items-center justify-between shadow-xs transition-transform active:scale-95"
                    >
                      <span className="flex items-center gap-2">
                        <span>🧪</span>
                        <span>Order Diagnostic Biopsy</span>
                      </span>
                      <span>→</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => navigate(`/timeline/${patient.patientCode}`)}
                      className="p-2.5 rounded-xl bg-white hover:bg-slate-100 text-slate-800 border border-slate-300 font-bold text-xs flex items-center justify-between shadow-xs transition-transform active:scale-95"
                    >
                      <span className="flex items-center gap-2">
                        <span>📋</span>
                        <span>Inspect Patient Timeline</span>
                      </span>
                      <span>→</span>
                    </button>
                  </div>
                </div>

                {/* Amend Note Trigger */}
                <div className="pt-2 flex justify-between items-center">
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => navigate('/mo/queue')}
                    leftIcon={<ArrowLeft className="w-4 h-4" />}
                  >
                    Return to Review Queue
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleStartAmendment}
                    leftIcon={<FileEdit className="w-4 h-4" />}
                    className="min-h-[40px]"
                  >
                    Amend Note (Create Version {version + 1})
                  </Button>
                </div>
              </div>
            ) : (
              /* Editable Clinical Review Form */
              <div className="space-y-4 text-xs">
                {/* 1. Stance on AI Advisory */}
                <div className="space-y-1.5">
                  <label className="font-bold text-slate-700 uppercase tracking-wider block">
                    Clinician Stance on AI Advisory:
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    <button
                      type="button"
                      onClick={() => handleStanceSelect('agree')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all min-h-[44px] ${
                        aiStance === 'agree'
                          ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Agree with AI
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStanceSelect('disagree')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all min-h-[44px] ${
                        aiStance === 'disagree'
                          ? 'bg-rose-600 text-white border-rose-600 shadow-xs'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Disagree with AI
                    </button>

                    <button
                      type="button"
                      onClick={() => handleStanceSelect('defer')}
                      className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all min-h-[44px] ${
                        aiStance === 'defer'
                          ? 'bg-amber-600 text-white border-amber-600 shadow-xs'
                          : 'bg-white border-slate-300 text-slate-700 hover:bg-slate-50'
                      }`}
                    >
                      Defer Decision
                    </button>
                  </div>
                </div>

                {/* Mandatory Rationale when Disagreeing with AI */}
                {aiStance === 'disagree' && (
                  <div className="space-y-1 animate-in fade-in">
                    <label className="font-bold text-rose-700 uppercase tracking-wider block">
                      Disagreement Clinical Rationale (Mandatory, min 5 chars):
                    </label>
                    <textarea
                      rows={2}
                      value={disagreeRationale}
                      onChange={handleFieldChange(setDisagreeRationale)}
                      placeholder="Specify why AI assessment is inaccurate or misleading (e.g. frictional keratosis vs true leukoplakia)..."
                      className="w-full p-2.5 rounded-xl border border-rose-300 bg-rose-50/40 text-xs text-rose-950 focus:ring-2 focus:ring-rose-500 focus:outline-none"
                    />
                  </div>
                )}

                {/* 2. Clinical Physical Findings */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider block">
                    Detailed Physical Examination Findings:
                  </label>
                  <textarea
                    rows={3}
                    value={clinicalFindings}
                    onChange={handleFieldChange(setClinicalFindings)}
                    placeholder="Document anatomical site, color, margin, size, scrapability, induration, and lymphadenopathy..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:ring-2 focus:ring-brand-teal focus:outline-none"
                  />
                </div>

                {/* 3. Decision Selector */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider block">
                    Authoritative Clinical Action / ఆర్డర్:
                  </label>
                  <select
                    aria-label="Select authoritative clinical action"
                    value={decision}
                    onChange={handleFieldChange(setDecision)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 font-bold focus:ring-2 focus:ring-brand-teal focus:outline-none min-h-[44px]"
                  >
                    <option value="biopsy_recommended">Biopsy Recommended (Urgent KGH Referral)</option>
                    <option value="refer_to_specialist">Refer to Specialist (Oncology / ENT)</option>
                    <option value="routine_monitoring">Routine Monitoring (1-Month Follow-up)</option>
                    <option value="lifestyle_counseling">Tobacco Cessation & Nutritional Support</option>
                    <option value="recapture_required">Recapture Required (Quality Gate Issue)</option>
                    <option value="request_info">Request More Information from VHW</option>
                  </select>
                </div>

                {/* 4. Notes & Patient Instructions */}
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider block">
                    Prescription & Patient Orders:
                  </label>
                  <textarea
                    rows={2}
                    value={notes}
                    onChange={handleFieldChange(setNotes)}
                    placeholder="Document tobacco cessation guidance, medication, and follow-up timeline..."
                    className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-900 focus:ring-2 focus:ring-brand-teal focus:outline-none"
                  />
                </div>

                {/* Form Error Banner */}
                {formError && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-800 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                {/* Sign Button */}
                <div className="pt-2 flex items-center justify-between border-t border-blue-200">
                  <div className="text-[11px] text-slate-500 font-medium">
                    Reviewer: <strong>{user?.fullName || 'Dr. V. S. Ramana, MD'}</strong>
                  </div>

                  <Button
                    type="button"
                    variant="primary"
                    size="lg"
                    onClick={handleOpenSignModal}
                    leftIcon={<FileCheck2 className="w-5 h-5" />}
                    className="shadow-lg min-h-[48px] px-6 bg-blue-600 hover:bg-blue-700"
                  >
                    Sign Clinical Note (v{version})
                  </Button>
                </div>
              </div>
            )}
          </Card>
        </div>
      </div>

      {/* Confirmation & Action Modals */}
      <SignReviewModal
        isOpen={signModalOpen}
        onClose={() => setSignModalOpen(false)}
        onConfirmSign={handleConfirmSign}
        reviewerName={user?.fullName || 'Dr. V. S. Ramana, MBBS, MD'}
        decisionSummary={decision}
      />

      <RecaptureModal
        isOpen={recaptureModalOpen}
        onClose={() => setRecaptureModalOpen(false)}
        onSubmitRecapture={handleRecaptureSubmit}
      />

      <CreateReferralModal
        isOpen={referralModalOpen}
        onClose={() => setReferralModalOpen(false)}
        onSubmitReferral={handleReferralSubmit}
        patientName={patient.name}
        patientCode={patient.patientCode}
      />
    </div>
  );
};

export default MoCaseReviewPage;
