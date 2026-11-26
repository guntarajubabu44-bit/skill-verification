import React from 'react';
import { Link } from 'react-router-dom';
import {
  Sparkles,
  ShieldAlert,
  AlertTriangle,
  RotateCcw,
  CheckCircle2,
  HelpCircle,
  Clock,
  Cpu,
  Layers,
  ExternalLink,
  Shield,
  Info,
} from 'lucide-react';

import Card from '../common/Card.jsx';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import LocalizationOverlay from './LocalizationOverlay.jsx';

export const AIResultPanel = ({
  result,
  primaryImageSrc,
  onRecapture,
  className = '',
}) => {
  if (!result) {
    return (
      <Card className={`p-6 border-slate-200 bg-slate-50 text-center space-y-3 ${className}`}>
        <Cpu className="w-8 h-8 text-slate-400 mx-auto animate-pulse" />
        <h3 className="text-sm font-bold text-slate-700">No AI Assessment Available</h3>
        <p className="text-xs text-slate-500 max-w-sm mx-auto">
          Inference has not been triggered for this screening record yet.
        </p>
      </Card>
    );
  }

  const {
    modelName = 'aarogya-vision-demo-v1',
    modelVersion = '1.0.0',
    timestamp = new Date().toISOString(),
    provider = 'demo',
    state = 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
    structuredFindings = {},
    localization = null,
    permittedUse = 'PRELIMINARY_TRIAGE_ONLY',
  } = result;

  // Format timestamp safely
  const formattedTime = new Date(timestamp).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });

  return (
    <Card
      data-testid="ai-result-panel"
      className={`p-6 bg-slate-900 text-white rounded-3xl border-2 border-amber-500/50 shadow-xl space-y-6 ${className}`}
    >
      {/* 1. Persistent High-Contrast Clinical Advisory Disclaimer Banner */}
      <div
        data-testid="mandatory-clinical-disclaimer"
        className="p-3.5 rounded-2xl bg-amber-500 text-slate-950 font-black text-xs flex items-center justify-between gap-3 shadow-md select-none"
      >
        <div className="flex items-center gap-2">
          <ShieldAlert className="w-5 h-5 shrink-0 text-slate-950" />
          <span className="tracking-wide uppercase">
            NOT FOR CLINICAL USE - AI advisory only. Does not replace clinical examination.
          </span>
        </div>
        <span className="text-[11px] font-telugu hidden md:inline font-bold">
          వైద్య పరిశీలనకు ప్రత్యామ్నాయం కాదు
        </span>
      </div>

      {/* 2. AI Advisory Header & Provenance Meta Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-amber-400/20 text-amber-300 text-xs font-bold uppercase tracking-wider flex items-center gap-1 border border-amber-400/30">
              <Sparkles className="w-3.5 h-3.5" />
              AI advisory
            </span>
            <span className="text-slate-500">•</span>
            <span className="text-xs text-slate-400 font-mono">
              v{modelVersion}
            </span>
          </div>
          <h2 className="text-xl font-black text-white flex items-center gap-2">
            <span>Inference Evaluation:</span>
            <span className="text-brand-teal font-mono text-base font-semibold">
              {modelName}
            </span>
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <div className="flex items-center gap-1 text-slate-400">
            <Clock className="w-3.5 h-3.5 text-slate-500" />
            <span>{formattedTime}</span>
          </div>

          <Link
            to="/ai/provenance"
            className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-brand-teal text-xs font-semibold flex items-center gap-1 transition-all border border-slate-700 min-h-[36px]"
          >
            <span>Model Provenance & Limits</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>
      </div>

      {/* Model Spec Pills */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px] font-mono text-slate-300">
        <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
          <span className="text-slate-500 block">Provider:</span>
          <span className="font-bold uppercase text-brand-teal">{provider}</span>
        </div>
        <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
          <span className="text-slate-500 block">Permitted Use:</span>
          <span className="font-bold text-amber-300">{permittedUse}</span>
        </div>
        <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
          <span className="text-slate-500 block">Quality Gate:</span>
          <span className={structuredFindings.qualityGatePassed !== false ? 'text-emerald-400 font-bold' : 'text-red-400 font-bold'}>
            {structuredFindings.qualityGatePassed !== false ? 'PASSED ✓' : 'FAILED ✗'}
          </span>
        </div>
        <div className="p-2 rounded-xl bg-slate-800/80 border border-slate-700">
          <span className="text-slate-500 block">Regulatory State:</span>
          <span className="font-bold text-slate-300">Investigational</span>
        </div>
      </div>

      {/* 3. Three Specific States Rendered Clearly With Strictly Neutral Wording */}

      {/* STATE 1: IMAGE_INSUFFICIENT */}
      {state === 'IMAGE_INSUFFICIENT' && (
        <div
          data-testid="ai-state-image-insufficient"
          className="p-5 rounded-2xl bg-amber-950/40 border-2 border-amber-600/80 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-amber-400 shrink-0" />
                <h3 className="text-base font-extrabold text-amber-300">
                  Image insufficient
                </h3>
              </div>
              <p className="text-xs text-amber-200/90 leading-relaxed">
                The intraoral photograph did not meet Sharp quality gate thresholds for clarity or contrast. AI inference was prevented to protect patient safety.
              </p>
            </div>
            <Badge variant="warning" size="md">
              Recapture Required
            </Badge>
          </div>

          {structuredFindings.qualityNotes && (
            <div className="p-3 rounded-xl bg-slate-900/90 border border-amber-800/60 text-xs text-slate-300 space-y-1">
              <span className="font-semibold text-amber-400 block">Reason for rejection:</span>
              <p>{structuredFindings.qualityNotes}</p>
            </div>
          )}

          {onRecapture && (
            <Button
              type="button"
              variant="accent"
              size="md"
              onClick={onRecapture}
              leftIcon={<RotateCcw className="w-4 h-4" />}
              className="min-h-[44px]"
            >
              One-Tap Image Recapture / మళ్ళీ ఫోటో తీయండి
            </Button>
          )}
        </div>
      )}

      {/* STATE 2: SUSPICIOUS_FOR_CLINICAL_REVIEW */}
      {state === 'SUSPICIOUS_FOR_CLINICAL_REVIEW' && (
        <div
          data-testid="ai-state-suspicious"
          className="p-5 rounded-2xl bg-red-950/40 border-2 border-red-500/80 space-y-4"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <AlertTriangle className="w-5 h-5 text-red-400 shrink-0" />
                <h3 className="text-base font-extrabold text-red-300">
                  Suspicious finding for clinical review
                </h3>
              </div>
              <p className="text-xs text-red-200/90 leading-relaxed">
                An oral mucosal feature requiring in-person clinical examination was detected. This finding is advisory only and does not establish a medical diagnosis.
              </p>
            </div>
            <Badge variant="danger" size="md">
              Clinical Review Priority
            </Badge>
          </div>

          {/* Morphological Observations */}
          <div className="space-y-2 text-xs">
            <span className="font-semibold text-slate-300 block">
              Observed Mucosal Features:
            </span>
            <div className="flex flex-wrap gap-2">
              {structuredFindings.morphology?.map((m, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-red-900/60 text-red-200 border border-red-700/60 font-mono text-[11px]"
                >
                  {m}
                </span>
              )) || (
                <span className="text-slate-400">
                  Keratinized mucosal plaque / mucosal alteration
                </span>
              )}
            </div>
          </div>
        </div>
      )}

      {/* STATE 3: NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL */}
      {state === 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL' && (
        <div
          data-testid="ai-state-no-suspicious"
          className="p-5 rounded-2xl bg-emerald-950/40 border-2 border-emerald-500/80 space-y-3"
        >
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                <h3 className="text-base font-extrabold text-emerald-300">
                  No suspicious finding identified by demonstration model
                </h3>
              </div>
              <p className="text-xs text-emerald-200/90 leading-relaxed">
                No high-risk oral mucosal lesions were detected by the demonstration algorithm. This does not rule out mucosal disease; physical examination by a healthcare provider remains essential.
              </p>
            </div>
            <Badge variant="success" size="md">
              Routine Observation
            </Badge>
          </div>
        </div>
      )}

      {/* 4. Localization Overlay / Heatmap Component */}
      {primaryImageSrc && (
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-300 uppercase tracking-wider">
              Mucosal Feature Localization:
            </span>
          </div>

          <LocalizationOverlay
            imageSrc={primaryImageSrc}
            localization={localization}
            siteTag={structuredFindings.mucosalSites?.[0] || 'oral_site'}
          />
        </div>
      )}
    </Card>
  );
};

export default AIResultPanel;
