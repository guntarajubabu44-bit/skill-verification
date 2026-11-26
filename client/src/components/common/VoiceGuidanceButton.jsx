import React from 'react';
import { Volume2, VolumeX } from 'lucide-react';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';

export const VoiceGuidanceButton = ({
  textTe,
  textEn,
  className = '',
  size = 'md',
  label = '',
}) => {
  const { speak, stopSpeaking, isSpeaking, voiceGuidanceEnabled } = useAccessibility();
  const { language } = useLanguage();

  if (!voiceGuidanceEnabled) return null;

  const handleClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (isSpeaking) {
      stopSpeaking();
    } else {
      speak(textTe, textEn);
    }
  };

  const buttonTitle =
    language === 'te'
      ? 'వాయిస్ గైడెన్స్ వినండి (ఆడియో వివరణ)'
      : 'Listen to voice guidance (Audio narration)';

  const sizeClasses =
    size === 'sm'
      ? 'w-9 h-9 min-h-[36px] min-w-[36px] text-xs'
      : size === 'lg'
      ? 'w-12 h-12 min-h-[48px] min-w-[48px] text-base'
      : 'w-11 h-11 min-h-[44px] min-w-[44px] text-sm';

  return (
    <button
      type="button"
      onClick={handleClick}
      aria-label={label || buttonTitle}
      title={buttonTitle}
      data-testid="voice-guidance-btn"
      className={`inline-flex items-center justify-center rounded-xl border transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-brand-teal focus:ring-offset-2 ${
        isSpeaking
          ? 'bg-amber-500 text-white border-amber-600 animate-pulse shadow-md'
          : 'bg-white text-brand-teal border-brand-teal/30 hover:bg-brand-teal-50 hover:border-brand-teal shadow-2xs'
      } ${sizeClasses} ${className}`}
    >
      {isSpeaking ? (
        <VolumeX className="w-5 h-5 text-current" />
      ) : (
        <Volume2 className="w-5 h-5 text-current" />
      )}
      {label && <span className="ml-2 font-medium">{label}</span>}
    </button>
  );
};

export default VoiceGuidanceButton;
