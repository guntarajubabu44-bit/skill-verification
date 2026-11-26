import React, { useState } from 'react';
import { Building2, Calendar, Activity, CheckCircle2, AlertCircle } from 'lucide-react';
import Button from '../common/Button.jsx';
import { MOCK_FACILITIES } from '../../api/referralApi.js';
import { investigationApi } from '../../api/investigationApi.js';
import { useToast } from '../common/Toast.jsx';

export const TREATMENT_STATUSES = [
  { id: 'planned', labelEn: 'Planned / Pre-Op Evaluation', labelTe: 'ప్రణాళిక చేయబడింది' },
  { id: 'initiated', labelEn: 'Initiated', labelTe: 'ప్రారంభించబడింది' },
  { id: 'in_progress', labelEn: 'In Progress (Active Therapy)', labelTe: 'చికిత్స కొనసాగుతోంది' },
  { id: 'completed', labelEn: 'Completed', labelTe: 'పూర్తయింది' },
  { id: 'defaulted', labelEn: 'Defaulter / Lost to Follow-up', labelTe: 'హాజరుకాని రోగి' },
  { id: 'referred_higher_center', labelEn: 'Referred to Apex Regional Center', labelTe: 'ఉన్నత కేంద్రానికి రిఫర్' },
];

export const TREATMENT_TYPES = [
  { id: 'surgery', labelEn: 'Surgical Resection / Excision', labelTe: 'శస్త్రచికిత్స' },
  { id: 'radiation', labelEn: 'Radiation Therapy', labelTe: 'రేడియేషన్ థెరపీ' },
  { id: 'chemotherapy', labelEn: 'Chemotherapy / Systemic', labelTe: 'కీమోథెరపీ' },
  { id: 'multimodal', labelEn: 'Multimodal (Surgery + Chemo/RT)', labelTe: 'బహుళ చికిత్స' },
  { id: 'palliative', labelEn: 'Palliative & Pain Management', labelTe: 'ఉపశమన సంరక్షణ' },
  { id: 'observation_and_followup', labelEn: 'Cessation Support & Observation', labelTe: 'పరిశీలన & కౌన్సిలింగ్' },
];

export const TreatmentLinkageForm = ({
  patientId = 'pat-001',
  existingLinkage = null,
  onLinkageSaved,
}) => {
  const { addToast } = useToast();

  const [facilityId, setFacilityId] = useState(existingLinkage?.facilityId || 'fac-001');
  const [treatmentType, setTreatmentType] = useState(existingLinkage?.treatmentType || 'surgery');
  const [status, setStatus] = useState(existingLinkage?.status || 'planned');
  const [initiationDate, setInitiationDate] = useState(
    existingLinkage?.initiationDate || new Date().toISOString().split('T')[0]
  );
  const [treatingOncologist, setTreatingOncologist] = useState(
    existingLinkage?.treatingOncologist || 'Dr. A. K. Rao (Head & Neck Surgical Oncology)'
  );
  const [financialScheme, setFinancialScheme] = useState(
    existingLinkage?.financialScheme || 'aarogyasri'
  );
  const [notes, setNotes] = useState(existingLinkage?.notes || '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [savedSuccess, setSavedSuccess] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!facilityId) {
      setError('Please select a designated treatment facility.');
      return;
    }
    if (!initiationDate) {
      setError('Please specify a valid initiation date.');
      return;
    }

    try {
      setLoading(true);
      setError('');
      const linkage = await investigationApi.createTreatmentLinkage({
        patientId,
        facilityId,
        treatmentType,
        status,
        initiationDate,
        treatingOncologist,
        financialScheme,
        notes,
      });

      setSavedSuccess(true);
      addToast('Oncology treatment linkage successfully recorded.', 'success');
      if (onLinkageSaved) {
        onLinkageSaved(linkage);
      }
    } catch (err) {
      setError(err.message || 'Failed to save treatment linkage.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-testid="treatment-linkage-form-container"
      className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-5"
    >
      <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
        <Activity className="w-5 h-5 text-teal-600" />
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Tertiary Treatment Linkage & Protocol Tracking
          </h2>
          <p className="text-xs text-slate-500 font-telugu">
            క్యాన్సర్ చికిత్స అనుసంధానం మరియు పురోగతి నమోదు
          </p>
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {savedSuccess && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600" />
          <span>Treatment protocol linked to patient master oncology record.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4 text-xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Treatment Facility */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Designated Treatment Facility <span className="text-rose-500">*</span>:
            </label>
            <select
              value={facilityId}
              onChange={(e) => setFacilityId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              {MOCK_FACILITIES.map((fac) => (
                <option key={fac._id} value={fac._id}>
                  {fac.name} ({fac.district})
                </option>
              ))}
            </select>
          </div>

          {/* Initiation Date */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Treatment Initiation Date <span className="text-rose-500">*</span>:
            </label>
            <input
              type="date"
              data-testid="treatment-initiation-date-input"
              value={initiationDate}
              onChange={(e) => setInitiationDate(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Treatment Modality */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Treatment Modality:</label>
            <select
              value={treatmentType}
              onChange={(e) => setTreatmentType(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              {TREATMENT_TYPES.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.labelEn}
                </option>
              ))}
            </select>
          </div>

          {/* Status */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Treatment Linkage Status <span className="text-rose-500">*</span>:
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              {TREATMENT_STATUSES.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.labelEn}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Treating Oncologist */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Treating Oncologist / Team:</label>
            <input
              type="text"
              value={treatingOncologist}
              onChange={(e) => setTreatingOncologist(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            />
          </div>

          {/* Financial Scheme */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Financial Scheme / Coverage:</label>
            <select
              value={financialScheme}
              onChange={(e) => setFinancialScheme(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              <option value="aarogyasri">Dr. YSR Aarogyasri (Zero Out-of-Pocket Tribal Scheme)</option>
              <option value="pmjay">Ayushman Bharat - PMJAY</option>
              <option value="out_of_pocket">Out of Pocket / Private</option>
              <option value="other">Institutional / Free Charity</option>
            </select>
          </div>
        </div>

        {/* Regimen Notes */}
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">Protocol & Care Plan Notes:</label>
          <textarea
            rows={2}
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            placeholder="Record surgical date, chemotherapy cycle regimen, or patient navigator liaison..."
            className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
          />
        </div>

        <div className="flex items-center justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            className="min-h-[44px]"
            data-testid="submit-treatment-linkage-btn"
          >
            {loading ? 'Saving Linkage...' : 'Save Treatment Linkage'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default TreatmentLinkageForm;
