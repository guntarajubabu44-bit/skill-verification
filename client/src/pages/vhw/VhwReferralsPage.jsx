import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Share2,
  Calendar,
  MapPin,
  Clock,
  ArrowLeft,
  Search,
  ExternalLink,
  CheckCircle,
  AlertCircle,
  FileText,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';

export const VhwReferralsPage = () => {
  const { t } = useTranslation();
  const navigate = useNavigate();

  const [referrals] = useState([
    {
      id: 'ref-001',
      patientCode: 'AD-GMAD-2026-0042',
      patientName: 'Korra Devudu',
      age: 46,
      village: 'Nurmati',
      referredTo: 'PHC G. Madugula -> KGH Visakhapatnam',
      urgency: 'urgent',
      status: 'Investigation / Biopsy Scheduled',
      dateReferred: '2026-03-16',
      appointmentDate: '2026-03-24',
      reason: 'Persistent 2.5cm leukoplakic plaque on right buccal mucosa; 20-yr tobacco history.',
      navigator: 'Ravi Kumar (Patient Navigator)',
    },
    {
      id: 'ref-002',
      patientCode: 'AD-GMAD-2026-0038',
      patientName: 'Gemmeli Apparao',
      age: 58,
      village: 'G. Madugula',
      referredTo: 'PHC G. Madugula',
      urgency: 'routine',
      status: 'Teleconsultation Completed',
      dateReferred: '2026-03-10',
      appointmentDate: '2026-03-12',
      reason: 'Mild oral submucous fibrosis, trismus 28mm. Nutritional counseling advised.',
      navigator: 'Sita Devi',
    },
  ]);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-28">
      <DisclaimerBanner variant="demo" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate('/vhw')}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            className="min-h-[44px]"
          >
            Dashboard
          </Button>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              Frontline Referrals Tracking
            </h1>
            <p className="text-xs text-slate-500 font-telugu">
              ఆరోగ్య కేంద్రం మరియు జిల్లా ఆసుపత్రికి సిఫార్సు చేసిన రోగుల సమాచారం
            </p>
          </div>
        </div>
      </div>

      {/* Referrals Cards Grid */}
      <div className="space-y-4">
        {referrals.map((ref) => (
          <Card
            key={ref.id}
            className="p-6 space-y-4 border-slate-200 hover:border-slate-300 transition-all"
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-100 pb-3">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-mono text-xs font-bold px-2 py-0.5 rounded bg-brand-teal-50 text-brand-teal border border-brand-teal-200">
                    {ref.patientCode}
                  </span>
                  <span className="text-sm font-extrabold text-slate-900">
                    {ref.patientName}
                  </span>
                  <span className="text-xs text-slate-500">
                    ({ref.age} Yrs • {ref.village})
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                <Badge variant={ref.urgency === 'urgent' ? 'danger' : 'neutral'}>
                  {ref.urgency.toUpperCase()}
                </Badge>
                <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-teal-100 text-teal-800">
                  {ref.status}
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-700 bg-slate-50 p-3 rounded-xl border border-slate-100">
              <strong>Clinical Indication:</strong> {ref.reason}
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-600">
              <div>
                <span className="text-slate-400 block font-semibold">Referred Facility:</span>
                <span className="font-medium text-slate-900">{ref.referredTo}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold">Appointment Scheduled:</span>
                <span className="font-medium text-slate-900">{ref.appointmentDate}</span>
              </div>
              <div>
                <span className="text-slate-400 block font-semibold">Assigned Navigator:</span>
                <span className="font-medium text-slate-900">{ref.navigator}</span>
              </div>
            </div>

            <div className="flex justify-end pt-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => navigate(`/patient/6735e1234567890abcdef042`)}
                leftIcon={<FileText className="w-4 h-4" />}
                className="min-h-[44px]"
              >
                View Longitudinal Record
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </div>
  );
};

export default VhwReferralsPage;
