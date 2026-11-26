import React, { useState } from 'react';
import { X, UserCheck, Shield, CheckCircle2, User } from 'lucide-react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { NAVIGATOR_LIST, navigatorApi } from '../../api/navigatorApi.js';
import { useToast } from '../common/Toast.jsx';

export const AssignNavigatorModal = ({
  isOpen,
  onClose,
  patient,
  onAssigned,
}) => {
  const { addToast } = useToast();

  const [selectedNavId, setSelectedNavId] = useState(NAVIGATOR_LIST[0]._id);
  const [notes, setNotes] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen || !patient) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await navigatorApi.assignNavigator({
        patientId: patient.patientId || patient._id,
        navigatorId: selectedNavId,
        notes,
      });

      const selectedNav = NAVIGATOR_LIST.find((n) => n._id === selectedNavId);
      addToast(`Assigned to ${selectedNav?.name || 'Navigator'}.`, 'success');

      if (onAssigned) {
        onAssigned(selectedNav?.name);
      }
      onClose();
    } catch (err) {
      addToast(err.message || 'Failed to assign navigator.', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="assign-nav-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-5 h-5 text-teal-600" />
            <div>
              <h2 id="assign-nav-title" className="text-base font-bold text-slate-900">
                Assign Community Navigator
              </h2>
              <p className="text-xs text-slate-500 font-telugu">
                కమ్యూనిటీ పేషెంట్ నేవిగేటర్‌ను కేటాయించండి
              </p>
            </div>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs">
          <span className="font-bold text-slate-800 text-sm block">{patient.name}</span>
          <span className="text-slate-500">
            {patient.patientCode} • Mandal: {patient.mandal} • Currently: {patient.stage}
          </span>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4 text-xs">
          <div className="space-y-2">
            <label className="font-semibold text-slate-700 block">Select Designated Navigator:</label>
            <div className="space-y-2" data-testid="navigators-list-select">
              {NAVIGATOR_LIST.map((nav) => {
                const isSelected = selectedNavId === nav._id;
                return (
                  <label
                    key={nav._id}
                    className={`flex items-center justify-between p-3 rounded-xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-brand-teal bg-teal-50 ring-2 ring-teal-500/20 font-bold text-slate-900 shadow-xs'
                        : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <input
                        type="radio"
                        name="navigator"
                        value={nav._id}
                        checked={isSelected}
                        onChange={() => setSelectedNavId(nav._id)}
                        className="text-teal-600 focus:ring-teal-500"
                      />
                      <div>
                        <span className="block text-xs font-bold text-slate-900">{nav.name}</span>
                        <span className="block text-[11px] text-slate-500 font-normal">
                          {nav.mandal} Mandal • Active Caseload: {nav.activeCases}
                        </span>
                      </div>
                    </div>
                    <Badge variant="neutral" size="sm">
                      {nav.phone}
                    </Badge>
                  </label>
                );
              })}
            </div>
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Handover Instructions / Notes:</label>
            <textarea
              rows={2}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Patient requires ASHA escort due to dialect; prioritize feeder transit booking..."
              className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={loading}
              className="min-h-[44px]"
            >
              Cancel
            </Button>
            <Button
              type="submit"
              variant="primary"
              disabled={loading}
              className="min-h-[44px]"
              data-testid="confirm-assign-nav-btn"
            >
              {loading ? 'Assigning...' : 'Confirm Assignment'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AssignNavigatorModal;
