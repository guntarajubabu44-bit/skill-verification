import React from 'react';
import { Clock, ShieldAlert, LogOut, RefreshCw } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import Button from '../common/Button.jsx';

export const SessionTimeoutModal = ({
  isOpen = false,
  secondsRemaining = 120,
  onExtend,
  onLogout,
}) => {
  const { language } = useLanguage();

  if (!isOpen) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="session-timeout-title"
      data-testid="session-timeout-modal"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200"
    >
      <div className="bg-white rounded-2xl shadow-2xl border border-amber-200 max-w-md w-full p-6 space-y-5 animate-in zoom-in-95 duration-200">
        <div className="flex items-center gap-3 text-amber-600">
          <div className="p-3 bg-amber-50 rounded-xl">
            <ShieldAlert className="w-7 h-7 text-amber-600" />
          </div>
          <div>
            <h2 id="session-timeout-title" className="text-lg font-bold text-slate-900">
              {language === 'te' ? 'సెషన్ గడువు ముగియబోతోంది' : 'Session Expiring Soon'}
            </h2>
            <p className="text-xs text-slate-500 font-medium">
              {language === 'te' ? 'భద్రతా ముగింపు హెచ్చరిక' : 'Inactivity Security Timeout'}
            </p>
          </div>
        </div>

        <div className="bg-amber-50/70 border border-amber-200/60 rounded-xl p-4 flex items-center gap-3">
          <Clock className="w-8 h-8 text-amber-600 shrink-0 animate-pulse" />
          <div>
            <div className="text-2xl font-black text-amber-700 tracking-tight" data-testid="countdown-seconds">
              {secondsRemaining}s
            </div>
            <p className="text-xs text-amber-900 mt-0.5">
              {language === 'te'
                ? `నిష్క్రియాత్మకత కారణంగా మీ సెషన్ ${secondsRemaining} సెకన్లలో ముగుస్తుంది.`
                : `Your session will automatically expire in ${secondsRemaining} seconds due to inactivity.`}
            </p>
          </div>
        </div>

        <p className="text-xs text-slate-600 leading-relaxed">
          {language === 'te'
            ? 'రోగి ఆరోగ్య సమాచార గోప్యతను కాపాడటానికి నిష్క్రియ సెషన్‌లు స్వయంచాలకంగా ముగించబడతాయి. పనిని కొనసాగించడానికి "సెషన్‌ను పొడిగించండి" క్లిక్ చేయండి.'
            : 'To protect sensitive health records, inactive sessions are automatically logged out. Click "Extend Session" to continue working.'}
        </p>

        <div className="flex flex-col sm:flex-row gap-3 pt-2">
          <Button
            variant="secondary"
            onClick={onLogout}
            className="flex-1 min-h-[44px] justify-center text-slate-700 hover:text-red-700 hover:bg-red-50 border-slate-200"
            data-testid="timeout-logout-btn"
          >
            <LogOut className="w-4 h-4 mr-1.5" />
            <span>{language === 'te' ? 'ఇప్పుడు లాగౌట్ అవ్వండి' : 'Logout Now'}</span>
          </Button>

          <Button
            variant="primary"
            onClick={onExtend}
            className="flex-1 min-h-[44px] justify-center bg-brand-teal hover:bg-brand-teal-700 text-white font-semibold"
            data-testid="timeout-extend-btn"
          >
            <RefreshCw className="w-4 h-4 mr-1.5" />
            <span>{language === 'te' ? 'సెషన్‌ను పొడిగించండి' : 'Extend Session'}</span>
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SessionTimeoutModal;
