import React from 'react';
import { useTranslation } from 'react-i18next';
import Card from '../../components/common/Card.jsx';
import { MapPin, Phone, Mail, Clock } from 'lucide-react';

export const ContactPage = () => {
  const { t } = useTranslation();

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-12">
      <div className="text-center max-w-3xl mx-auto space-y-4">
        <h1 className="text-3xl sm:text-4xl font-extrabold text-slate-900 tracking-tight">
          {t('nav.contact')} & Facility Directory
        </h1>
        <p className="text-base text-slate-600 leading-relaxed">
          Contact ITDA Paderu nodal coordinators, primary health centers, or emergency transport desks.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <Card className="space-y-3">
          <MapPin className="w-6 h-6 text-brand-teal" />
          <h3 className="font-bold text-slate-900">Project Headquarters</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            ITDA Complex, Paderu Mandal, Alluri Sitharama Raju District, Andhra Pradesh 531024
          </p>
        </Card>

        <Card className="space-y-3">
          <Phone className="w-6 h-6 text-brand-orange" />
          <h3 className="font-bold text-slate-900">Tribal Health Helplines</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            Emergency 108 Ambulance<br />
            Tele-Health 104 Information<br />
            ITDA Nodal Cell: +91 8935 222123
          </p>
        </Card>

        <Card className="space-y-3">
          <Mail className="w-6 h-6 text-sky-600" />
          <h3 className="font-bold text-slate-900">Email & Pilot Inquiries</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            clinical-pilot@aarogya-drishti.local<br />
            itda-paderu-health@ap.gov.in
          </p>
        </Card>

        <Card className="space-y-3">
          <Clock className="w-6 h-6 text-emerald-600" />
          <h3 className="font-bold text-slate-900">Telemedicine Hours</h3>
          <p className="text-xs text-slate-600 leading-relaxed">
            PHC Tele-Clinics: 9:00 AM - 1:00 PM<br />
            Specialist Oncology: Mon / Thu 2:00 PM
          </p>
        </Card>
      </div>
    </div>
  );
};

export default ContactPage;
