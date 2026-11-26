import React from 'react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAccessibility } from '../../context/AccessibilityContext.jsx';
import Card from '../../components/common/Card.jsx';
import LanguageToggle from '../../components/common/LanguageToggle.jsx';
import VoiceGuidanceButton from '../../components/common/VoiceGuidanceButton.jsx';
import { Globe, Eye, Volume2, Type, Check, Sparkles } from 'lucide-react';

export const SettingsPage = () => {
  const { language, setLanguage } = useLanguage();
  const {
    textSize,
    setTextSize,
    highContrast,
    setHighContrast,
    voiceGuidanceEnabled,
    setVoiceGuidanceEnabled,
  } = useAccessibility();

  const textSizeOptions = [
    {
      id: 'normal',
      labelEn: 'Normal (100%)',
      labelTe: 'సాధారణం (100%)',
      descEn: 'Default standard typography',
      descTe: 'ప్రామాణిక అక్షర పరిమాణం',
    },
    {
      id: 'large',
      labelEn: 'Large (125%)',
      labelTe: 'పెద్దది (125%)',
      descEn: 'Enhanced readability on tablets',
      descTe: 'టాబ్లెట్ స్క్రీన్లపై సులభంగా చదవడానికి',
    },
    {
      id: 'xlarge',
      labelEn: 'Extra Large (150%)',
      labelTe: 'చాలా పెద్దది (150%)',
      descEn: 'Maximum visibility for low-vision users',
      descTe: 'దృష్టి లోపం ఉన్నవారికి స్పష్టమైన దృశ్యరూపం',
    },
  ];

  return (
    <div className="max-w-4xl mx-auto px-4 py-10 space-y-6">
      {/* Title & Voice Guidance Demo */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 tracking-tight">
            {language === 'te' ? 'యాప్ సెట్టింగ్‌లు & యాక్సెసిబిలిటీ' : 'Application Settings & Accessibility'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            {language === 'te'
              ? 'భాష, అక్షర పరిమాణం, అధిక కాంట్రాస్ట్ మరియు వాయిస్ సహాయాన్ని అనుకూలీకరించండి.'
              : 'Customize language, text sizing, high-contrast display, and audio voice guidance.'}
          </p>
        </div>
        <VoiceGuidanceButton
          textTe="యాప్ సెట్టింగుల పేజీ. ఇక్కడ మీరు భాష, అక్షరాల పరిమాణం, మరియు వాయిస్ సహాయాన్ని మార్చుకోవచ్చు."
          textEn="Application settings page. Here you can configure language, font sizing, high contrast, and voice guidance preferences."
          label={language === 'te' ? 'పేజీ సహాయం వినండి' : 'Page Audio Guide'}
        />
      </div>

      <Card className="divide-y divide-slate-100 p-6 sm:p-8 space-y-6">
        {/* 1. Language Preference */}
        <div className="pb-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-brand-teal/10 text-brand-teal">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {language === 'te' ? 'భాషా ప్రాధాన్యత / Interface Language' : 'Interface Language / భాష'}
              </h2>
              <p className="text-xs text-slate-500">
                {language === 'te'
                  ? 'తెలుగు లేదా ఆంగ్లంలో యాప్ ఇంటర్‌ఫేస్‌ను ఎంచుకోండి'
                  : 'Select your preferred language for navigation, medical forms, and instructions'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            <button
              type="button"
              onClick={() => setLanguage('te')}
              data-testid="lang-option-te"
              className={`p-4 rounded-xl border text-left transition-all min-h-[44px] flex items-center justify-between ${
                language === 'te'
                  ? 'border-brand-teal bg-brand-teal-50/50 shadow-2xs ring-2 ring-brand-teal'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="font-bold text-slate-900">తెలుగు (Telugu)</div>
                <div className="text-xs text-slate-500 mt-0.5">ఆంధ్రప్రదేశ్ అధికారిక & గిరిజన ప్రాంత భాష</div>
              </div>
              {language === 'te' && (
                <div className="w-6 h-6 rounded-full bg-brand-teal text-white flex items-center justify-center">
                  <Check className="w-4 h-4" />
                </div>
              )}
            </button>

            <button
              type="button"
              onClick={() => setLanguage('en')}
              data-testid="lang-option-en"
              className={`p-4 rounded-xl border text-left transition-all min-h-[44px] flex items-center justify-between ${
                language === 'en'
                  ? 'border-brand-teal bg-brand-teal-50/50 shadow-2xs ring-2 ring-brand-teal'
                  : 'border-slate-200 hover:border-slate-300 bg-white'
              }`}
            >
              <div>
                <div className="font-bold text-slate-900">English</div>
                <div className="text-xs text-slate-500 mt-0.5">Standard clinical documentation language</div>
              </div>
              {language === 'en' && (
                <div className="w-6 h-6 rounded-full bg-brand-teal text-white flex items-center justify-center">
                  <Check className="w-4 h-4" />
                </div>
              )}
            </button>
          </div>
        </div>

        {/* 2. Text Sizing */}
        <div className="py-6 space-y-4">
          <div className="flex items-center gap-3">
            <div className="p-2.5 rounded-xl bg-brand-orange/10 text-brand-orange">
              <Type className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {language === 'te' ? 'అక్షర పరిమాణం / Text Sizing' : 'Text Sizing / అక్షర పరిమాణం'}
              </h2>
              <p className="text-xs text-slate-500">
                {language === 'te'
                  ? 'సులభమైన పఠనం కోసం మొత్తం అనువర్తనంలో అక్షరాల పరిమాణాన్ని సర్దుబాటు చేయండి'
                  : 'Adjust font scaling across all screens, clinical forms, and tables'}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
            {textSizeOptions.map((opt) => {
              const isSelected = textSize === opt.id;
              return (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setTextSize(opt.id)}
                  data-testid={`text-size-${opt.id}`}
                  className={`p-4 rounded-xl border text-left transition-all min-h-[44px] flex flex-col justify-between ${
                    isSelected
                      ? 'border-brand-teal bg-brand-teal-50/50 ring-2 ring-brand-teal shadow-2xs'
                      : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between w-full mb-1">
                    <span className="font-bold text-slate-900 text-sm">
                      {language === 'te' ? opt.labelTe : opt.labelEn}
                    </span>
                    {isSelected && <Check className="w-4 h-4 text-brand-teal" />}
                  </div>
                  <span className="text-[11px] text-slate-500">
                    {language === 'te' ? opt.descTe : opt.descEn}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* 3. Voice Guidance Toggle */}
        <div className="py-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-blue-50 text-blue-700 shrink-0 mt-0.5">
                <Volume2 className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {language === 'te' ? 'వాయిస్ గైడెన్స్ (ఆడియో సహాయం)' : 'Voice Guidance & Audio Narration'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'te'
                    ? 'తక్కువ అక్షరాస్యత కలిగిన గిరిజన పౌరులు మరియు ఆశా కార్యకర్తల కోసం తెలుగు/ఇంగ్లీష్ మాట్లాడే సహాయం.'
                    : 'Provides synthesized spoken audio assistance in Telugu (te-IN) and English (en-IN) for low-literacy users.'}
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer min-h-[44px] min-w-[52px]">
              <input
                type="checkbox"
                checked={voiceGuidanceEnabled}
                onChange={(e) => setVoiceGuidanceEnabled(e.target.checked)}
                className="sr-only peer"
                data-testid="toggle-voice-guidance"
                aria-label="Toggle voice guidance"
              />
              <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-teal rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[12px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-teal"></div>
            </label>
          </div>
        </div>

        {/* 4. High Contrast Mode Toggle */}
        <div className="pt-6 space-y-4">
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="p-2.5 rounded-xl bg-purple-50 text-purple-700 shrink-0 mt-0.5">
                <Eye className="w-5 h-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  {language === 'te' ? 'హై-కాంట్రాస్ట్ మోడ్' : 'High Contrast Mode'}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5">
                  {language === 'te'
                    ? 'ఎండలో లేదా క్షేత్రస్థాయిలో టాబ్లెట్ దృశ్యతను పెంచడానికి అధిక కాంట్రాస్ట్ మరియు సరిహద్దులను సక్రియం చేస్తుంది.'
                    : 'Increases text contrast and enhances border clarity for outdoor tablet visibility in direct sunlight.'}
                </p>
              </div>
            </div>

            <label className="relative inline-flex items-center cursor-pointer min-h-[44px] min-w-[52px]">
              <input
                type="checkbox"
                checked={highContrast}
                onChange={(e) => setHighContrast(e.target.checked)}
                className="sr-only peer"
                data-testid="toggle-high-contrast"
                aria-label="Toggle high contrast"
              />
              <div className="w-12 h-6 bg-slate-200 peer-focus:outline-none peer-focus:ring-2 peer-focus:ring-brand-teal rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[12px] after:left-[4px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-brand-teal"></div>
            </label>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default SettingsPage;
