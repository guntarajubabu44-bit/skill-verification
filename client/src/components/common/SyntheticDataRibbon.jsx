import React, { useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { FlaskConical, Users, ShieldAlert, X } from 'lucide-react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';

export const SyntheticDataRibbon = () => {
  const { language } = useLanguage();
  const { user, isAuthenticated } = useAuth();
  const location = useLocation();
  const [dismissed, setDismissed] = useState(
    () => localStorage.getItem('hide_demo_ribbon') === 'true'
  );

  if (dismissed) return null;

  const handleDismiss = () => {
    localStorage.setItem('hide_demo_ribbon', 'true');
    setDismissed(true);
  };

  return (
    <div
      role="region"
      aria-label="Demo Mode and Synthetic Data Ribbon"
      data-testid="synthetic-data-ribbon"
      className="bg-amber-500 text-slate-950 px-3 py-1.5 text-xs font-semibold flex flex-wrap items-center justify-between gap-2 border-b border-amber-600 shadow-2xs z-30"
    >
      <div className="flex items-center gap-2">
        <FlaskConical className="w-4 h-4 shrink-0 text-slate-950" />
        <span>
          <strong className="tracking-wide">
            {language === 'te' ? 'మూల్యాంకన డెమో మోడ్:' : 'EVALUATOR DEMO MODE:'}
          </strong>{' '}
          {language === 'te'
            ? 'అన్ని రికార్డులు కృత్రిమమైనవి (సింథటిక్). క్లినికల్ నిర్ధారణకు వాడరాదు.'
            : 'All data is synthetic & anonymized. NOT FOR CLINICAL USE. Does not claim clinical approval.'}
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        {isAuthenticated && user && (
          <span className="bg-amber-600/30 px-2 py-0.5 rounded text-[11px] font-mono border border-amber-600/50">
            Active: <strong>{user.role}</strong> ({user.fullName || user.email})
          </span>
        )}

        <Link
          to="/demo"
          data-testid="ribbon-role-switcher-link"
          className="inline-flex items-center gap-1 bg-slate-950 text-white hover:bg-slate-850 px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wide transition-all shadow-2xs min-h-[28px]"
        >
          <Users className="w-3.5 h-3.5" />
          <span>{language === 'te' ? 'రోల్ స్విచ్చర్ / డెమో' : 'Role Switcher / Demo'}</span>
        </Link>

        <button
          type="button"
          onClick={handleDismiss}
          className="p-1 hover:bg-amber-600/40 rounded text-slate-950 transition-colors ml-1 focus:outline-none focus:ring-1 focus:ring-slate-900"
          title={language === 'te' ? 'బ్యానర్‌ను దాచు' : 'Dismiss Banner'}
          aria-label={language === 'te' ? 'బ్యానర్‌ను దాచు' : 'Dismiss Banner'}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
};

export default SyntheticDataRibbon;
