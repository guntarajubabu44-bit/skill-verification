import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useLanguage } from './LanguageContext.jsx';

const AccessibilityContext = createContext({
  textSize: 'normal',
  setTextSize: () => {},
  highContrast: false,
  setHighContrast: () => {},
  voiceGuidanceEnabled: true,
  setVoiceGuidanceEnabled: () => {},
  speak: () => {},
  stopSpeaking: () => {},
  isSpeaking: false,
});

export const AccessibilityProvider = ({ children }) => {
  const { language } = useLanguage();

  const [textSize, setTextSizeState] = useState(() => {
    return localStorage.getItem('aarogya_text_size') || 'normal';
  });

  const [highContrast, setHighContrastState] = useState(() => {
    return localStorage.getItem('aarogya_high_contrast') === 'true';
  });

  const [voiceGuidanceEnabled, setVoiceGuidanceState] = useState(() => {
    const saved = localStorage.getItem('aarogya_voice_guidance');
    return saved !== null ? saved === 'true' : true;
  });

  const [isSpeaking, setIsSpeaking] = useState(false);

  const setTextSize = (size) => {
    setTextSizeState(size);
    localStorage.setItem('aarogya_text_size', size);
    applyTextSize(size);
  };

  const setHighContrast = (enabled) => {
    setHighContrastState(enabled);
    localStorage.setItem('aarogya_high_contrast', String(enabled));
    applyHighContrast(enabled);
  };

  const setVoiceGuidanceEnabled = (enabled) => {
    setVoiceGuidanceState(enabled);
    localStorage.setItem('aarogya_voice_guidance', String(enabled));
    if (!enabled && typeof window !== 'undefined' && window.speechSynthesis) {
      window.speechSynthesis.cancel();
      setIsSpeaking(false);
    }
  };

  const applyTextSize = (size) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    root.classList.remove('text-size-normal', 'text-size-large', 'text-size-xlarge');
    if (size === 'large') {
      root.classList.add('text-size-large');
      root.style.fontSize = '18px';
    } else if (size === 'xlarge') {
      root.classList.add('text-size-xlarge');
      root.style.fontSize = '20px';
    } else {
      root.classList.add('text-size-normal');
      root.style.fontSize = '16px';
    }
  };

  const applyHighContrast = (enabled) => {
    if (typeof document === 'undefined') return;
    const root = document.documentElement;
    if (enabled) {
      root.classList.add('high-contrast');
    } else {
      root.classList.remove('high-contrast');
    }
  };

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && window.speechSynthesis) {
      try {
        window.speechSynthesis.cancel();
      } catch (err) {
        // ignore synthesis errors
      }
    }
    setIsSpeaking(false);
  }, []);

  const speak = useCallback(
    (textTe, textEn) => {
      if (!voiceGuidanceEnabled) return;
      if (typeof window === 'undefined' || !window.speechSynthesis) return;

      try {
        window.speechSynthesis.cancel();
        const textToSpeak = language === 'te' ? textTe || textEn : textEn || textTe;
        if (!textToSpeak) return;

        const utterance = new window.SpeechSynthesisUtterance(textToSpeak);
        utterance.lang = language === 'te' ? 'te-IN' : 'en-IN';
        utterance.rate = 0.9; // Slightly slower for clear rural/tribal comprehension

        utterance.onstart = () => setIsSpeaking(true);
        utterance.onend = () => setIsSpeaking(false);
        utterance.onerror = () => setIsSpeaking(false);

        window.speechSynthesis.speak(utterance);
      } catch (e) {
        setIsSpeaking(false);
      }
    },
    [language, voiceGuidanceEnabled]
  );

  useEffect(() => {
    applyTextSize(textSize);
    applyHighContrast(highContrast);
  }, [textSize, highContrast]);

  return (
    <AccessibilityContext.Provider
      value={{
        textSize,
        setTextSize,
        highContrast,
        setHighContrast,
        voiceGuidanceEnabled,
        setVoiceGuidanceEnabled,
        speak,
        stopSpeaking,
        isSpeaking,
      }}
    >
      {children}
    </AccessibilityContext.Provider>
  );
};

export const useAccessibility = () => useContext(AccessibilityContext);
