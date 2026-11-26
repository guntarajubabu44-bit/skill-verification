import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  User,
  Stethoscope,
  AlertTriangle,
  Check,
  X,
  Send,
  RefreshCcw,
} from 'lucide-react';

import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { useToast } from '../common/Toast.jsx';
import { telemedicineApi, MOCK_SLOTS } from '../../api/telemedicineApi.js';

export const AppointmentBookingModal = ({
  isOpen,
  onClose,
  onBookingSuccess,
  patient = {
    patientId: 'pat-001',
    patientCode: 'AD-GMAD-2026-0042',
    name: 'Pangi Nani',
  },
  specialist = {
    specialistId: 'usr-spec-001',
    fullName: 'Dr. A. K. Rao, MS, MCh (Surgical Oncology)',
    hospital: 'King George Hospital (KGH) Visakhapatnam',
  },
  initialSlots = MOCK_SLOTS,
}) => {
  const { addToast } = useToast();
  const [slots, setSlots] = useState(initialSlots);
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [consultationType, setConsultationType] = useState('video');
  const [notes, setNotes] = useState(
    'Referred for secondary tele-oncology opinion on homogeneous buccal mucosa plaque with trismus.'
  );

  const [isLoading, setIsLoading] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [conflictError, setConflictError] = useState('');
  const [generalError, setGeneralError] = useState('');

  if (!isOpen) return null;

  // Filter slots
  const now = new Date();
  const availableSlots = slots.filter((s) => !s.isDeleted);

  const handleRefreshSlots = async () => {
    setIsRefreshing(true);
    setConflictError('');
    try {
      const refreshed = await telemedicineApi.listSlots({ specialistId: specialist.specialistId });
      setSlots(refreshed);
      addToast('Slot availability updated.', 'info');
    } catch (e) {
      // keep local
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleBookSubmit = async (e) => {
    e.preventDefault();
    setConflictError('');
    setGeneralError('');

    if (!selectedSlotId) {
      setGeneralError('Please select an available appointment time slot.');
      return;
    }

    const targetSlot = slots.find((s) => s._id === selectedSlotId);

    // Frontend validation: past slot
    if (targetSlot && new Date(targetSlot.startTime) <= now) {
      setGeneralError('This slot is in the past and cannot be booked.');
      return;
    }

    // Frontend validation: already booked
    if (targetSlot && targetSlot.status === 'booked') {
      setConflictError('The selected slot has already been booked. Please choose another available time slot.');
      return;
    }

    setIsLoading(true);
    try {
      const appointment = await telemedicineApi.bookAppointment({
        slotId: selectedSlotId,
        patientId: patient.patientId,
        screeningId: patient.screeningId,
        referralId: patient.referralId,
        type: consultationType,
        notes: notes.trim(),
      });

      addToast('Teleconsultation appointment booked successfully!', 'success');
      if (onBookingSuccess) onBookingSuccess(appointment);
      onClose();
    } catch (error) {
      // Handle 409 Conflict: "Slot was just taken"
      if (
        error.response?.status === 409 ||
        error.message?.includes('SLOT_ALREADY_BOOKED') ||
        error.message?.includes('already been booked')
      ) {
        setConflictError(
          'Slot was just claimed by another user. Please choose another available time slot.'
        );
        // Mark slot locally as booked
        setSlots((prev) =>
          prev.map((s) => (s._id === selectedSlotId ? { ...s, status: 'booked' } : s))
        );
        setSelectedSlotId(null);
      } else {
        setGeneralError(error.message || 'Failed to book appointment. Please try again.');
      }
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="booking-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-xl w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-6 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
              <CalendarIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 id="booking-modal-title" className="text-xl font-extrabold text-slate-900">
                Book Tele-Oncology Consultation
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                నిపుణుల టెలిమెడిసిన్ అపాయింట్‌మెంట్ బుకింగ్
              </p>
            </div>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Patient & Specialist Context */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 rounded-2xl bg-slate-50 border border-slate-200 text-xs">
          <div>
            <span className="text-slate-400 font-semibold block">Patient:</span>
            <span className="font-bold text-slate-900">{patient.name}</span>
            <span className="font-mono text-slate-500 block text-[11px]">{patient.patientCode}</span>
          </div>
          <div>
            <span className="text-slate-400 font-semibold block">Consulting Specialist:</span>
            <span className="font-bold text-slate-900">{specialist.fullName}</span>
            <span className="text-slate-500 block text-[11px]">{specialist.hospital}</span>
          </div>
        </div>

        {/* 409 Conflict Error Notification Banner */}
        {conflictError && (
          <div
            data-testid="slot-conflict-alert"
            className="p-3.5 rounded-2xl bg-amber-50 border border-amber-300 text-amber-900 text-xs flex items-start gap-2.5 shadow-xs"
          >
            <AlertTriangle className="w-5 h-5 text-amber-600 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <span className="font-bold block">Appointment Conflict (Slot Just Taken)</span>
              <p>{conflictError}</p>
            </div>
          </div>
        )}

        {/* General Error Banner */}
        {generalError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{generalError}</span>
          </div>
        )}

        <form onSubmit={handleBookSubmit} className="space-y-4 text-xs">
          {/* Consultation Type */}
          <div className="space-y-1">
            <label className="font-bold text-slate-700 uppercase tracking-wider block">
              Consultation Mode:
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setConsultationType('video')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all min-h-[44px] ${
                  consultationType === 'video'
                    ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Video Teleconsultation
              </button>
              <button
                type="button"
                onClick={() => setConsultationType('physical')}
                className={`py-2 px-3 rounded-xl border text-xs font-bold transition-all min-h-[44px] ${
                  consultationType === 'physical'
                    ? 'bg-teal-600 text-white border-teal-600 shadow-xs'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                In-Person Hospital Visit
              </button>
            </div>
          </div>

          {/* Slot Picker Grid */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="font-bold text-slate-700 uppercase tracking-wider block">
                Select Available Time Slot:
              </label>
              <button
                type="button"
                onClick={handleRefreshSlots}
                disabled={isRefreshing}
                className="text-teal-600 hover:text-teal-700 flex items-center gap-1 text-[11px] font-semibold"
              >
                <RefreshCcw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
                <span>Refresh Slots</span>
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-56 overflow-y-auto p-1 border border-slate-200 rounded-2xl bg-slate-50/50">
              {availableSlots.length === 0 ? (
                <div className="col-span-full py-8 text-center text-slate-400">
                  <p>No slots found. Please check back later or contact specialist.</p>
                </div>
              ) : (
                availableSlots.map((slot) => {
                  const start = new Date(slot.startTime);
                  const end = new Date(slot.endTime);
                  const isPast = start <= now;
                  const isBooked = slot.status === 'booked';
                  const isSelectable = !isPast && !isBooked;
                  const isSelected = selectedSlotId === slot._id;

                  return (
                    <button
                      type="button"
                      key={slot._id}
                      disabled={!isSelectable}
                      onClick={() => {
                        setSelectedSlotId(slot._id);
                        setConflictError('');
                        setGeneralError('');
                      }}
                      aria-pressed={isSelected}
                      className={`p-3 rounded-xl border text-left flex items-start justify-between transition-all min-h-[44px] ${
                        !isSelectable
                          ? 'opacity-50 cursor-not-allowed bg-slate-100 border-slate-200 text-slate-400'
                          : isSelected
                          ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold ring-2 ring-teal-500'
                          : 'bg-white border-slate-200 hover:border-slate-300 text-slate-800'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <span className="font-semibold block text-[11px]">
                          {start.toLocaleDateString('en-IN', {
                            weekday: 'short',
                            day: 'numeric',
                            month: 'short',
                          })}
                        </span>
                        <div className="flex items-center gap-1 font-mono text-xs">
                          <Clock className="w-3 h-3" />
                          <span>
                            {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                            {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                      </div>

                      <div>
                        {isPast ? (
                          <span className="text-[10px] text-slate-400 font-bold uppercase">Past</span>
                        ) : isBooked ? (
                          <Badge variant="warning" size="sm">Taken</Badge>
                        ) : isSelected ? (
                          <Check className="w-4 h-4 text-teal-600" />
                        ) : (
                          <Badge variant="success" size="sm">Open</Badge>
                        )}
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Referral / Clinical Notes */}
          <div className="space-y-1">
            <label className="font-bold text-slate-700 uppercase tracking-wider block">
              Clinical Background & Reasons for Teleconsult:
            </label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Provide briefing notes for consulting oncologist..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-teal-500 focus:outline-none"
            />
          </div>

          {/* Action Buttons */}
          <div className="flex items-center justify-end gap-3 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              size="md"
              onClick={onClose}
              className="min-h-[44px]"
            >
              Cancel
            </Button>

            <Button
              type="submit"
              variant="primary"
              size="md"
              isLoading={isLoading}
              disabled={!selectedSlotId}
              leftIcon={<Send className="w-4 h-4" />}
              className="min-h-[44px] px-6 shadow-md"
            >
              Confirm Appointment Booking
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AppointmentBookingModal;
