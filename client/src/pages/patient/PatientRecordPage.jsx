import React, { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  User,
  History,
  QrCode,
  MapPin,
  Calendar,
  AlertTriangle,
  Camera,
  Activity,
  FileCheck2,
  Clock,
  Printer,
  ChevronLeft,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import Skeleton from '../../components/common/Skeleton.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import VersionHistoryModal from '../../components/patient/VersionHistoryModal.jsx';
import PatientCardPrint from '../../components/patient/PatientCardPrint.jsx';
import { patientApi } from '../../api/patientApi.js';

export const PatientRecordPage = () => {
  const { id: paramId } = useParams();
  const id = paramId || 'pat-001';
  const navigate = useNavigate();

  const [versionModalOpen, setVersionModalOpen] = useState(false);
  const [printCardOpen, setPrintCardOpen] = useState(false);

  // 1. Fetch Patient Record
  const {
    data: patient,
    isLoading: patientLoading,
    isError: patientError,
  } = useQuery({
    queryKey: ['patient', id],
    queryFn: () => patientApi.getPatientById(id),
    retry: 1,
  });

  // 2. Fetch Version History (Audit-backed)
  const { data: versionsData } = useQuery({
    queryKey: ['patientVersions', id],
    queryFn: () => patientApi.getPatientVersions(id),
    enabled: Boolean(id),
    retry: 1,
  });

  // 3. Fetch Patient QR Code
  const { data: qrData } = useQuery({
    queryKey: ['patientQr', id],
    queryFn: () => patientApi.getPatientQr(id),
    enabled: Boolean(id),
    retry: 1,
  });

  const versions = versionsData?.versions || versionsData || [];
  const qrDataUrl = qrData?.qrDataUrl || null;

  if (patientLoading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-12 space-y-6">
        <Skeleton className="h-10 w-64 rounded-xl" />
        <Skeleton className="h-48 w-full rounded-3xl" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
          <Skeleton className="h-64 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (patientError || !patient) {
    return (
      <div className="max-w-xl mx-auto py-20 px-4 text-center space-y-4">
        <div className="w-14 h-14 rounded-2xl bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-7 h-7" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Patient Record Not Found
        </h1>
        <p className="text-sm text-slate-600">
          No active patient profile exists with identifier <code>{id}</code>.
        </p>
        <Button
          variant="outline"
          onClick={() => navigate('/register-patient')}
          className="mt-4"
        >
          Register New Patient
        </Button>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-8 pb-20">
      <DisclaimerBanner variant="demo" />

      {/* Top Breadcrumb & Action Nav */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="p-2 rounded-xl text-slate-500 hover:bg-slate-100 border border-slate-200 min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Go Back"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-brand-teal uppercase">
                {patient.patientCode || 'AD-CODE'}
              </span>
              <span className="text-slate-300">•</span>
              <span className="text-xs text-slate-500 font-telugu">రోగి వివరాలు</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">
              {patient.name}
            </h1>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap gap-2.5">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setPrintCardOpen(!printCardOpen)}
            leftIcon={<Printer className="w-4 h-4 text-brand-teal" />}
            className="min-h-[44px]"
          >
            {printCardOpen ? 'Hide Card' : 'Print Health Card'}
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(`/patient/${id}/timeline`)}
            leftIcon={<Activity className="w-4 h-4 text-brand-teal" />}
            className="min-h-[44px]"
            data-testid="patient-timeline-nav-btn"
          >
            Case Timeline
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setVersionModalOpen(true)}
            leftIcon={<History className="w-4 h-4 text-brand-teal" />}
            className="min-h-[44px]"
          >
            Version History ({versions.length || 1})
          </Button>

          <Button
            type="button"
            variant="primary"
            size="sm"
            onClick={() => navigate(`/screening/new?patientId=${patient._id || patient.id}&code=${patient.patientCode}`)}
            leftIcon={<Camera className="w-4 h-4" />}
            className="min-h-[44px]"
          >
            New Screening
          </Button>
        </div>
      </div>

      {/* Printable Card Toggle Section */}
      {printCardOpen && (
        <div className="p-6 bg-slate-100 rounded-3xl border border-slate-300 animate-in fade-in duration-200">
          <PatientCardPrint patient={patient} qrDataUrl={qrDataUrl} />
        </div>
      )}

      {/* Master Patient Demographics Hero Card */}
      <Card className="p-6 sm:p-8 space-y-6">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Age & Sex
            </span>
            <span className="text-lg font-bold text-slate-900 block mt-1">
              {patient.approxAgeYears} yrs • {patient.sex}
            </span>
            <span className="text-xs text-slate-500 font-telugu">
              {patient.sex === 'male' ? 'పురుషుడు' : 'స్త్రీ'}
            </span>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Supervising PHC
            </span>
            <span className="text-sm font-bold text-brand-orange-800 block mt-1">
              {patient.address?.phc || 'PHC G. Madugula'}
            </span>
            <span className="text-xs text-slate-500">Mandal: {patient.address?.mandal}</span>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Village & Hamlet
            </span>
            <span className="text-sm font-bold text-slate-900 block mt-1">
              {patient.address?.village}
            </span>
            <span className="text-xs text-slate-500">
              {patient.address?.habitation || 'Main Hamlet'} ({patient.address?.gramPanchayat})
            </span>
          </div>

          <div>
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-400 block">
              Enrolled On
            </span>
            <span className="text-sm font-bold text-slate-900 block mt-1 font-mono">
              {patient.createdAt
                ? new Date(patient.createdAt).toLocaleDateString()
                : '14-11-2026'}
            </span>
            <span className="text-xs text-emerald-700 font-semibold block">
              Consent: Active ✓
            </span>
          </div>
        </div>
      </Card>

      {/* Clinical Profile Grid: Habits, Symptoms, History */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Carcinogen Exposure & Habit Profile */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <Activity className="w-5 h-5 text-brand-orange" />
              <span>Risk Exposures & Habits</span>
            </h3>
            <span className="text-xs text-slate-500 font-telugu">అలవాట్లు</span>
          </div>

          {patient.exposures && patient.exposures.length > 0 ? (
            <div className="space-y-2.5">
              {patient.exposures.map((exp, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-brand-orange-50/50 border border-brand-orange-200/80 flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-sm text-slate-900 capitalize block">
                      {exp.type.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-brand-orange-800">
                      Duration: {exp.durationYears} yrs • Frequency: {exp.frequencyPerDay} times/day
                    </span>
                  </div>
                  <Badge variant={exp.current ? 'danger' : 'outline'} size="sm">
                    {exp.current ? 'Active Habit' : 'Ceased'}
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-4 text-center">
              No known carcinogen habits reported.
            </p>
          )}
        </Card>

        {/* Symptoms & Oral Lesions */}
        <Card className="p-6 space-y-4">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <h3 className="font-bold text-slate-900 text-base flex items-center gap-2">
              <AlertTriangle className="w-5 h-5 text-red-500" />
              <span>Reported Oral Symptoms</span>
            </h3>
            <span className="text-xs text-slate-500 font-telugu">నోటి లక్షణాలు</span>
          </div>

          {patient.symptoms && patient.symptoms.length > 0 ? (
            <div className="space-y-2.5">
              {patient.symptoms.map((sym, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-xl bg-red-50/60 border border-red-200 flex items-center justify-between"
                >
                  <div>
                    <span className="font-bold text-sm text-slate-900 capitalize block">
                      {sym.type.replace('_', ' ')}
                    </span>
                    <span className="text-xs text-red-800">
                      Site: {sym.site || 'Oral cavity'} • Duration: {sym.durationDays} days
                    </span>
                  </div>
                  <Badge variant="danger" size="sm">
                    Reported
                  </Badge>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-xs text-slate-500 py-4 text-center">
              No symptoms or visible lesions flagged at registration.
            </p>
          )}
        </Card>
      </div>

      {/* Version History Modal */}
      <VersionHistoryModal
        isOpen={versionModalOpen}
        onClose={() => setVersionModalOpen(false)}
        versions={versions}
        patientCode={patient.patientCode}
      />
    </div>
  );
};

export default PatientRecordPage;
