import React, { useState } from 'react';
import {
  Calendar,
  Clock,
  AlertTriangle,
  X,
  Send,
  AlertCircle,
  Check,
} from 'lucide-react';

import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { useToast } from '../common/Toast.jsx';
import { MOCK_SLOTS } from '../../api/telemedicineApi.js';

export const RescheduleCancelModal = ({
  isOpen,
  onClose,
  mode = 'reschedule', // 'reschedule' | 'cancel'
  appointment = {
    appointmentId: 'apt-002',
    appointmentCode: 'APT-2026-9042',
    scheduledStart: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(),
    patientName: 'Pangi Somamma',
  },
  onConfirmReschedule,
  onConfirmCancel,
  slots = MOCK_SLOTS,
}) => {
  const { addToast } = useToast();
  const [selectedSlotId, setSelectedSlotId] = useState(null);
  const [cancelReason, setCancelReason] = useState('Patient opted for nearest CHC evaluation.');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [policyError, setPolicyError] = useState('');

  if (!isOpen) return null;

  const now = Date.now();
  const scheduledTime = new Date(appointment?.scheduledStart || now + 24 * 60 * 60 * 1000).getTime();
  const fourHoursMs = 4 * 60 * 60 * 1000;
  const isWithin4Hours = scheduledTime - now < fourHoursMs;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setPolicyError('');

    // Check policy limits: Cannot reschedule or cancel within 4 hours
    if (isWithin4Hours) {
      setPolicyError(
        'Policy Limit: Appointments cannot be cancelled or rescheduled within 4 hours of the scheduled start time. Please contact hospital reception.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      if (mode === 'reschedule') {
        if (!selectedSlotId) {
          setPolicyError('Please select a new appointment slot.');
          setIsSubmitting(false);
          return;
        }
        if (onConfirmReschedule) {
          await onConfirmReschedule(appointment.appointmentId, selectedSlotId);
        }
        addToast('Appointment rescheduled successfully.', 'success');
      } else {
        if (onConfirmCancel) {
          await onConfirmCancel(appointment.appointmentId, cancelReason);
        }
        addToast('Appointment cancelled successfully.', 'info');
      }
      onClose();
    } catch (err) {
      setPolicyError(err.message || 'Operation failed. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const isReschedule = mode === 'reschedule';
  const availableFutureSlots = slots.filter(
    (s) => new Date(s.startTime) > new Date() && s.status === 'available' && !s.isDeleted
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reschedule-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
    >
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 shadow-2xl border border-slate-200 space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center shrink-0 ${
              isReschedule ? 'bg-teal-50 text-teal-700' : 'bg-red-50 text-red-700'
            }`}>
              <Calendar className="w-6 h-6" />
            </div>
            <div>
              <h2 id="reschedule-modal-title" className="text-xl font-extrabold text-slate-900">
                {isReschedule ? 'Reschedule Appointment' : 'Cancel Appointment'}
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                {isReschedule
                  ? 'అపాయింట్‌మెంట్ తేదీ / సమయం మార్పు'
                  : 'అపాయింట్‌మెంట్ రద్దు నిర్ధారణ'}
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

        {/* Policy Notice Box */}
        <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 text-xs text-amber-900 space-y-1">
          <div className="flex items-center gap-1.5 font-bold">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>Policy Limit / నిబంధన:</span>
          </div>
          <p className="text-[11px] leading-relaxed">
            Appointments cannot be cancelled or rescheduled within <strong>4 hours</strong> of the scheduled start time to protect clinical specialist availability.
          </p>
          <p className="text-[11px] font-telugu text-amber-800">
            అపాయింట్‌మెంట్ సమయానికి 4 గంటల ముందు రద్దు లేదా రీషెడ్యూల్ చేయడం సాధ్యం కాదు.
          </p>
        </div>

        {/* Policy Violation Alert */}
        {isWithin4Hours && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
            <span>
              This appointment is scheduled within the next 4 hours and cannot be modified online. Please contact the patient navigator.
            </span>
          </div>
        )}

        {policyError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-300 text-red-900 text-xs flex items-center gap-2">
            <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
            <span>{policyError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          {/* Current appointment details */}
          <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-slate-700 space-y-1">
            <span className="text-[11px] text-slate-400 font-semibold block">Active Booking:</span>
            <span className="font-bold text-slate-900">{appointment.appointmentCode}</span>
            <div className="text-[11px] flex items-center gap-1 text-slate-600">
              <Clock className="w-3.5 h-3.5" />
              <span>{new Date(appointment.scheduledStart).toLocaleString('en-IN')}</span>
            </div>
          </div>

          {/* Reschedule Mode: Slot Picker */}
          {isReschedule && (
            <div className="space-y-1.5">
              <label className="font-bold text-slate-700 uppercase tracking-wider block">
                Select New Open Slot:
              </label>

              <div className="space-y-1.5 max-h-48 overflow-y-auto p-1 border border-slate-200 rounded-xl">
                {availableFutureSlots.length === 0 ? (
                  <p className="p-3 text-slate-400 text-center">No open slots available.</p>
                ) : (
                  availableFutureSlots.map((slot) => {
                    const start = new Date(slot.startTime);
                    const isSelected = selectedSlotId === slot._id;
                    return (
                      <button
                        type="button"
                        key={slot._id}
                        onClick={() => setSelectedSlotId(slot._id)}
                        className={`w-full p-2.5 rounded-xl border text-left flex items-center justify-between transition-all min-h-[40px] ${
                          isSelected
                            ? 'border-teal-600 bg-teal-50 text-teal-900 font-bold ring-1 ring-teal-500'
                            : 'border-slate-200 hover:border-slate-300 text-slate-800 bg-white'
                        }`}
                      >
                        <div>
                          <span className="block font-semibold">
                            {start.toLocaleDateString('en-IN', {
                              weekday: 'short',
                              day: 'numeric',
                              month: 'short',
                            })}
                          </span>
                          <span className="block text-[11px] text-slate-500 font-mono">
                            {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                          </span>
                        </div>
                        {isSelected && <Check className="w-4 h-4 text-teal-600" />}
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Cancel Mode: Reason text */}
          {!isReschedule && (
            <div className="space-y-1">
              <label className="font-bold text-slate-700 uppercase tracking-wider block">
                Reason for Cancellation:
              </label>
              <textarea
                rows={2}
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                placeholder="Specify reason for cancelling appointment..."
                className="w-full p-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>
          )}

          {/* Action buttons */}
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
              isLoading={isSubmitting}
              disabled={isWithin4Hours || (isReschedule && !selectedSlotId)}
              className={`min-h-[44px] px-6 shadow-md ${
                !isReschedule ? 'bg-red-600 hover:bg-red-700' : 'bg-teal-600 hover:bg-teal-700'
              }`}
            >
              {isReschedule ? 'Confirm Reschedule' : 'Confirm Cancellation'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default RescheduleCancelModal;
