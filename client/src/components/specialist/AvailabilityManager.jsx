import React, { useState } from 'react';
import {
  Calendar as CalendarIcon,
  Clock,
  Plus,
  Trash2,
  CheckCircle2,
  AlertTriangle,
  X,
  Shield,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';

import Card from '../common/Card.jsx';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { useToast } from '../common/Toast.jsx';

export const AvailabilityManager = ({
  initialSlots = [],
  onCreateSlot,
  onDeleteSlot,
}) => {
  const { addToast } = useToast();
  const [slots, setSlots] = useState(initialSlots);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form State
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1); // default tomorrow
    return d.toISOString().split('T')[0];
  });
  const [startTime, setStartTime] = useState('10:00');
  const [endTime, setEndTime] = useState('10:30');
  const [formError, setFormError] = useState('');

  // Synchronize initialSlots if changed
  React.useEffect(() => {
    if (initialSlots && initialSlots.length > 0) {
      setSlots(initialSlots);
    }
  }, [initialSlots]);

  const handleOpenModal = () => {
    setFormError('');
    setIsModalOpen(true);
  };

  const handleCreateSlotSubmit = (e) => {
    e.preventDefault();
    setFormError('');

    const startDateTime = new Date(`${selectedDate}T${startTime}:00`);
    const endDateTime = new Date(`${selectedDate}T${endTime}:00`);
    const now = new Date();

    // 1. Past slot validation
    if (startDateTime <= now) {
      setFormError('Cannot create availability slots in the past. Please select a future date and time.');
      return;
    }

    // 2. Duration validation
    if (endDateTime <= startDateTime) {
      setFormError('Slot end time must be after start time.');
      return;
    }

    // 3. Overlap check against local slots
    const hasOverlap = slots.some((s) => {
      if (s.status === 'cancelled' || s.isDeleted) return false;
      const existingStart = new Date(s.startTime);
      const existingEnd = new Date(s.endTime);
      return existingStart < endDateTime && existingEnd > startDateTime;
    });

    if (hasOverlap) {
      setFormError('This slot overlaps with an existing availability slot.');
      return;
    }

    const newSlot = {
      _id: `slot-${Date.now()}`,
      startTime: startDateTime.toISOString(),
      endTime: endDateTime.toISOString(),
      status: 'available',
      isDeleted: false,
    };

    setSlots((prev) => [...prev, newSlot].sort((a, b) => new Date(a.startTime) - new Date(b.startTime)));
    if (onCreateSlot) onCreateSlot(newSlot);
    addToast('Availability slot added successfully.', 'success');
    setIsModalOpen(false);
  };

  const handleDeleteSlot = (slotId) => {
    setSlots((prev) => prev.filter((s) => s._id !== slotId));
    if (onDeleteSlot) onDeleteSlot(slotId);
    addToast('Slot removed from schedule.', 'info');
  };

  // Group slots by Day
  const now = new Date();
  const futureSlots = slots.filter((s) => new Date(s.endTime) > now && !s.isDeleted);
  const pastSlots = slots.filter((s) => new Date(s.endTime) <= now && !s.isDeleted);

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-5 rounded-3xl border border-slate-200 shadow-xs">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-2.5 py-0.5 rounded-full bg-teal-100 text-teal-800 text-xs font-bold uppercase tracking-wider">
              Specialist Roster
            </span>
            <span className="text-xs text-slate-500 font-telugu">
              నిపుణుల టెలిమెడిసిన్ స్లాట్‌ల నిర్వహణ
            </span>
          </div>
          <h2 className="text-xl font-black text-slate-900 mt-1">
            Weekly Teleconsultation Availability Calendar
          </h2>
          <p className="text-xs text-slate-500">
            Define recurring and one-off tele-oncology slots for PHC Medical Officers and peripheral health workers to book.
          </p>
        </div>

        <Button
          type="button"
          variant="primary"
          size="md"
          onClick={handleOpenModal}
          leftIcon={<Plus className="w-4 h-4" />}
          className="min-h-[44px] shadow-sm"
        >
          Add Availability Slot
        </Button>
      </div>

      {/* Slots List / Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {futureSlots.length === 0 ? (
          <div className="col-span-full py-12 text-center text-slate-400 bg-white rounded-3xl border border-dashed border-slate-300 space-y-2">
            <CalendarIcon className="w-10 h-10 text-slate-300 mx-auto" />
            <p className="text-sm font-bold text-slate-700">No Upcoming Slots Created</p>
            <p className="text-xs text-slate-400 max-w-sm mx-auto">
              Add your available teleconsultation hours so PHC doctors can refer patients for specialist review.
            </p>
          </div>
        ) : (
          futureSlots.map((slot) => {
            const start = new Date(slot.startTime);
            const end = new Date(slot.endTime);
            const isBooked = slot.status === 'booked';

            return (
              <Card
                key={slot._id}
                data-testid={`slot-card-${slot._id}`}
                className={`p-4 rounded-2xl transition-all border ${
                  isBooked
                    ? 'bg-amber-50/60 border-amber-200'
                    : 'bg-white border-slate-200 hover:border-teal-400'
                }`}
              >
                <div className="flex items-start justify-between gap-2 border-b border-slate-100 pb-3">
                  <div className="space-y-0.5">
                    <span className="text-xs font-bold text-slate-800 block">
                      {start.toLocaleDateString('en-IN', {
                        weekday: 'short',
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </span>
                    <div className="flex items-center gap-1.5 text-xs text-slate-600 font-mono">
                      <Clock className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                      <span>
                        {start.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} -{' '}
                        {end.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                  </div>

                  <Badge variant={isBooked ? 'warning' : 'success'} size="sm">
                    {isBooked ? 'Booked' : 'Available'}
                  </Badge>
                </div>

                <div className="pt-3 flex items-center justify-between text-xs">
                  <span className="text-[11px] text-slate-400 font-mono">
                    ID: {slot._id.slice(-6)}
                  </span>

                  {!isBooked && (
                    <button
                      type="button"
                      aria-label={`Delete slot ${slot._id}`}
                      onClick={() => handleDeleteSlot(slot._id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors min-h-[36px] min-w-[36px] flex items-center justify-center"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </Card>
            );
          })
        )}
      </div>

      {/* Past Slots Accordion / Sub-panel */}
      {pastSlots.length > 0 && (
        <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200 text-xs text-slate-500 space-y-2">
          <div className="font-semibold text-slate-600 flex items-center gap-2">
            <Clock className="w-4 h-4 text-slate-400" />
            <span>Past / Elapsed Slots ({pastSlots.length})</span>
          </div>
          <p className="text-[11px]">
            Past slots are automatically locked and disabled for booking to maintain schedule integrity.
          </p>
        </div>
      )}

      {/* Add Slot Modal */}
      {isModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="add-slot-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/70 backdrop-blur-xs animate-in fade-in"
        >
          <div className="bg-white rounded-3xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center">
                  <CalendarIcon className="w-5 h-5" />
                </div>
                <div>
                  <h3 id="add-slot-modal-title" className="text-lg font-bold text-slate-900">
                    Create Availability Slot
                  </h3>
                  <p className="text-xs text-slate-500 font-telugu">
                    నూతన టెలిమెడిసిన్ సమయ స్లాట్ కేటాయింపు
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 min-h-[40px] min-w-[40px] flex items-center justify-center"
                aria-label="Close modal"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateSlotSubmit} className="space-y-4 text-xs">
              {/* Date Input */}
              <div className="space-y-1">
                <label className="font-bold text-slate-700 uppercase tracking-wider block">
                  Consultation Date:
                </label>
                <input
                  type="date"
                  aria-label="Consultation Date"
                  value={selectedDate}
                  min={new Date().toISOString().split('T')[0]}
                  onChange={(e) => setSelectedDate(e.target.value)}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[44px]"
                  required
                />
              </div>

              {/* Start and End Time */}
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider block">
                    Start Time:
                  </label>
                  <input
                    type="time"
                    aria-label="Start Time"
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[44px]"
                    required
                  />
                </div>
                <div className="space-y-1">
                  <label className="font-bold text-slate-700 uppercase tracking-wider block">
                    End Time:
                  </label>
                  <input
                    type="time"
                    aria-label="End Time"
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs bg-white text-slate-800 focus:ring-2 focus:ring-teal-500 focus:outline-none min-h-[44px]"
                    required
                  />
                </div>
              </div>

              {/* Error Message */}
              {formError && (
                <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-800 text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-red-600 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              {/* Submit / Cancel */}
              <div className="flex items-center justify-end gap-2 pt-2 border-t border-slate-100">
                <Button
                  type="button"
                  variant="outline"
                  size="md"
                  onClick={() => setIsModalOpen(false)}
                  className="min-h-[44px]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="md"
                  className="min-h-[44px] px-5"
                >
                  Confirm & Save Slot
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default AvailabilityManager;
