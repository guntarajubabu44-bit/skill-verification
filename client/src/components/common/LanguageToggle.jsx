import React from 'react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { Languages } from 'lucide-react';

export const LanguageToggle = ({ className = '', compact = false }) => {
  const { language, toggleLanguage } = useLanguage();

  return (
    <button
      type="button"
      onClick={toggleLanguage}
      className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full border border-slate-300 bg-white/90 hover:bg-slate-50 active:bg-slate-100 text-slate-700 text-sm font-medium transition-all shadow-xs min-h-[44px] min-w-[44px] focus:outline-none focus:ring-2 focus:ring-brand-teal focus:border-brand-teal ${className}`}
      aria-label={`Switch language. Current language is ${
        language === 'te' ? 'Telugu' : 'English'
      }`}
      title={language === 'te' ? 'Switch to English' : 'తెలుగులోకి మార్చండి'}
    >
      <Languages className="w-4 h-4 text-brand-teal shrink-0" aria-hidden="true" />
      <span className={`font-semibold ${compact ? 'hidden sm:inline' : ''}`}>
        {language === 'te' ? 'తెలుగు' : 'English'}
      </span>
      <span className={`text-xs text-slate-400 font-mono ${compact ? 'hidden sm:inline' : ''}`}>
        ({language === 'te' ? 'EN' : 'తె'})
      </span>
    </button>
  );
};

export default LanguageToggle;
