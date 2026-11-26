import React from 'react';
import { useLanguage } from '../../context/LanguageContext.jsx';
import {
  User,
  Users,
  FileText,
  FolderLock,
  DownloadCloud,
  Sparkles,
  ClipboardCheck,
  Video,
  FileSignature,
  Pill,
  CalendarCheck,
  Share2,
} from 'lucide-react';

export const DoctorSidebar = ({ activeSection = 'review_queue', onSelectSection }) => {
  const { language } = useLanguage();
  const isTe = language === 'te';

  const menuItems = [
    {
      id: 'profile',
      label: 'Doctor Profile',
      labelTe: 'డాక్టర్ ప్రొఫైల్',
      icon: <User className="w-4 h-4" />,
    },
    {
      id: 'review_queue',
      label: 'Medical Officer Review',
      labelTe: 'మెడికల్ ఆఫీసర్ సమీక్ష క్యూ',
      icon: <ClipboardCheck className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'assigned_patients',
      label: 'Assigned Patients',
      labelTe: 'కేటాయించిన రోగులు',
      icon: <Users className="w-4 h-4" />,
    },
    {
      id: 'medical_history',
      label: 'Patient Medical History',
      labelTe: 'రోగి వైద్య చరిత్ర',
      icon: <FileText className="w-4 h-4" />,
    },
    {
      id: 'shared_reports',
      label: 'Patient Shared Reports',
      labelTe: 'రోగి పంచుకున్న నివేదికలు',
      icon: <FolderLock className="w-4 h-4 text-blue-600" />,
    },
    {
      id: 'screening_results',
      label: 'Oral Screening Results',
      labelTe: 'నోటి స్క్రీనింగ్ ఫలితాలు',
      icon: <Sparkles className="w-4 h-4 text-teal-600" />,
    },
    {
      id: 'video_consultations',
      label: 'Video Consultations',
      labelTe: 'వీడియో సంప్రదింపులు',
      icon: <Video className="w-4 h-4 text-rose-600" />,
    },
    {
      id: 'investigations',
      label: 'Biopsy Investigations',
      labelTe: 'బయాప్సీ పరీక్షలు',
      icon: <ClipboardCheck className="w-4 h-4 text-teal-600" />,
    },
    {
      id: 'schedule',
      label: 'Doctor Schedule',
      labelTe: 'వారపు షెడ్యూల్',
      icon: <CalendarCheck className="w-4 h-4 text-emerald-600" />,
    },
    {
      id: 'review_notes',
      label: 'Doctor Review Notes',
      labelTe: 'డాక్టర్ సమీక్ష నోట్స్',
      icon: <FileSignature className="w-4 h-4 text-amber-600" />,
    },
    {
      id: 'prescriptions',
      label: 'Prescriptions',
      labelTe: 'మందుల చీటీ (ప్రిస్క్రిప్షన్)',
      icon: <Pill className="w-4 h-4 text-indigo-600" />,
    },
    {
      id: 'followups',
      label: 'Follow-up Recommendations',
      labelTe: 'ఫాలో-అప్ సిఫార్సులు',
      icon: <CalendarCheck className="w-4 h-4" />,
    },
    {
      id: 'referrals',
      label: 'Specialist Referrals',
      labelTe: 'స్పెషలిస్ట్ రెఫరల్స్',
      icon: <Share2 className="w-4 h-4 text-orange-600" />,
    },
  ];

  return (
    <nav className="space-y-1.5" aria-label="Doctor Dashboard Navigation">
      <div className="px-3 py-2 text-[11px] font-bold text-slate-400 uppercase tracking-wider">
        {isTe ? 'క్లినికల్ విధులు' : 'Clinical Duties'}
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
                ? 'bg-[#0D9488] text-white shadow-sm shadow-[#0D9488]/25 font-bold'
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
        <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-900 text-[11px] space-y-1">
          <div className="flex items-center gap-1.5 font-bold text-emerald-800">
            <span>Tele-Oncology Network</span>
          </div>
          <p className="text-emerald-700/80 leading-relaxed">
            {isTe
              ? 'రోగులు స్పష్టంగా పంచుకున్న అధీకృత నివేదికలు మాత్రమే ఇక్కడ కనిపిస్తాయి.'
              : 'Only authorized reports with verified patient consent are accessible.'}
          </p>
        </div>
      </div>
    </nav>
  );
};

export default DoctorSidebar;
