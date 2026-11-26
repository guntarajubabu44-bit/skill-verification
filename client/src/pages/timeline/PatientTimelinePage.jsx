import React, { useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  User,
  ShieldAlert,
  History,
  Lock,
  ArrowLeft,
  Calendar,
  MapPin,
  Clock,
  AlertTriangle,
  FileText,
} from 'lucide-react';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import PatientTimeline from '../../components/timeline/PatientTimeline.jsx';
import BreakGlassModal from '../../components/audit/BreakGlassModal.jsx';
import { MOCK_TIMELINE_EVENTS } from '../../api/timelineApi.js';
import { useAuth } from '../../context/AuthContext.jsx';

export const PatientTimelinePage = () => {
  const { id = 'pat-001' } = useParams();
  const { user } = useAuth();

  const [breakGlassModalOpen, setBreakGlassModalOpen] = useState(false);
  const [breakGlassSession, setBreakGlassSession] = useState(null);

  const isClinicianOrAdmin =
    user?.role === 'mo' ||
    user?.role === 'specialist' ||
    user?.role === 'admin' ||
    user?.role === 'district_admin';

  return (
    <div
      data-testid="patient-timeline-page"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-32"
    >
      <DisclaimerBanner variant="clinical" />

      {/* Break-Glass Active Persistent Warning Banner */}
      {breakGlassSession && (
        <div
          data-testid="break-glass-active-banner"
          className="p-4 bg-rose-600 text-white rounded-2xl shadow-lg border-2 border-rose-300 flex flex-col sm:flex-row sm:items-center justify-between gap-3 animate-in fade-in slide-in-from-top-2"
        >
          <div className="flex items-center gap-3">
            <ShieldAlert className="w-6 h-6 text-rose-200 flex-shrink-0 animate-pulse" />
            <div className="space-y-0.5">
              <span className="font-extrabold uppercase tracking-wide text-xs bg-rose-700/80 px-2 py-0.5 rounded border border-rose-400">
                EMERGENCY BREAK-GLASS ACTIVE
              </span>
              <p className="font-bold text-sm">
                Access logged under audit tracking #{breakGlassSession.breakGlassId}.
              </p>
              <p className="text-xs text-rose-100">
                Reason: <em>"{breakGlassSession.reason}"</em>
              </p>
            </div>
          </div>
          <span className="text-[11px] font-mono text-rose-200 whitespace-nowrap">
            Logged at: {new Date(breakGlassSession.timestamp).toLocaleTimeString()}
          </span>
        </div>
      )}

      {/* Header & Patient Identity Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <Link
              to={`/patient/${id}`}
              className="inline-flex items-center gap-1 text-xs font-semibold text-brand-teal hover:underline"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Patient Record</span>
            </Link>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Longitudinal Patient Case Timeline
          </h1>
          <p className="text-xs text-slate-500">
            Patient: <strong>Korra Devudu</strong> (46 Yrs • Male) • ID:{' '}
            <span className="font-mono font-bold text-teal-800">AD-GMAD-2026-0042</span> • Village: Nurmati
          </p>
        </div>

        {/* Action Buttons: Break Glass & Audit Logs */}
        <div className="flex flex-wrap items-center gap-2">
          {/* Break Glass Button */}
          <Button
            variant="secondary"
            onClick={() => setBreakGlassModalOpen(true)}
            className="min-h-[44px] bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100 flex items-center gap-1.5"
            data-testid="break-glass-trigger-btn"
          >
            <ShieldAlert className="w-4 h-4 text-rose-600" />
            <span>Emergency Break-Glass</span>
          </Button>

          {/* Audit Log link for clinicians and admins */}
          {isClinicianOrAdmin && (
            <Link
              to="/audit"
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors min-h-[44px]"
              data-testid="view-audit-logs-btn"
            >
              <History className="w-4 h-4 text-slate-500" />
              <span>Inspect Audit Trail</span>
            </Link>
          )}
        </div>
      </div>

      {/* Single Vertical Timeline with Role-Based Masking and Filters */}
      <Card className="p-6">
        <PatientTimeline
          events={MOCK_TIMELINE_EVENTS}
          userRole={user?.role || 'specialist'}
        />
      </Card>

      {/* Break-Glass Modal */}
      <BreakGlassModal
        isOpen={breakGlassModalOpen}
        onClose={() => setBreakGlassModalOpen(false)}
        patientId={id}
        actorRole={user?.role || 'specialist'}
        onBreakGlassSuccess={(session) => {
          setBreakGlassSession(session);
        }}
      />
    </div>
  );
};

export default PatientTimelinePage;
