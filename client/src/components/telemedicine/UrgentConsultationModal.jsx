import React, { useState } from 'react';
import {
  AlertTriangle,
  Phone,
  Video,
  Building2,
  Clock,
  ArrowRight,
  CheckCircle2,
  MapPin,
} from 'lucide-react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { useToast } from '../common/Toast.jsx';

export const UrgentConsultationModal = ({
  isOpen,
  onClose,
  patientName = 'Pangi Nani',
  patientCode = 'AD-GMD-00461',
}) => {
  const { addToast } = useToast();
  const [reason, setReason] = useState('Severe persistent oral pain and bleeding when chewing');
  const [preferredMode, setPreferredMode] = useState('video'); // 'video' | 'hospital_visit'
  const [notes, setNotes] = useState('');
  const [isSubmitted, setIsSubmitted] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = (e) => {
    e.preventDefault();
    setIsSubmitted(true);
    addToast('Urgent medical evaluation request transmitted to KGH Oncology & PHC G. Madugula.', 'warning');
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl border-2 border-red-400 animate-in zoom-in-95 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between pb-3 border-b border-red-100">
          <div className="flex items-center gap-2">
            <div className="w-9 h-9 rounded-xl bg-red-100 text-red-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-black text-lg text-slate-900">
                Urgent Consultation Request (Section 5.2)
              </h3>
              <p className="text-xs text-red-600 font-semibold font-telugu">
                అత్యవసర క్లినికల్ సంప్రదింపు అభ్యర్థన
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="text-slate-400 hover:text-slate-600 p-1 text-lg font-bold"
          >
            ✕
          </button>
        </div>

        {isSubmitted ? (
          <div className="space-y-4 text-center py-4">
            <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
              <CheckCircle2 className="w-8 h-8" />
            </div>
            <div>
              <h4 className="text-base font-extrabold text-slate-900">
                Urgent Request Transmitted
              </h4>
              <p className="text-xs text-slate-600 mt-1">
                Your urgent clinical request is broadcast to on-duty specialists at King George Hospital (KGH) and Area Hospital Paderu.
              </p>
            </div>

            <div className="bg-amber-50 p-4 rounded-2xl border border-amber-200 text-left space-y-2 text-xs">
              <div className="flex items-center justify-between font-bold text-amber-900">
                <span>Current Status:</span>
                <span className="text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded">
                  Pending Specialist Response
                </span>
              </div>
              <p className="text-slate-600 leading-relaxed">
                If you experience severe breathing difficulty, profuse bleeding, or sudden neck swelling, call free government emergency ambulance services immediately:
              </p>
              <div className="flex items-center gap-4 pt-1 font-bold text-red-700 text-sm">
                <span className="flex items-center gap-1.5">
                  <Phone className="w-4 h-4" /> 108 (Ambulance)
                </span>
                <span className="flex items-center gap-1.5">
                  <Phone className="w-4 h-4" /> 104 (Tribal Medical Helpline)
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="md"
              className="w-full bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs"
              onClick={onClose}
            >
              Back to Patient Dashboard
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 text-xs">
            <div className="p-3 bg-red-50/70 border border-red-200 rounded-xl text-red-900 leading-relaxed">
              <strong>Emergency Guidance:</strong> If your symptoms are life-threatening, do not wait for an online appointment. Proceed immediately to the nearest Community Health Centre or call <strong>108</strong>.
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Primary Acute Symptom / Reason for Urgent Care:
              </label>
              <select
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-red-500 focus:outline-none"
              >
                <option value="Severe persistent oral pain and bleeding when chewing">
                  Severe persistent oral pain and bleeding when chewing
                </option>
                <option value="Rapidly expanding white or red patch with ulceration">
                  Rapidly expanding white or red patch with ulceration
                </option>
                <option value="Inability to open mouth (Trismus <20mm)">
                  Inability to open mouth (Trismus &lt;20mm)
                </option>
                <option value="Severe difficulty swallowing liquids or solids (Dysphagia)">
                  Severe difficulty swallowing liquids or solids (Dysphagia)
                </option>
                <option value="Hard immovable lump or rapid swelling in neck/jaw">
                  Hard immovable lump or rapid swelling in neck/jaw
                </option>
              </select>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Preferred Urgent Care Format:
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => setPreferredMode('video')}
                  className={`p-3 rounded-xl border text-left flex items-center gap-2 transition-all ${
                    preferredMode === 'video'
                      ? 'border-red-500 bg-red-50/70 text-red-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Video className="w-4 h-4 text-red-600" />
                  <span>Urgent Video Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreferredMode('hospital_visit')}
                  className={`p-3 rounded-xl border text-left flex items-center gap-2 transition-all ${
                    preferredMode === 'hospital_visit'
                      ? 'border-red-500 bg-red-50/70 text-red-900 font-bold'
                      : 'border-slate-200 bg-white text-slate-600'
                  }`}
                >
                  <Building2 className="w-4 h-4 text-red-600" />
                  <span>Physical Hospital Visit</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block font-bold text-slate-700 mb-1">
                Additional Notes / Symptom Duration (Optional):
              </label>
              <textarea
                rows="2"
                placeholder="e.g. White patch bleeding since yesterday, burning on drinking water..."
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-red-500 focus:outline-none"
              />
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <Button type="button" variant="outline" size="sm" onClick={onClose}>
                Cancel
              </Button>
              <Button
                type="submit"
                variant="primary"
                size="sm"
                className="bg-red-600 hover:bg-red-700 text-white font-bold"
              >
                Submit Urgent Care Request
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};

export default UrgentConsultationModal;
