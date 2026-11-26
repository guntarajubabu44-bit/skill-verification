import React from 'react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  User,
  UserPlus,
  FileText,
  UploadCloud,
  Sparkles,
  History,
  CalendarPlus,
  Share2,
  Video,
  Clock,
  QrCode,
  ShieldCheck,
} from 'lucide-react';

export const PatientSidebar = ({ activeSection = 'records', onSelectSection }) => {
  const { language } = useLanguage();
  const isTe = language === 'te';

  const menuItems = [
    {
      id: 'profile',
      label: 'Patient Profile',
      labelTe: 'రోగి ప్రొఫైల్',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'register_patient',
      label: 'New Patient Registration',
      labelTe: 'నూతన రోగి నమోదు',
      icon: <UserPlus className="w-4 h-4 text-orange-500" />,
    },
    {
      id: 'records',
      label: 'My Health Records',
      labelTe: 'నా ఆరోగ్య రికార్డులు',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      id: 'upload',
      label: 'Upload Medical Reports',
      labelTe: 'వైద్య నివేదికల అప్‌లోడ్',
      icon: <UploadCloud className="w-4 h-4" />,
    },
    {
      id: 'screening',
      label: 'AI Oral Screening',
      labelTe: 'AI నోటి క్యాన్సర్ స్క్రీనింగ్',
      icon: <Sparkles className="w-4 h-4 text-teal-600" />,
    },
    {
      id: 'history',
      label: 'Screening History',
      labelTe: 'స్క్రీనింగ్ చరిత్ర',
      icon: <History className="w-4 h-4" />,
    },
    {
      id: 'book',
      label: 'Book Consultation',
      labelTe: 'డాక్టర్ సంప్రదింపు బుకింగ్',
      icon: <CalendarPlus className="w-4 h-4" />,
    },
    {
      id: 'share',
      label: 'Share Reports with Doctor',
      labelTe: 'డాక్టర్‌తో నివేదికలు పంచుకోండి',
      icon: <Share2 className="w-4 h-4 text-blue-600" />,
    },
    {
      id: 'telemedicine',
      label: 'Video Consultation',
      labelTe: 'వీడియో సంప్రదింపు',
      icon: <Video className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'followups',
      label: 'Follow-up Records',
      labelTe: 'ఫాలో-అప్ రికార్డులు',
      icon: <Clock className="w-4 h-4" />,
    },
    {
      id: 'card',
      label: 'Health Card & QR Code',
      labelTe: 'ఆరోగ్య కార్డ్ & QR కోడ్',
      icon: <QrCode className="w-4 h-4 text-purple-600" />,
    },
  ];

  return (
    <nav className="space-y-1.5" aria-label="Patient Dashboard Navigation">
      <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
        {isTe ? 'రోగి నావిగేషన్' : 'Patient Services'}
      </div>

      {menuItems.map((item) => {
        const isActive = activeSection === item.id;
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelectSection && onSelectSection(item.id)}
            className={`w-full flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all text-left ${
              isActive
                ? 'bg-[#0FB5B5] text-white shadow-sm shadow-[#0FB5B5]/25 font-bold'
                : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100/80'
            }`}
          >
            <span className={isActive ? 'text-white' : 'text-slate-500'}>
              {item.icon}
            </span>
            <span className="truncate">{isTe ? item.labelTe : item.label}</span>
          </button>
        );
      })}

      <div className="pt-4 mt-4 border-t border-slate-100 px-3">
        <div className="p-3 rounded-xl bg-teal-50 border border-teal-100 text-teal-900 text-[11px] space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-teal-800">
            <ShieldCheck className="w-3.5 h-3.5 text-teal-600" />
            <span>DPDP 2023 Consent</span>
          </div>
          <p className="text-teal-700/80 leading-relaxed">
            {isTe
              ? 'మీ వైద్య నివేదికలు పూర్తిగా సురక్షితం. మీ అనుమతితో మాత్రమే డాక్టర్‌తో పంచుకోబడతాయి.'
              : 'Your health records are encrypted. You control which reports are shared with doctors.'}
          </p>
        </div>
      </div>
    </nav>
  );
};

export default PatientSidebar;
