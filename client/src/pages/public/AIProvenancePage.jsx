import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { useNavigate } from 'react-router-dom';
import {
  Cpu,
  ShieldAlert,
  AlertTriangle,
  CheckCircle2,
  FileText,
  Lock,
  ArrowLeft,
  Layers,
  Sparkles,
  Info,
  ShieldCheck,
  Scale,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { aiApi } from '../../api/aiApi.js';

export const AIProvenancePage = () => {
  const navigate = useNavigate();

  const { data: provenance, isLoading, error } = useQuery({
    queryKey: ['aiProvenance'],
    queryFn: aiApi.getProvenance,
    staleTime: 60000,
  });

  const cardData = provenance?.data || provenance || {
    serviceName: 'Aarogya Drishti Oral Mucosa Advisory Inference Engine',
    version: '1.0.0',
    activeProvider: 'demo',
    regulatoryDisclaimer:
      'NOT FOR CLINICAL USE. This advisory AI system does not confirm, rule out, or stage oral cancer. All triage recommendations require examination and histopathological confirmation by a qualified Medical Officer.',
    qualityGate: {
      blurThresholdLaplacian: 40.0,
      darknessMeanLuminance: 45.0,
      glareRatioThreshold: 0.12,
      rule: 'Any image failing quality thresholds causes an immediate IMAGE_INSUFFICIENT verdict without model execution.',
    },
    safetyFilters: {
      bannedPhrases: [
        'cancer detected',
        'cancer confirmed',
        'cancer ruled out',
        'no cancer',
        'benign confirmed',
        'malignancy confirmed',
        'diagnosed with cancer',
        'stage 1',
        'stage 2',
        'stage 3',
        'stage 4',
      ],
    },
    limitations: [
      'Performance has not been evaluated on non-oral epithelial lesions.',
      'Lighting artifacts, flash reflections from saliva, or motion blur may decrease sensitivity.',
      'Trained for mucosal screening triage; cannot determine cellular dysplasia or neoplastic invasion.',
      'Must strictly be accompanied by physical inspection with torch, gauze, and wooden spatula by a trained medical officer.',
    ],
  };

  return (
    <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-28">
      {/* Top Clinical Prototype Banner */}
      <DisclaimerBanner variant="clinical" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(-1)}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            className="min-h-[44px]"
          >
            Back
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 font-mono text-xs font-bold">
                Transparency Card
              </span>
              <span className="text-xs text-brand-teal font-telugu">
                AI నమూనా పరిమితులు మరియు వివరాలు
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-1">
              AI Model Provenance & Regulatory Limitations
            </h1>
          </div>
        </div>
      </div>

      {/* Mandatory Regulatory Red Notice */}
      <div className="p-5 rounded-2xl bg-amber-500 text-slate-950 font-black text-xs space-y-1 shadow-md">
        <div className="flex items-center gap-2 text-sm font-extrabold uppercase">
          <ShieldAlert className="w-5 h-5 shrink-0" />
          <span>STATUTORY DISCLAIMER & INTENDED USE NOTICE</span>
        </div>
        <p className="leading-relaxed">
          {cardData.regulatoryDisclaimer}
        </p>
      </div>

      {/* Model Spec Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-brand-teal">
            <Cpu className="w-5 h-5" />
            <h3 className="font-bold text-sm text-slate-900">Inference Engine</h3>
          </div>
          <p className="text-xs text-slate-600 font-mono">
            {cardData.serviceName}
          </p>
          <span className="inline-block px-2 py-0.5 rounded bg-slate-100 font-mono text-[11px] text-slate-700">
            Version: v{cardData.version}
          </span>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-amber-600">
            <Scale className="w-5 h-5" />
            <h3 className="font-bold text-sm text-slate-900">Active Provider</h3>
          </div>
          <p className="text-xs text-slate-600 font-mono uppercase">
            {cardData.activeProvider} Provider Adapter
          </p>
          <span className="inline-block px-2 py-0.5 rounded bg-amber-100 font-mono text-[11px] text-amber-800">
            Permitted: PRELIMINARY_TRIAGE_ONLY
          </span>
        </Card>

        <Card className="p-5 space-y-2">
          <div className="flex items-center gap-2 text-emerald-600">
            <ShieldCheck className="w-5 h-5" />
            <h3 className="font-bold text-sm text-slate-900">Quality Gate</h3>
          </div>
          <p className="text-xs text-slate-600">
            Pre-inference Sharp Laplacian variance & mean luminance filters active.
          </p>
          <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 font-mono text-[11px] text-emerald-800">
            Fail $\rightarrow$ Reject immediately
          </span>
        </Card>
      </div>

      {/* Pre-Inference Quality Thresholds */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Layers className="w-5 h-5 text-brand-teal" />
          <h2 className="text-base font-extrabold text-slate-900">
            Pre-Inference Clinical Image Quality Gate
          </h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          {cardData.qualityGate?.rule}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 font-mono text-xs">
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-400 block text-[11px]">Blur Laplacian Threshold</span>
            <span className="text-slate-900 font-bold">
              Var &ge; {cardData.qualityGate?.blurThresholdLaplacian || 40.0}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-400 block text-[11px]">Darkness Mean Luminance</span>
            <span className="text-slate-900 font-bold">
              Lum &ge; {cardData.qualityGate?.darknessMeanLuminance || 45.0} / 255
            </span>
          </div>
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
            <span className="text-slate-400 block text-[11px]">Glare Ratio Threshold</span>
            <span className="text-slate-900 font-bold">
              Saturated &le; {(cardData.qualityGate?.glareRatioThreshold * 100) || 12}%
            </span>
          </div>
        </div>
      </Card>

      {/* Safety Guardrails: Banned Output Phrases */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 text-red-600" />
          <h2 className="text-base font-extrabold text-slate-900">
            Prohibited Diagnostic Language Filter (Zero-Tolerance)
          </h2>
        </div>
        <p className="text-xs text-slate-600 leading-relaxed">
          The inference pipeline applies programmatic output sanitization to eliminate deterministic diagnostic claims. The following phrases are strictly filtered and prohibited from presentation:
        </p>

        <div className="flex flex-wrap gap-2">
          {cardData.safetyFilters?.bannedPhrases?.map((phrase, i) => (
            <span
              key={i}
              className="px-2.5 py-1 rounded-lg bg-red-50 text-red-700 border border-red-200 font-mono text-xs flex items-center gap-1.5"
            >
              <span className="text-red-500 font-bold">✗</span>
              "{phrase}"
            </span>
          ))}
        </div>
      </Card>

      {/* Algorithmic Limitations & Demographic Caveats */}
      <Card className="p-6 space-y-4">
        <div className="flex items-center gap-2">
          <Info className="w-5 h-5 text-slate-600" />
          <h2 className="text-base font-extrabold text-slate-900">
            Clinical Limitations & Demographic Considerations
          </h2>
        </div>

        <ul className="space-y-2 text-xs text-slate-700">
          {(cardData.limitations || []).map((lim, i) => (
            <li key={i} className="flex items-start gap-2.5 p-2 rounded-xl bg-slate-50 border border-slate-100">
              <span className="w-5 h-5 rounded-full bg-slate-200 text-slate-600 flex items-center justify-center font-bold text-[10px] shrink-0 mt-0.5">
                {i + 1}
              </span>
              <span className="leading-relaxed">{lim}</span>
            </li>
          ))}
        </ul>
      </Card>
    </div>
  );
};

export default AIProvenancePage;
