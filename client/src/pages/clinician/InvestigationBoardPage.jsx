import React, { useState } from 'react';
import {
  Stethoscope,
  FlaskConical,
  PlusCircle,
  FileCheck2,
  Clock,
  ShieldAlert,
  Search,
  Filter,
  AlertTriangle,
  User,
  Building2,
  FileText,
  X,
} from 'lucide-react';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import InvestigationPipeline from '../../components/investigation/InvestigationPipeline.jsx';
import OrderInvestigationModal from '../../components/investigation/OrderInvestigationModal.jsx';
import ReportUploadModal from '../../components/investigation/ReportUploadModal.jsx';
import ClinicalConclusionForm from '../../components/investigation/ClinicalConclusionForm.jsx';
import TreatmentLinkageForm from '../../components/investigation/TreatmentLinkageForm.jsx';
import {
  MOCK_INVESTIGATIONS,
  MOCK_CLINICAL_CONCLUSIONS,
  MOCK_TREATMENT_LINKAGES,
  investigationApi,
} from '../../api/investigationApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';

export const InvestigationBoardPage = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [investigations, setInvestigations] = useState(MOCK_INVESTIGATIONS);
  const [selectedInvestigation, setSelectedInvestigation] = useState(MOCK_INVESTIGATIONS[0]);
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [orderModalOpen, setOrderModalOpen] = useState(false);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);

  // Review Form State
  const [clinicalFindings, setClinicalFindings] = useState('');
  const [decision, setDecision] = useState('Confirmed High-Grade Dysplasia');
  const [nextAction, setNextAction] = useState('Schedule Wide Local Excision');
  const [submittingReview, setSubmittingReview] = useState(false);

  // State transitions
  const handleTransitionStatus = async (targetStatus) => {
    if (!selectedInvestigation) return;
    try {
      const updated = await investigationApi.updateInvestigationStatus(selectedInvestigation._id, {
        targetStatus,
      });

      setInvestigations((prev) =>
        prev.map((item) =>
          item._id === selectedInvestigation._id
            ? { ...item, status: targetStatus, stageTimestamps: { ...item.stageTimestamps, [`${targetStatus}At`]: new Date().toISOString() } }
            : item
        )
      );
      setSelectedInvestigation((prev) => ({
        ...prev,
        status: targetStatus,
      }));
      addToast(`Status successfully advanced to ${targetStatus.replace('_', ' ')}.`, 'success');
    } catch (err) {
      addToast(err.message || 'Status transition failed.', 'error');
    }
  };

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!selectedInvestigation) return;
    try {
      setSubmittingReview(true);
      await investigationApi.reviewInvestigation(selectedInvestigation._id, {
        clinicalFindings,
        decision,
        nextAction,
      });

      setInvestigations((prev) =>
        prev.map((item) =>
          item._id === selectedInvestigation._id
            ? {
                ...item,
                status: 'clinician_reviewed',
                clinicianReview: {
                  reviewedAt: new Date().toISOString(),
                  clinicalFindings,
                  decision,
                  nextAction,
                },
              }
            : item
        )
      );
      setSelectedInvestigation((prev) => ({
        ...prev,
        status: 'clinician_reviewed',
      }));

      addToast('Clinician review signed and logged.', 'success');
      setReviewModalOpen(false);
    } catch (err) {
      addToast(err.message || 'Failed to submit review.', 'error');
    } finally {
      setSubmittingReview(false);
    }
  };

  const filtered = investigations.filter((inv) => {
    if (typeFilter !== 'all' && inv.type !== typeFilter) return false;
    if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchName = inv.patient?.name?.toLowerCase().includes(q);
      const matchId = inv.orderNumber?.toLowerCase().includes(q);
      const matchSite = inv.anatomicalSite?.toLowerCase().includes(q);
      if (!matchName && !matchId && !matchSite) return false;
    }
    return true;
  });

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-32">
      <DisclaimerBanner variant="clinical" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold uppercase tracking-wider">
              Investigation Management Board
            </span>
            <span className="text-xs text-brand-teal font-telugu">
              పరిశోధనా నిర్వహణ మరియు చికిత్స ట్రాకింగ్
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Diagnostic & Treatment Tracking Board
          </h1>
          <p className="text-xs text-slate-500">
            Role: <strong>{user?.fullName || 'Clinician'}</strong> ({user?.role?.toUpperCase()}) • ITDA Paderu Oncology Network
          </p>
        </div>

        <Button
          variant="primary"
          onClick={() => setOrderModalOpen(true)}
          className="min-h-[44px] shadow-sm flex items-center gap-2"
          data-testid="order-investigation-trigger"
        >
          <PlusCircle className="w-5 h-5" />
          <span>Order Investigation</span>
        </Button>
      </div>

      {/* Persistent Info Banner: Non-negotiable regulatory safety warning */}
      <div
        data-testid="persistent-clinician-board-disclaimer"
        className="p-4 bg-amber-50 border border-amber-300 rounded-2xl text-xs text-amber-950 flex items-start gap-3 shadow-sm"
      >
        <ShieldAlert className="w-6 h-6 text-amber-600 flex-shrink-0 mt-0.5" />
        <div className="space-y-1">
          <p className="font-bold text-sm text-amber-950">
            A photograph or AI flag does not replace biopsy or pathology when clinically indicated.
          </p>
          <p className="font-telugu text-xs text-amber-900">
            వైద్యపరంగా అవసరమైనప్పుడు ఒక ఫోటో లేదా AI సూచిక బయాప్సీ లేదా పాథాలజీకి ప్రత్యామ్నాయం కాదు.
            అనుమానాస్పద గాయాలకు ఖచ్చితమైన కణజాల నిర్ధారణ తప్పనిసరి.
          </p>
        </div>
      </div>

      {/* Main Grid: Orders Queue on left (4 cols), Selected Order Pipeline & Action on right (8 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Filterable Orders List */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">Assigned Orders Queue</h2>
              <span className="text-xs text-slate-500 font-mono">{filtered.length} Orders</span>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search patient, order code, or site..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[40px]"
              />
            </div>

            {/* Filters */}
            <div className="grid grid-cols-2 gap-2 text-xs">
              <select
                aria-label="Filter by Investigation Type"
                value={typeFilter}
                onChange={(e) => setTypeFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs min-h-[38px]"
              >
                <option value="all">All Types</option>
                <option value="biopsy">Biopsy</option>
                <option value="histopathology">Histopathology</option>
                <option value="clinical_reexam">Re-examination</option>
                <option value="ct">CT Scan</option>
                <option value="mri">MRI</option>
              </select>

              <select
                aria-label="Filter by Pipeline Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white text-slate-800 text-xs min-h-[38px]"
              >
                <option value="all">All Statuses</option>
                <option value="advised">Advised</option>
                <option value="scheduled">Scheduled</option>
                <option value="sample_collected">Sample Collected</option>
                <option value="report_pending">Report Pending</option>
                <option value="report_received">Report Received</option>
                <option value="clinician_reviewed">Clinician Reviewed</option>
              </select>
            </div>
          </Card>

          {/* Orders Card Stack */}
          <div className="space-y-3" data-testid="investigations-list">
            {filtered.map((inv) => {
              const isSelected = selectedInvestigation?._id === inv._id;
              return (
                <div
                  key={inv._id}
                  onClick={() => setSelectedInvestigation(inv)}
                  data-testid={`investigation-item-${inv._id}`}
                  className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                    isSelected
                      ? 'border-brand-teal bg-teal-50/40 ring-2 ring-teal-500/20 shadow-md'
                      : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-bold text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded">
                          {inv.orderNumber}
                        </span>
                        <Badge
                          variant={inv.priority === 'urgent' ? 'danger' : 'neutral'}
                          size="sm"
                        >
                          {inv.priority?.toUpperCase()}
                        </Badge>
                      </div>
                      <h3 className="text-sm font-bold text-slate-900 mt-1">
                        {inv.patient?.name} ({inv.patient?.approxAgeYears} Yrs • {inv.patient?.sex})
                      </h3>
                      <p className="text-xs text-slate-500">
                        {inv.anatomicalSite} • <strong className="uppercase">{inv.type}</strong>
                      </p>
                    </div>

                    <Badge
                      variant={
                        inv.status === 'report_received' || inv.status === 'clinician_reviewed'
                          ? 'success'
                          : 'primary'
                      }
                      size="sm"
                    >
                      {inv.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>

                  {inv.report && (
                    <div className="mt-2.5 pt-2 border-t border-slate-100 flex items-center gap-1.5 text-xs text-teal-800 font-medium">
                      <FileCheck2 className="w-3.5 h-3.5 text-teal-600" />
                      <span>Report Ready: {inv.report.fileName}</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Selected Order Deep-Dive & Clinical Pipeline */}
        <div className="lg:col-span-7 space-y-6">
          {selectedInvestigation && (
            <Card className="p-6 space-y-5" data-testid="selected-order-details-card">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                <div>
                  <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                    {selectedInvestigation.orderNumber}
                  </span>
                  <h2 className="text-xl font-black text-slate-900 mt-1">
                    {selectedInvestigation.type?.toUpperCase()} — {selectedInvestigation.anatomicalSite}
                  </h2>
                  <p className="text-xs text-slate-500">
                    Patient: <strong>{selectedInvestigation.patient?.name}</strong> • Facility: {selectedInvestigation.facility?.name}
                  </p>
                </div>

                <Badge
                  variant={selectedInvestigation.priority === 'urgent' ? 'danger' : 'neutral'}
                >
                  Priority: {selectedInvestigation.priority?.toUpperCase()}
                </Badge>
              </div>

              {/* Status Pipeline UI */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Diagnostic Lifecycle Pipeline
                </h3>
                <InvestigationPipeline
                  currentStatus={selectedInvestigation.status}
                  userRole={user?.role || 'specialist'}
                  onTransitionStatus={handleTransitionStatus}
                  onOpenUpload={() => setUploadModalOpen(true)}
                  onOpenReview={() => setReviewModalOpen(true)}
                />
              </div>

              {/* Clinical Indication */}
              <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 text-xs space-y-1">
                <span className="font-bold text-slate-700 block">Clinical Indication:</span>
                <p className="text-slate-600 leading-relaxed">
                  {selectedInvestigation.clinicalIndication || 'No clinical notes provided.'}
                </p>
              </div>

              {/* Attached Report (if available) */}
              {selectedInvestigation.report ? (
                <div
                  data-testid="attached-report-card"
                  className="p-4 bg-teal-50/60 border border-teal-200 rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-5 h-5 text-teal-700" />
                      <div>
                        <span className="font-bold text-xs text-teal-950 block">
                          Verified Laboratory Report
                        </span>
                        <span className="text-[11px] text-teal-800 font-mono">
                          {selectedInvestigation.report.fileName}
                        </span>
                      </div>
                    </div>
                    <Badge variant="success" size="sm">
                      VERIFIED
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 bg-white/70 p-2.5 rounded-lg border border-teal-100">
                    {selectedInvestigation.report.logisticsSummary}
                  </p>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                  No diagnostic report uploaded yet. Report required before clinical review.
                </div>
              )}
            </Card>
          )}

          {/* Clinical Conclusion Form (Clinicians only) */}
          <ClinicalConclusionForm
            patientId={selectedInvestigation?.patientId || 'pat-001'}
            availableInvestigations={investigations}
            onConclusionSaved={(concl) => {
              addToast('Clinical conclusion added to longitudinal case record.', 'success');
            }}
          />

          {/* Treatment Linkage Form */}
          <TreatmentLinkageForm
            patientId={selectedInvestigation?.patientId || 'pat-001'}
            onLinkageSaved={(linkage) => {
              addToast('Patient treatment protocol initiated.', 'success');
            }}
          />
        </div>
      </div>

      {/* Order Modal */}
      <OrderInvestigationModal
        isOpen={orderModalOpen}
        onClose={() => setOrderModalOpen(false)}
        prefilledPatient={selectedInvestigation?.patient}
        onOrderCreated={(newOrder) => {
          setInvestigations((prev) => [newOrder, ...prev]);
          setSelectedInvestigation(newOrder);
        }}
      />

      {/* Upload Modal */}
      <ReportUploadModal
        isOpen={uploadModalOpen}
        onClose={() => setUploadModalOpen(false)}
        investigation={selectedInvestigation}
        onUploadSuccess={(updated) => {
          setInvestigations((prev) =>
            prev.map((item) => (item._id === updated._id ? { ...item, ...updated } : item))
          );
          setSelectedInvestigation((prev) => ({ ...prev, ...updated }));
          setUploadModalOpen(false);
        }}
      />

      {/* Clinician Review Modal */}
      {reviewModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
        >
          <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-4">
            <div className="flex justify-between items-center border-b pb-3">
              <h3 className="font-bold text-slate-900 text-base">Record Clinician Findings & Decision</h3>
              <button
                onClick={() => setReviewModalOpen(false)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg min-h-[44px] min-w-[44px] flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleReviewSubmit} className="space-y-4 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Clinical Findings:</label>
                <textarea
                  rows={3}
                  value={clinicalFindings}
                  onChange={(e) => setClinicalFindings(e.target.value)}
                  placeholder="Review histopathological findings, cellular atypia, margins..."
                  className="w-full p-2.5 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Diagnostic Decision:</label>
                <input
                  type="text"
                  value={decision}
                  onChange={(e) => setDecision(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700 block">Recommended Next Action:</label>
                <input
                  type="text"
                  value={nextAction}
                  onChange={(e) => setNextAction(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl border border-slate-300 text-xs"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2 border-t">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setReviewModalOpen(false)}
                  className="min-h-[44px]"
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  disabled={submittingReview}
                  className="min-h-[44px]"
                >
                  {submittingReview ? 'Signing...' : 'Sign & Complete Review'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default InvestigationBoardPage;
