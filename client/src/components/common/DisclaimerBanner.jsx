import React, { useState } from 'react';
import { AlertCircle, ShieldAlert, X, CheckCircle2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';

export const DisclaimerBanner = ({
  variant = 'clinical', // 'clinical', 'demo', 'ai'
  className = '',
}) => {
  const { t } = useTranslation();
  const [isDismissed, setIsDismissed] = useState(
    () => typeof window !== 'undefined' && localStorage.getItem('hide_demo_banner') === 'true'
  );

  const handleDismiss = () => {
    if (typeof window !== 'undefined') {
      localStorage.setItem('hide_demo_banner', 'true');
    }
    setIsDismissed(true);
  };

  if (variant === 'demo') {
    if (isDismissed) return null;

    return (
      <div
        role="note"
        className={`bg-amber-500/10 border-l-4 border-amber-500 p-3 text-amber-900 text-xs sm:text-sm flex items-center justify-between gap-2.5 font-medium ${className}`}
      >
        <div className="flex items-center gap-2.5">
          <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
          <div>
            <span className="font-bold tracking-wide uppercase mr-1">[DEMO MODE / SYNTHETIC DATA]:</span>
            <span>{t('disclaimers.demo')}</span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleDismiss}
          className="text-amber-800 hover:text-amber-950 p-1 rounded-md hover:bg-amber-200/50 transition-colors shrink-0 min-h-[44px] min-w-[44px] flex items-center justify-center"
          title="Dismiss notice"
          aria-label="Dismiss demo notice"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    );
  }

  if (variant === 'ai') {
    return (
      <div
        role="alert"
        className={`bg-indigo-50 border-2 border-indigo-200 rounded-xl p-3 text-indigo-950 text-xs sm:text-sm flex items-start gap-2.5 ${className}`}
      >
        <ShieldAlert className="w-5 h-5 text-indigo-600 shrink-0 mt-0.5" aria-hidden="true" />
        <div>
          <div className="font-bold text-indigo-900 uppercase tracking-wide">
            NOT FOR CLINICAL USE — AI ADVISORY ONLY
          </div>
          <p className="text-indigo-800 text-xs mt-0.5">{t('disclaimers.aiAdvisory')}</p>
        </div>
      </div>
    );
  }

  return (
    <div
      role="banner"
      className={`bg-slate-900 text-slate-100 px-4 py-2 text-xs sm:text-sm flex items-center justify-center gap-2 text-center border-b border-slate-800 ${className}`}
    >
      <ShieldAlert className="w-4 h-4 text-amber-400 shrink-0" aria-hidden="true" />
      <span>
        <strong className="text-amber-300 mr-1">INVESTIGATIONAL PROTOTYPE:</strong>
        {t('disclaimers.clinical')}
      </span>
    </div>
  );
};

export default DisclaimerBanner;
