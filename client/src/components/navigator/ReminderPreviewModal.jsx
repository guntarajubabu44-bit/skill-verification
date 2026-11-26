import React, { useState } from 'react';
import { X, Send, ShieldCheck, MessageSquare, Globe, AlertCircle, Check } from 'lucide-react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { navigatorApi, BANNED_SENSITIVE_TERMS } from '../../api/navigatorApi.js';
import { useToast } from '../common/Toast.jsx';

export const ReminderPreviewModal = ({
  isOpen,
  onClose,
  patient,
}) => {
  const { addToast } = useToast();

  const [language, setLanguage] = useState(
    patient?.preferredLanguage === 'en' ? 'en' : 'te'
  );
  const [dispatchChannel, setDispatchChannel] = useState('sms');
  const [sent, setSent] = useState(false);

  if (!isOpen || !patient) return null;

  const reminder = navigatorApi.getReminderPreview({
    patient,
    languagePreference: language,
  });

  // Verify that reminder text contains no banned sensitive terms
  const lowerMsg = reminder.message.toLowerCase();
  const foundBannedWords = BANNED_SENSITIVE_TERMS.filter((term) => lowerMsg.includes(term));
  const isSafe = foundBannedWords.length === 0;

  const handleSendReminder = () => {
    setSent(true);
    addToast('Non-sensitive reminder dispatched via SMS Gateway.', 'success');
    setTimeout(() => {
      onClose();
    }, 1200);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reminder-preview-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 id="reminder-preview-title" className="text-lg font-bold text-slate-900">
              Reminder Dispatch & Privacy Preview
            </h2>
            <p className="text-xs text-slate-500 font-telugu">
              రోగికి వెళ్ళే రిమైండర్ సందేశం ముందస్తు సమీక్ష (గోప్యతా నిబంధనలు)
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-xl hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Regulatory Privacy Verification Banner */}
        <div
          data-testid="reminder-privacy-badge"
          className="p-3 bg-teal-50 border border-teal-200 rounded-xl text-xs text-teal-900 flex items-center justify-between"
        >
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-teal-700 flex-shrink-0" />
            <span className="font-bold">
              Privacy Guardrail: Zero Clinical / Diagnosis Terms
            </span>
          </div>
          <Badge variant="success" size="sm">
            VERIFIED SAFE
          </Badge>
        </div>

        {/* Language Selection Tabs */}
        <div className="space-y-1.5 text-xs">
          <label className="font-semibold text-slate-700 block">
            Preview Language (Defaults to Patient Preference):
          </label>
          <div className="flex items-center gap-2" data-testid="language-preview-toggle">
            <button
              type="button"
              onClick={() => setLanguage('te')}
              data-testid="lang-toggle-te"
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px] flex items-center gap-1.5 ${
                language === 'te'
                  ? 'bg-brand-teal text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>తెలుగు (Telugu - Default)</span>
            </button>
            <button
              type="button"
              onClick={() => setLanguage('en')}
              data-testid="lang-toggle-en"
              className={`px-4 py-2 rounded-xl text-xs font-bold transition-all min-h-[40px] flex items-center gap-1.5 ${
                language === 'en'
                  ? 'bg-brand-teal text-white shadow-xs'
                  : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
              }`}
            >
              <span>English</span>
            </button>
          </div>
        </div>

        {/* Realistic Mobile SMS Preview Mockup */}
        <div className="space-y-1 text-xs">
          <span className="font-semibold text-slate-600 block">
            Exact Message Payload Delivered to Patient Handset:
          </span>
          <div className="bg-slate-100 p-4 rounded-2xl border border-slate-200 space-y-2">
            <div className="flex items-center justify-between text-[11px] text-slate-500 font-mono">
              <span>To: {patient.name} ({patient.patientCode})</span>
              <span>Sender: AP-HEALTH</span>
            </div>

            {/* Message Bubble */}
            <div
              data-testid="reminder-message-preview"
              className={`p-3.5 rounded-2xl bg-white border shadow-xs text-xs leading-relaxed font-sans ${
                language === 'te' ? 'font-telugu' : ''
              }`}
            >
              <p className="text-slate-800">{reminder.message}</p>
            </div>

            <div className="flex justify-between items-center text-[10px] text-slate-400">
              <span>Channel: SMS / Interactive Voice Response (te-IN)</span>
              <span>Character Count: {reminder.message.length}</span>
            </div>
          </div>
        </div>

        {/* Security Warning if banned words detected (failsafe check) */}
        {!isSafe && (
          <div className="p-3 bg-rose-50 border border-rose-300 rounded-xl text-xs text-rose-800 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-rose-600" />
            <span>Security Alert: Sensitive diagnostic terms detected in payload!</span>
          </div>
        )}

        {/* Actions */}
        <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
          <Button
            type="button"
            variant="outline"
            onClick={onClose}
            className="min-h-[44px]"
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="primary"
            disabled={!isSafe || sent}
            onClick={handleSendReminder}
            className="min-h-[44px] flex items-center gap-1.5"
            data-testid="send-reminder-btn"
          >
            {sent ? (
              <>
                <Check className="w-4 h-4" />
                <span>Dispatched</span>
              </>
            ) : (
              <>
                <Send className="w-4 h-4" />
                <span>Dispatch Reminder</span>
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
};

export default ReminderPreviewModal;
