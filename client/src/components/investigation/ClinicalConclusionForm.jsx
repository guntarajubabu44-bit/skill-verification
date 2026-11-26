import React, { useState } from 'react';
import {
  ShieldAlert,
  AlertCircle,
  FileCheck2,
  CheckCircle2,
  Lock,
  Stethoscope,
  Info,
} from 'lucide-react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { CONCLUSION_CATEGORIES, investigationApi } from '../../api/investigationApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../common/Toast.jsx';

export const ClinicalConclusionForm = ({
  patientId = 'pat-001',
  availableInvestigations = [],
  onConclusionSaved,
}) => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [category, setCategory] = useState('clinical_suspicion');
  const [selectedInvestigationId, setSelectedInvestigationId] = useState('');
  const [anatomicalSite, setAnatomicalSite] = useState('Right Buccal Mucosa');
  const [clinicalFindings, setClinicalFindings] = useState('');
  const [icdCode, setIcdCode] = useState('K13.21');
  const [provisionalRecommendation, setProvisionalRecommendation] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  const isClinician = user?.role === 'mo' || user?.role === 'specialist' || user?.role === 'admin';

  // If user is Diagnostic Facility Staff or Patient, strictly block access and do not show form
  if (!isClinician) {
    return (
      <div
        data-testid="clinical-conclusion-blocked-view"
        className="p-6 bg-slate-50 border border-slate-200 rounded-2xl text-center space-y-2"
      >
        <Lock className="w-8 h-8 text-slate-400 mx-auto" />
        <h3 className="text-sm font-bold text-slate-800">
          Clinical Diagnosis Restricted to Medical Officers & Specialists
        </h3>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Diagnostic facility staff and non-clinicians are restricted from recording or viewing
          definitive clinical diagnoses. Please contact the attending Medical Officer or Oncology Specialist.
        </p>
      </div>
    );
  }

  // Filter available investigations to find eligible pathology reports (biopsy or histopathology with report)
  const eligiblePathologyReports = availableInvestigations.filter(
    (inv) =>
      (inv.type === 'biopsy' || inv.type === 'histopathology') &&
      inv.report &&
      inv.report.fileName
  );

  const selectedCategoryObj = CONCLUSION_CATEGORIES.find((c) => c.id === category);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess(false);

    if (!clinicalFindings.trim() || clinicalFindings.trim().length < 5) {
      setError('Please provide detailed clinical findings (at least 5 characters).');
      return;
    }

    // MANDATORY GUARD: Pathology-confirmed malignancy requires selecting a linked pathology report
    if (category === 'pathology_confirmed_malignancy') {
      if (!selectedInvestigationId) {
        setError(
          'A linked pathology report is strictly required for pathology-confirmed malignancy. Select an eligible biopsy or histopathology report.'
        );
        return;
      }
    }

    const linkedInv = availableInvestigations.find((inv) => inv._id === selectedInvestigationId);

    try {
      setLoading(true);
      const conclusion = await investigationApi.createClinicalConclusion({
        patientId,
        category,
        anatomicalSite,
        clinicalFindings,
        icdCode,
        investigationId: selectedCategoryObj?.requiresPathology ? selectedInvestigationId : undefined,
        pathologyReportRef: selectedCategoryObj?.requiresPathology ? linkedInv?.report?.fileName : undefined,
        provisionalRecommendation,
      });

      setSuccess(true);
      addToast('Clinical conclusion successfully signed and recorded.', 'success');
      if (onConclusionSaved) {
        onConclusionSaved(conclusion);
      }
    } catch (err) {
      setError(err.messageEn || err.message || 'Failed to establish clinical conclusion.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      data-testid="clinical-conclusion-form-container"
      className="bg-white rounded-2xl border border-slate-200/80 shadow-sm p-6 space-y-6"
    >
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-slate-100 pb-3">
        <div className="flex items-center gap-2">
          <Stethoscope className="w-5 h-5 text-teal-600" />
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              Clinical Conclusion & Staging Formulation
            </h2>
            <p className="text-xs text-slate-500 font-telugu">
              వైద్య నిర్ణయం మరియు రోగ నిర్ధారణ ముగింపు (వైద్యాధికారులు / నిపుణులు మాత్రమే)
            </p>
          </div>
        </div>
        <Badge variant="primary" size="sm">
          Clinician Signature Authority: {user?.fullName || 'Attending MO'}
        </Badge>
      </div>

      {/* Mandatory Persistent Info Text */}
      <div
        data-testid="persistent-clinical-info-banner"
        className="p-3.5 bg-amber-50 border border-amber-300 rounded-xl text-xs text-amber-950 flex items-start gap-2.5 shadow-sm"
      >
        <ShieldAlert className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-bold text-amber-950">
            A photograph or AI flag does not replace biopsy or pathology when clinically indicated.
          </p>
          <p className="font-telugu text-[11px] text-amber-800">
            వైద్యపరంగా అవసరమైనప్పుడు ఒక ఫోటో లేదా AI సూచిక బయాప్సీ లేదా పాథాలజీకి ప్రత్యామ్నాయం కాదు.
          </p>
        </div>
      </div>

      {error && (
        <div
          data-testid="conclusion-error-alert"
          className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1"
        >
          <div className="flex items-center gap-2 font-bold text-rose-900">
            <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            <span>Formulation Blocked</span>
          </div>
          <p>{error}</p>
        </div>
      )}

      {success && (
        <div className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-teal-600" />
          <span>Clinical conclusion recorded in patient longitudinal health record.</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-5 text-xs">
        {/* Category Radio Group with Distinct Help Text */}
        <div className="space-y-2">
          <label className="font-bold text-slate-800 text-sm block">
            Diagnostic Category Formulation <span className="text-rose-500">*</span>:
          </label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3" data-testid="conclusion-categories-list">
            {CONCLUSION_CATEGORIES.map((cat) => {
              const isSelected = category === cat.id;
              return (
                <label
                  key={cat.id}
                  className={`flex flex-col p-4 rounded-xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-brand-teal bg-teal-50/70 ring-2 ring-teal-500/20 shadow-sm'
                      : 'border-slate-200 bg-white hover:bg-slate-50'
                  }`}
                  data-testid={`category-card-${cat.id}`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-slate-900 text-xs">{cat.labelEn}</span>
                    <input
                      type="radio"
                      name="clinicalCategory"
                      value={cat.id}
                      checked={isSelected}
                      onChange={(e) => {
                        setCategory(e.target.value);
                        setError('');
                      }}
                      className="text-teal-600 focus:ring-teal-500"
                    />
                  </div>
                  <span className="text-[10px] text-teal-800 font-telugu mt-0.5 block">
                    {cat.labelTe}
                  </span>
                  {/* Explanatory Help Text */}
                  <p className="text-[11px] text-slate-600 mt-2 leading-relaxed bg-white/70 p-2 rounded-lg border border-slate-100">
                    <Info className="w-3.5 h-3.5 inline text-slate-400 mr-1" />
                    {cat.descriptionEn}
                  </p>
                </label>
              );
            })}
          </div>
        </div>

        {/* Pathology Link Section: Active only if Pathology-Confirmed Malignancy is chosen */}
        {selectedCategoryObj?.requiresPathology && (
          <div
            data-testid="pathology-link-section"
            className="p-4 bg-teal-50/50 border border-teal-200 rounded-xl space-y-2"
          >
            <div className="flex items-center gap-2">
              <FileCheck2 className="w-4 h-4 text-teal-700" />
              <label className="font-bold text-teal-950 block">
                Link Verified Pathology Report <span className="text-rose-500">*</span>:
              </label>
            </div>
            <p className="text-[11px] text-teal-800">
              Pathology-confirmed malignancy requires objective histological confirmation. Select an
              uploaded biopsy or histopathology report.
            </p>

            <select
              data-testid="pathology-report-select"
              aria-label="Link Verified Pathology Report"
              value={selectedInvestigationId}
              onChange={(e) => {
                setSelectedInvestigationId(e.target.value);
                setError('');
              }}
              className="w-full px-3 py-2.5 rounded-xl border border-teal-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              <option value="">-- Select Verified Pathology Report --</option>
              {eligiblePathologyReports.map((inv) => (
                <option key={inv._id} value={inv._id}>
                  {inv.orderNumber} • {inv.type.toUpperCase()} • File: {inv.report?.fileName} (
                  {new Date(inv.report?.receivedAt).toLocaleDateString()})
                </option>
              ))}
            </select>

            {eligiblePathologyReports.length === 0 && (
              <p className="text-[11px] text-rose-600 font-semibold" data-testid="no-pathology-warning">
                No uploaded pathology reports found for this case. Order or upload a biopsy report
                before confirming malignancy.
              </p>
            )}
          </div>
        )}

        {/* Anatomical Site & ICD-10 */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">Anatomical Site:</label>
            <input
              type="text"
              value={anatomicalSite}
              onChange={(e) => setAnatomicalSite(e.target.value)}
              placeholder="e.g. Right buccal mucosa, Left lateral tongue"
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            />
          </div>

          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">ICD-10 Diagnostic Code:</label>
            <select
              value={icdCode}
              onChange={(e) => setIcdCode(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
            >
              <option value="K13.21">K13.21 - Leukoplakia of oral mucosa</option>
              <option value="K13.22">K13.22 - Erythroplakia</option>
              <option value="K13.5">K13.5 - Oral submucous fibrosis (OSMF)</option>
              <option value="C06.0">C06.0 - Malignant neoplasm of cheek mucosa</option>
              <option value="C02.9">C02.9 - Malignant neoplasm of tongue</option>
              <option value="K13.7">K13.7 - Other and unspecified lesions of oral mucosa</option>
            </select>
          </div>
        </div>

        {/* Clinical Findings & Detailed Rationale */}
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">
            Clinical Examination Findings & Rationale <span className="text-rose-500">*</span>:
          </label>
          <textarea
            rows={3}
            data-testid="clinical-findings-textarea"
            value={clinicalFindings}
            onChange={(e) => setClinicalFindings(e.target.value)}
            placeholder="Record definitive clinical signs, size of lesion, induration, lymph node involvement, and diagnostic correlation..."
            className="w-full p-3 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
          />
        </div>

        {/* Provisional Recommendation */}
        <div className="space-y-1">
          <label className="font-semibold text-slate-700 block">
            Provisional Management Recommendation:
          </label>
          <input
            type="text"
            value={provisionalRecommendation}
            onChange={(e) => setProvisionalRecommendation(e.target.value)}
            placeholder="e.g. Schedule surgical excision, initiate habit cessation, refer for RT"
            className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[44px]"
          />
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-end pt-2">
          <Button
            type="submit"
            variant="primary"
            disabled={loading}
            className="min-h-[44px] px-6"
            data-testid="submit-conclusion-btn"
          >
            {loading ? 'Signing Conclusion...' : 'Sign & Record Clinical Conclusion'}
          </Button>
        </div>
      </form>
    </div>
  );
};

export default ClinicalConclusionForm;
