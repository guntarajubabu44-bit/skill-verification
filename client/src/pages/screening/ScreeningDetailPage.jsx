import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  ArrowLeft,
  Camera,
  RotateCcw,
  Sparkles,
  UserCheck,
  Calendar,
  AlertTriangle,
  Clock,
  MapPin,
  RefreshCw,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import AIResultPanel from '../../components/ai/AIResultPanel.jsx';
import AIHistoryList from '../../components/ai/AIHistoryList.jsx';
import ClinicianDecisionPanel from '../../components/clinical/ClinicianDecisionPanel.jsx';
import { screeningApi } from '../../api/screeningApi.js';
import { aiApi } from '../../api/aiApi.js';
import { useToast } from '../../components/common/Toast.jsx';

export const ScreeningDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { addToast } = useToast();

  const screeningId = id || 'demo-screening-001';

  // Demo synthetic screening state
  const [screening] = useState({
    id: screeningId,
    patientCode: 'AD-GMAD-2026-0042',
    patientName: 'Korra Devudu',
    approxAgeYears: 46,
    sex: 'male',
    village: 'Nurmati',
    mandal: 'G. Madugula',
    phc: 'PHC G. Madugula',
    screeningDate: '2026-03-18',
    priorityHint: 'urgent',
    symptoms: [
      'Persistent non-scrapable white patch right cheek (> 45 days)',
      'Restricted mouth opening / Trismus (30mm)',
      'Mouth burning on hot spices',
    ],
    exposures: [
      'Daily tobacco & khaini chewing (20 years)',
      'Reverse chutta smoking (15 years)',
    ],
    images: [
      {
        id: 'img-cheek-01',
        siteTag: 'cheek',
        url: 'https://placehold.co/600x400/1e293b/f8fafc?text=Intraoral+Right+Buccal+Mucosa',
        caption: 'Right Buccal Mucosa with Leukoplakic Plaque',
      },
      {
        id: 'img-tongue-01',
        siteTag: 'tongue',
        url: 'https://placehold.co/600x400/1e293b/f8fafc?text=Intraoral+Lateral+Tongue',
        caption: 'Lateral Border of Tongue',
      },
    ],
  });

  // Active AI Result State (can be toggled for demo/testing states)
  const [currentAiResult, setCurrentAiResult] = useState({
    _id: 'ai-res-001',
    modelName: 'aarogya-vision-demo-v1',
    modelVersion: '1.0.0',
    timestamp: '2026-03-18T10:15:30.000Z',
    provider: 'demo',
    state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
    permittedUse: 'PRELIMINARY_TRIAGE_ONLY',
    confidence: 0.84,
    structuredFindings: {
      lesionObserved: true,
      mucosalSites: ['cheek'],
      morphology: [
        'Homogeneous white plaque (Leukoplakia-like)',
        'Erythematous border margin',
      ],
      qualityGatePassed: true,
      qualityNotes: 'Contrast and sharp illumination criteria satisfied.',
      bannedPhrasesDetected: [],
      summaryNotes: 'Suspicious finding for clinical review identified in right buccal mucosa region.',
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
    provenance: {
      inputHash: 'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855',
      inferenceLatencyMs: 342,
    },
  });

  // AI Inference History (Append-only)
  const [aiHistory, setAiHistory] = useState([
    {
      _id: 'ai-res-001',
      modelName: 'aarogya-vision-demo-v1',
      modelVersion: '1.0.0',
      timestamp: '2026-03-18T10:15:30.000Z',
      provider: 'demo',
      state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
      provenance: { inferenceLatencyMs: 342 },
    },
    {
      _id: 'ai-res-000',
      modelName: 'quality-gate-pre-filter',
      modelVersion: '1.0.0',
      timestamp: '2026-03-18T10:10:12.000Z',
      provider: 'demo',
      state: 'IMAGE_INSUFFICIENT',
      provenance: { inferenceLatencyMs: 12 },
    },
  ]);

  // Clinician Decision (Separate signed panel)
  const [clinicianDecision] = useState({
    doctorName: 'Dr. V. S. Ramana, MBBS, MD',
    designation: 'Medical Officer (In-Charge)',
    registrationNumber: 'APMC/2018/48921',
    facility: 'PHC G. Madugula, ITDA Paderu Division',
    signedAt: '2026-03-18T11:45:00.000Z',
    clinicalConclusion: 'Homogeneous non-scrapable leukoplakic lesion on right buccal mucosa measuring ~2.5cm x 1.2cm. Correlates with 20-year chronic khaini chewing.',
    clinicalDecision: 'SUSPECTED_OPMD_BIOPSY_RECOMMENDED',
    overrideOfAI: false,
    recommendedAction: 'Order 4mm Punch Biopsy and urgent specialist consultation at King George Hospital (KGH) Visakhapatnam.',
    patientInstructions: 'Immediate cessation of tobacco & areca nut. Vitamin A/antioxidant therapeutic support prescribed. Biopsy scheduled for 24-Mar-2026.',
  });

  const [isReanalyzing, setIsReanalyzing] = useState(false);

  const handleTriggerReanalyze = async () => {
    setIsReanalyzing(true);
    try {
      // Simulate or call real analysis API
      setTimeout(() => {
        const newRun = {
          _id: `ai-res-${Date.now()}`,
          modelName: 'aarogya-vision-demo-v1',
          modelVersion: '1.0.0',
          timestamp: new Date().toISOString(),
          provider: 'demo',
          state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
          permittedUse: 'PRELIMINARY_TRIAGE_ONLY',
          structuredFindings: {
            lesionObserved: true,
            mucosalSites: ['cheek'],
            morphology: ['Keratinized mucosal plaque'],
            qualityGatePassed: true,
          },
          localization: {
            boundingBoxes: [
              { x: 30, y: 25, width: 40, height: 45, label: 'Target Lesion Area', confidence: 0.86 },
            ],
          },
          provenance: { inferenceLatencyMs: 290 },
        };
        setCurrentAiResult(newRun);
        setAiHistory((prev) => [newRun, ...prev]);
        setIsReanalyzing(false);
        addToast('New AI inference analysis completed.', 'success');
      }, 600);
    } catch (err) {
      setIsReanalyzing(false);
      addToast('Inference analysis failed.', 'error');
    }
  };

  const handleSelectHistoricalRun = (run) => {
    setCurrentAiResult({
      ...run,
      structuredFindings: {
        lesionObserved: run.state === 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        mucosalSites: ['cheek'],
        morphology: ['Plaque finding'],
        qualityGatePassed: run.state !== 'IMAGE_INSUFFICIENT',
        qualityNotes: run.state === 'IMAGE_INSUFFICIENT' ? 'Laplacian blur variance 22.4 (< 40.0)' : '',
      },
      localization: run.state === 'SUSPICIOUS_FOR_CLINICAL_REVIEW' ? {
        boundingBoxes: [{ x: 32, y: 28, width: 38, height: 42, label: 'Suspected Leukoplakic Plaque' }]
      } : null,
    });
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8 pb-32">
      {/* Top Clinical Prototype Banner */}
      <DisclaimerBanner variant="clinical" />

      {/* Navigation & Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/vhw')}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            className="min-h-[44px]"
          >
            VHW Hub
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-brand-teal-50 text-brand-teal border border-brand-teal-200">
                {screening.patientCode}
              </span>
              <span className="text-xs text-slate-500 font-telugu">
                నోటి స్క్రీనింగ్ సమీక్ష & AI నివేదిక
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              Screening Review: {screening.patientName}
            </h1>
          </div>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleTriggerReanalyze}
          isLoading={isReanalyzing}
          leftIcon={<Sparkles className="w-4 h-4" />}
          className="shadow-md min-h-[44px]"
        >
          {isReanalyzing ? 'Analyzing...' : 'Re-Run AI Advisory'}
        </Button>
      </div>

      {/* Patient Clinical Profile Snapshot */}
      <Card className="p-5 bg-white border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-3 text-xs text-slate-600">
            <span><strong>Age/Sex:</strong> {screening.approxAgeYears} Yrs / {screening.sex}</span>
            <span>•</span>
            <span><strong>Location:</strong> {screening.village}, {screening.mandal} ({screening.phc})</span>
          </div>
          <Badge variant="danger">High Risk Patient</Badge>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="space-y-1">
            <span className="font-bold text-slate-700 block">Reported Symptoms:</span>
            <ul className="list-disc list-inside text-slate-600 space-y-0.5">
              {screening.symptoms.map((s, idx) => (
                <li key={idx}>{s}</li>
              ))}
            </ul>
          </div>
          <div className="space-y-1">
            <span className="font-bold text-slate-700 block">Exposure Habits:</span>
            <ul className="list-disc list-inside text-slate-600 space-y-0.5">
              {screening.exposures.map((e, idx) => (
                <li key={idx}>{e}</li>
              ))}
            </ul>
          </div>
        </div>
      </Card>

      {/* TWO SEPARATE COGNITIVE PANELS: AI Advisory vs Clinician Decision */}
      <div className="space-y-8">
        {/* PANEL 1: AI ADVISORY RESULTS (Dark / Amber Theme) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-amber-500 animate-pulse" />
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Artificial Intelligence Advisory Output
              </h2>
            </div>
            <span className="text-xs text-amber-700 font-bold uppercase tracking-wider bg-amber-50 px-2 py-0.5 rounded border border-amber-200">
              Machine Advisory Only
            </span>
          </div>

          <AIResultPanel
            result={currentAiResult}
            primaryImageSrc={screening.images[0]?.url}
            onRecapture={() => navigate('/screening/new')}
          />
        </section>

        {/* Append-Only AI History Log */}
        <section className="p-4 bg-slate-50 rounded-2xl border border-slate-200 space-y-3">
          <AIHistoryList
            history={aiHistory}
            selectedId={currentAiResult._id}
            onSelectRun={handleSelectHistoricalRun}
          />
        </section>

        {/* PANEL 2: CLINICIAN DECISION (Light Blue / Medical Theme) */}
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="w-3 h-3 rounded-full bg-blue-600" />
              <h2 className="text-base font-extrabold text-slate-900 tracking-tight">
                Clinician Medical Decision & Prescription Orders
              </h2>
            </div>
            <span className="text-xs text-blue-700 font-bold uppercase tracking-wider bg-blue-50 px-2 py-0.5 rounded border border-blue-200">
              Legally Binding Review
            </span>
          </div>

          <ClinicianDecisionPanel decision={clinicianDecision} />
        </section>
      </div>
    </div>
  );
};

export default ScreeningDetailPage;
