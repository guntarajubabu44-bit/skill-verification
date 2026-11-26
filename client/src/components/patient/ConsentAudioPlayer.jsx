import React, { useState, useEffect, useRef } from 'react';
import { Volume2, VolumeX, Play, Pause, RotateCcw } from 'lucide-react';
import Button from '../common/Button.jsx';

export const ConsentAudioPlayer = ({
  textToRead,
  language = 'te',
  className = '',
}) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [isSupported, setIsSupported] = useState(true);
  const synthRef = useRef(null);
  const utteranceRef = useRef(null);

  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      synthRef.current = window.speechSynthesis;
    } else {
      setIsSupported(false);
    }

    return () => {
      if (synthRef.current && synthRef.current.speaking) {
        synthRef.current.cancel();
      }
    };
  }, []);

  const handleTogglePlay = () => {
    if (!synthRef.current) {
      // Simulation mode for environments without SpeechSynthesis (e.g. testing)
      setIsPlaying(!isPlaying);
      return;
    }

    if (isPlaying) {
      synthRef.current.cancel();
      setIsPlaying(false);
    } else {
      synthRef.current.cancel(); // Clear any queued utterances

      const utterance = new SpeechSynthesisUtterance(textToRead);
      utterance.lang = language === 'te' ? 'te-IN' : 'en-IN';
      utterance.rate = 0.9; // Slightly slower for clear rural comprehension

      utterance.onend = () => setIsPlaying(false);
      utterance.onerror = () => setIsPlaying(false);

      utteranceRef.current = utterance;
      synthRef.current.speak(utterance);
      setIsPlaying(true);
    }
  };

  const handleReset = () => {
    if (synthRef.current) {
      synthRef.current.cancel();
    }
    setIsPlaying(false);
  };

  return (
    <div
      className={`p-4 rounded-2xl bg-brand-teal-50/80 border border-brand-teal-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 ${className}`}
    >
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl bg-brand-teal text-white flex items-center justify-center shrink-0 shadow-sm shadow-brand-teal/20">
          <Volume2 className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-xs sm:text-sm text-brand-teal-900 block">
            {language === 'te' ? 'ఆడియో సమ్మతి వివరణ' : 'Audio Consent Read-out'}
          </span>
          <span className="text-xs text-brand-teal-700 block">
            {language === 'te'
              ? 'నిరక్షరాస్యులైన రోగుల కోసం స్పష్టమైన ఆడియో వివరణ'
              : 'Listen to the consent terms read aloud for rural low-literacy patients'}
          </span>
        </div>
      </div>

      <div className="flex items-center gap-2 self-end sm:self-auto">
        {isPlaying && (
          <div className="flex items-center gap-1 mr-2 px-2 py-1 bg-white rounded-lg border border-brand-teal-200">
            <span className="w-1 h-3 bg-brand-teal animate-pulse" />
            <span className="w-1 h-5 bg-brand-teal animate-pulse delay-75" />
            <span className="w-1 h-2 bg-brand-teal animate-pulse delay-150" />
            <span className="w-1 h-4 bg-brand-teal animate-pulse delay-100" />
            <span className="text-[10px] font-mono text-brand-teal-800 ml-1">Playing</span>
          </div>
        )}

        <Button
          type="button"
          variant={isPlaying ? 'accent' : 'primary'}
          size="sm"
          onClick={handleTogglePlay}
          leftIcon={isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
          className="min-h-[44px]"
        >
          {isPlaying
            ? language === 'te'
              ? 'ఆపు (Pause)'
              : 'Pause Audio'
            : language === 'te'
            ? 'వినండి (Listen)'
            : 'Listen to Consent'}
        </Button>

        {isPlaying && (
          <button
            type="button"
            onClick={handleReset}
            className="p-2 rounded-xl text-slate-500 hover:bg-white border border-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Reset Audio"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
};

export default ConsentAudioPlayer;
