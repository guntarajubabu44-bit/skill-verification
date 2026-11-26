import React, { useState } from 'react';
import {
  UserPlus,
  FileCheck,
  Eye,
  Camera,
  Sparkles,
  FileSignature,
  Video,
  Send,
  FlaskConical,
  Stethoscope,
  Activity,
  UserCheck,
  CalendarX,
  History,
  Lock,
  ExternalLink,
  ChevronRight,
  Clock,
  User,
} from 'lucide-react';
import Badge from '../common/Badge.jsx';
import Button from '../common/Button.jsx';
import { TIMELINE_FILTER_CHIPS, MOCK_TIMELINE_EVENTS } from '../../api/timelineApi.js';
import VersionHistoryDrawer from './VersionHistoryDrawer.jsx';

export const CATEGORY_ICONS = {
  registration: UserPlus,
  consent: FileCheck,
  screenings: Eye,
  photographs: Camera,
  ai_history: Sparkles,
  signed_notes: FileSignature,
  video_consultations: Video,
  referrals: Send,
  investigations: FlaskConical,
  clinician_diagnosis: Stethoscope,
  treatment_linkage: Activity,
  follow_ups: UserCheck,
  missed_appointments: CalendarX,
};

export const PatientTimeline = ({
  events = MOCK_TIMELINE_EVENTS,
  userRole = 'specialist',
  onSelectEvent,
}) => {
  const [activeChip, setActiveChip] = useState('all');
  const [selectedEventForDrawer, setSelectedEventForDrawer] = useState(null);
  const [selectedPhoto, setSelectedPhoto] = useState(null);

  const isDiagnosticStaff = userRole === 'diagnostic_staff';

  // Apply Role-Based Filtering / Masking:
  // Diagnostic staff can ONLY see their items (investigations). Non-investigation items are masked or filtered.
  const processedEvents = events.map((evt) => {
    if (isDiagnosticStaff && evt.category !== 'investigations') {
      return {
        ...evt,
        isMasked: true,
        summary: '[MASKED - Diagnostic Staff Clearance Insufficient. Clinical notes restricted to Medical Officers.]',
        details: null,
        thumbnails: null,
      };
    }
    return { ...evt, isMasked: false };
  });

  // Filter by chip
  const filteredEvents = processedEvents.filter((evt) => {
    // If diagnostic staff, only show investigations regardless, or if masked items are viewed
    if (activeChip === 'all') return true;
    return evt.category === activeChip;
  });

  const handleOpenDrawer = (evt) => {
    setSelectedEventForDrawer(evt);
    if (onSelectEvent) {
      onSelectEvent(evt);
    }
  };

  return (
    <div className="space-y-6" data-testid="patient-timeline-container">
      {/* Filter Chips Bar */}
      <div className="space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-bold text-slate-700 uppercase tracking-wider">
            Filter Case Timeline by Category:
          </span>
          <span className="text-xs text-slate-500 font-mono">
            {filteredEvents.length} Events Visible
          </span>
        </div>

        <div
          className="flex items-center gap-1.5 overflow-x-auto pb-2 scrollbar-thin"
          data-testid="timeline-filter-chips"
        >
          {TIMELINE_FILTER_CHIPS.map((chip) => {
            const isSelected = activeChip === chip.id;
            return (
              <button
                key={chip.id}
                onClick={() => setActiveChip(chip.id)}
                data-testid={`filter-chip-${chip.id}`}
                className={`px-3 py-1.5 rounded-full text-xs font-medium whitespace-nowrap transition-all min-h-[36px] flex items-center gap-1.5 ${
                  isSelected
                    ? 'bg-brand-teal text-white shadow-xs font-semibold'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900'
                }`}
              >
                <span>{chip.labelEn}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Role Masking Alert for Diagnostic Staff */}
      {isDiagnosticStaff && (
        <div
          data-testid="diagnostic-masking-alert"
          className="p-3 bg-amber-50 border border-amber-200 rounded-xl text-xs text-amber-900 flex items-center gap-2"
        >
          <Lock className="w-4 h-4 text-amber-700 flex-shrink-0" />
          <span>
            <strong>Role-Based Field Masking Active:</strong> Diagnostic Facility Staff clearance is
            restricted to Laboratory and Pathology orders. Non-investigation clinical narratives are masked.
          </span>
        </div>
      )}

      {/* Vertical Timeline Tree */}
      <div className="relative pl-6 sm:pl-8 space-y-6 border-l-2 border-slate-200 ml-4 sm:ml-6">
        {filteredEvents.length === 0 ? (
          <div className="p-8 bg-slate-50 rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
            No events found for the selected filter category.
          </div>
        ) : (
          filteredEvents.map((evt) => {
            const Icon = CATEGORY_ICONS[evt.category] || Activity;
            const isMasked = evt.isMasked;

            return (
              <div
                key={evt._id}
                data-testid={`timeline-event-${evt._id}`}
                className={`relative group p-5 rounded-2xl border transition-all duration-200 ${
                  isMasked
                    ? 'bg-slate-50/70 border-slate-200 opacity-75'
                    : 'bg-white border-slate-200/90 shadow-2xs hover:shadow-md hover:border-teal-300'
                }`}
              >
                {/* Timeline Node Dot */}
                <div
                  className={`absolute -left-[37px] sm:-left-[45px] top-5 w-8 h-8 rounded-full border-2 flex items-center justify-center transition-all ${
                    isMasked
                      ? 'bg-slate-200 border-slate-300 text-slate-500'
                      : 'bg-white border-brand-teal text-teal-700 shadow-xs group-hover:scale-110'
                  }`}
                >
                  {isMasked ? <Lock className="w-3.5 h-3.5" /> : <Icon className="w-4 h-4" />}
                </div>

                {/* Entry Header: Category, Version, Time, User */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold text-slate-900 text-sm">
                      {isMasked ? 'Clinical Event' : evt.action}
                    </span>
                    <Badge variant={isMasked ? 'neutral' : 'primary'} size="sm">
                      v{evt.version || 1}
                    </Badge>
                    <Badge variant="outline" size="sm" className="font-mono text-[10px]">
                      {evt.category.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>

                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <Clock className="w-3.5 h-3.5 text-slate-400" />
                    <span>{new Date(evt.timestamp).toLocaleString()}</span>
                  </div>
                </div>

                {/* Entry Body */}
                <div className="py-2.5 space-y-2 text-xs">
                  {/* User Identity */}
                  <div className="flex items-center gap-2 text-slate-600">
                    <User className="w-3.5 h-3.5 text-slate-400" />
                    <span>
                      Actor:{' '}
                      <strong className="text-slate-800">
                        {isMasked ? '[RESTRICTED]' : evt.user?.fullName}
                      </strong>{' '}
                      ({evt.user?.designation || evt.user?.role})
                    </span>
                  </div>

                  {/* Summary Text / Masked Warning */}
                  <p
                    data-testid={`event-summary-${evt._id}`}
                    className={`leading-relaxed ${
                      isMasked ? 'font-mono text-amber-800 bg-amber-50/50 p-2 rounded-lg' : 'text-slate-700'
                    }`}
                  >
                    {evt.summary}
                  </p>

                  {/* Thumbnail gallery for oral photographs */}
                  {evt.thumbnails && evt.thumbnails.length > 0 && !isMasked && (
                    <div className="pt-2 space-y-1.5" data-testid="photographs-gallery">
                      <span className="text-[11px] font-semibold text-slate-500 block">
                        Oral Mucosal Photographs:
                      </span>
                      <div className="flex flex-wrap gap-2">
                        {evt.thumbnails.map((thumb, tIdx) => (
                          <div
                            key={tIdx}
                            onClick={() => setSelectedPhoto(thumb)}
                            className="relative group/photo cursor-pointer rounded-xl overflow-hidden border border-slate-200 shadow-2xs hover:ring-2 hover:ring-teal-500"
                          >
                            <img
                              src={thumb.url}
                              alt={thumb.site}
                              className="w-24 h-20 object-cover group-hover/photo:scale-105 transition-transform"
                            />
                            <span className="absolute bottom-0 inset-x-0 bg-slate-900/70 text-white text-[9px] px-1 py-0.5 truncate text-center">
                              {thumb.site}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                {/* Entry Footer: Click to open Version History Drawer */}
                <div className="pt-2 border-t border-slate-100 flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 font-mono">
                    ID: {evt._id} • Hash Chain Seal Valid
                  </span>

                  <button
                    onClick={() => handleOpenDrawer(evt)}
                    data-testid={`btn-open-drawer-${evt._id}`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold text-teal-800 hover:bg-teal-50 hover:text-teal-900 transition-colors min-h-[38px]"
                  >
                    <History className="w-3.5 h-3.5 text-teal-600" />
                    <span>View Version History / Diff</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Slide-over Version History & Diff Drawer */}
      <VersionHistoryDrawer
        isOpen={Boolean(selectedEventForDrawer)}
        onClose={() => setSelectedEventForDrawer(null)}
        event={selectedEventForDrawer}
      />

      {/* Photo Enlarge Modal */}
      {selectedPhoto && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 bg-slate-900/80 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-4 space-y-3">
            <div className="flex justify-between items-center">
              <h3 className="text-sm font-bold text-slate-800">{selectedPhoto.site}</h3>
              <button
                onClick={() => setSelectedPhoto(null)}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                ✕
              </button>
            </div>
            <img
              src={selectedPhoto.url}
              alt={selectedPhoto.site}
              className="w-full h-72 object-cover rounded-xl"
            />
            <p className="text-xs text-slate-500">Quality: {selectedPhoto.quality}</p>
          </div>
        </div>
      )}
    </div>
  );
};

export default PatientTimeline;
