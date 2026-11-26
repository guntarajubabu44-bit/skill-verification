import React from 'react';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import { Building2, MapPin, Phone } from 'lucide-react';
import { useNavigate } from 'react-router-dom';

export const HospitalsPage = () => {
  const navigate = useNavigate();

  const hospitals = [
    {
      name: 'King George Hospital (KGH) Regional Cancer Centre',
      type: 'Tertiary Regional Cancer Centre',
      code: 'FAC-KGH-VIZAG',
      mandal: 'Maharanipeta, Visakhapatnam',
      distance: '120 km from Paderu',
      services: ['Histopathology Lab', 'Biopsy Excision', 'Oncology Surgery', 'Radiotherapy'],
    },
    {
      name: 'Area Hospital Paderu',
      type: 'Secondary Sub-District Hospital',
      code: 'FAC-AH-PADERU',
      mandal: 'Paderu Division',
      distance: 'Central Hub',
      services: ['Telemedicine Node', 'Clinical Re-examination', 'Emergency Triage'],
    },
    {
      name: 'Primary Health Centre G. Madugula',
      type: 'Primary Health Centre (PHC)',
      code: 'PHC-GMADUGULA',
      mandal: 'G. Madugula Mandal',
      distance: '32 km from Paderu',
      services: ['Doorstep Oral Screening', 'ASHA Base', 'Tele-Clinic Pod'],
    },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
      <div className="space-y-3 text-center max-w-2xl mx-auto">
        <h1 className="text-3xl font-extrabold text-slate-900 tracking-tight">
          Empaneled Hospitals & Health Facilities
        </h1>
        <p className="text-sm text-slate-600">
          Network of Primary Health Centres, Area Hospitals, and Tertiary Regional Cancer Centres linked to AAROGYA DRISHTI.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {hospitals.map((hosp, idx) => (
          <Card key={idx} className="space-y-4 flex flex-col justify-between">
            <div className="space-y-3">
              <div className="w-12 h-12 rounded-2xl bg-brand-orange-50 text-brand-orange flex items-center justify-center">
                <Building2 className="w-6 h-6" />
              </div>
              <div>
                <Badge variant="orange" size="sm" className="mb-2">
                  {hosp.type}
                </Badge>
                <h3 className="font-bold text-slate-900 text-lg leading-snug">
                  {hosp.name}
                </h3>
              </div>
              <div className="space-y-1.5 text-xs text-slate-600">
                <div className="flex items-center gap-2">
                  <MapPin className="w-4 h-4 text-slate-400 shrink-0" />
                  <span>{hosp.mandal} • {hosp.distance}</span>
                </div>
              </div>
              <div className="pt-2 border-t border-slate-100">
                <span className="text-[11px] font-semibold text-slate-500 uppercase block mb-1.5">
                  Available Facilities:
                </span>
                <div className="flex flex-wrap gap-1">
                  {hosp.services.map((srv, sIdx) => (
                    <span
                      key={sIdx}
                      className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]"
                    >
                      {srv}
                    </span>
                  ))}
                </div>
              </div>
            </div>
            <Button
              variant="outlineAccent"
              size="sm"
              className="w-full mt-4"
              onClick={() => navigate('/login?redirect=/patient')}
            >
              Request Referral Linkage
            </Button>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default HospitalsPage;
