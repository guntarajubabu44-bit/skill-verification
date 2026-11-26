import React from 'react';
import { useTranslation } from 'react-i18next';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import { Camera, Stethoscope, Video, FileText, Navigation } from 'lucide-react';

export const ServicesPage = () => {
  const { t } = useTranslation();

  const services = [
    {
      icon: <Camera className="w-6 h-6 text-brand-teal" />,
      title: 'Offline-First Oral Screening',
      desc: 'Mobile application allowing Village Health Workers to capture standardized intraoral photos in remote villages without internet connectivity, syncing automatically at the PHC.',
    },
    {
      icon: <Stethoscope className="w-6 h-6 text-brand-orange" />,
      title: 'PHC Medical Officer Triage',
      desc: 'Structured doctor review workspace featuring side-by-side image comparison, SLA indicators, and cryptographically signed electronic clinical review notes.',
    },
    {
      icon: <Video className="w-6 h-6 text-sky-600" />,
      title: 'Specialist Telemedicine Consultations',
      desc: 'High-definition, low-bandwidth WebRTC video consultations with oncologists at King George Hospital, utilizing ephemeral 30-minute room tokens.',
    },
    {
      icon: <FileText className="w-6 h-6 text-emerald-600" />,
      title: 'Biopsy & Histopathology Tracking',
      desc: 'Closed-loop tracking of diagnostic tissue investigations. Pathology report PDFs are linked directly to clinical conclusions for diagnostic integrity.',
    },
    {
      icon: <Navigation className="w-6 h-6 text-purple-600" />,
      title: 'Tribal Patient Navigation & Transport',
      desc: 'Dedicated navigators provide bilingual Telugu counseling, schedule appointments, and coordinate ITDA tribal ambulance vouchers to prevent loss-to-follow-up.',
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <Badge variant="teal" size="lg">Platform Services</Badge>
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          Comprehensive Clinical Services
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Integrated healthcare modules designed specifically to bridge the geographic and specialist divide in rural tribal communities.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {services.map((s, idx) => (
          <Card key={idx} className="space-y-4">
            <div className="w-12 h-12 rounded-xl bg-slate-50 flex items-center justify-center border border-slate-200">
              {s.icon}
            </div>
            <h3 className="font-bold text-lg text-slate-900">{s.title}</h3>
            <p className="text-sm text-slate-600 leading-relaxed">{s.desc}</p>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default ServicesPage;
