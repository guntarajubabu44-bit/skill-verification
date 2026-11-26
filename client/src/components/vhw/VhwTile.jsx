import React, { useState } from 'react';
import { Volume2, VolumeX, Play, ArrowRight } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const VhwTile = ({
  title,
  titleTe,
  descTe,
  icon,
  to,
  badge = null,
  color = 'teal', // 'teal', 'orange', 'purple', 'slate'
  className = '',
}) => {
  const navigate = useNavigate();
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  const handleSpeak = (e) => {
    e.stopPropagation(); // prevent tile navigation

    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(`${titleTe}. ${descTe}`);
      utterance.lang = 'te-IN';
      utterance.rate = 0.9;
      utterance.onend = () => setIsPlayingAudio(false);
      utterance.onerror = () => setIsPlayingAudio(false);

      window.speechSynthesis.speak(utterance);
      setIsPlayingAudio(true);
    } else {
      setIsPlayingAudio(!isPlayingAudio);
    }
  };

  const colorStyles = {
    teal: 'border-brand-teal-200 bg-white hover:border-brand-teal hover:bg-brand-teal-50/30 text-brand-teal',
    orange: 'border-brand-orange-200 bg-white hover:border-brand-orange hover:bg-brand-orange-50/30 text-brand-orange',
    purple: 'border-purple-200 bg-white hover:border-purple-400 hover:bg-purple-50/30 text-purple-600',
    slate: 'border-slate-200 bg-white hover:border-slate-400 hover:bg-slate-50 text-slate-700',
  };

  const iconBgStyles = {
    teal: 'bg-brand-teal text-white shadow-md shadow-brand-teal/20',
    orange: 'bg-brand-orange text-white shadow-md shadow-brand-orange/20',
    purple: 'bg-purple-600 text-white shadow-md shadow-purple-600/20',
    slate: 'bg-slate-800 text-white shadow-md shadow-slate-800/20',
  };

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={() => navigate(to)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          navigate(to);
        }
      }}
      className={`rounded-3xl border-2 p-6 transition-all duration-200 cursor-pointer flex flex-col justify-between shadow-xs hover:shadow-md active:scale-[0.99] select-none min-h-[160px] ${
        colorStyles[color] || colorStyles.teal
      } ${className}`}
    >
      {/* Top Row: Icon + Badge + Listen Button */}
      <div className="flex items-start justify-between gap-3">
        <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${iconBgStyles[color]}`}>
          {icon}
        </div>

        <div className="flex items-center gap-1.5">
          {badge !== null && badge !== undefined && (
            <span className="px-2.5 py-1 rounded-full bg-brand-orange text-white text-xs font-bold font-mono shadow-xs">
              {badge}
            </span>
          )}

          {/* Web Speech API Listen Button */}
          <button
            type="button"
            onClick={handleSpeak}
            className={`p-2 rounded-xl border text-xs flex items-center gap-1 min-h-[44px] min-w-[44px] justify-center transition-colors ${
              isPlayingAudio
                ? 'bg-brand-teal text-white border-brand-teal animate-pulse'
                : 'bg-slate-100 hover:bg-slate-200 text-slate-700 border-slate-200'
            }`}
            title="Listen in Telugu / తెలుగులో వినండి"
            aria-label={`Listen explanation for ${title}`}
          >
            <Volume2 className="w-4 h-4 shrink-0" />
            <span className="font-telugu text-[11px] hidden sm:inline">వినండి</span>
          </button>
        </div>
      </div>

      {/* Title & Telugu Guidance */}
      <div className="mt-4 space-y-1">
        <h3 className="font-extrabold text-lg text-slate-900 tracking-tight leading-snug">
          {title}
        </h3>
        <div className="text-sm font-bold text-brand-teal-800 font-telugu">
          {titleTe}
        </div>
        <p className="text-xs text-slate-600 font-telugu leading-relaxed pt-1">
          {descTe}
        </p>
      </div>

      {/* Bottom Action Hint */}
      <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs font-semibold text-slate-500">
        <span>Open Portal / ప్రవేశించండి</span>
        <ArrowRight className="w-4 h-4 text-brand-teal" />
      </div>
    </div>
  );
};

export default VhwTile;
