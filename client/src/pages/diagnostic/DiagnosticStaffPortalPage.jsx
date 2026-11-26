import React, { useState } from 'react';
import {
  FlaskConical,
  Upload,
  Calendar,
  Clock,
  CheckCircle2,
  FileCheck2,
  AlertTriangle,
  Lock,
  Search,
  Filter,
} from 'lucide-react';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import InvestigationPipeline from '../../components/investigation/InvestigationPipeline.jsx';
import ReportUploadModal from '../../components/investigation/ReportUploadModal.jsx';
import { MOCK_INVESTIGATIONS, investigationApi } from '../../api/investigationApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';

export const DiagnosticStaffPortalPage = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [investigations, setInvestigations] = useState(MOCK_INVESTIGATIONS);
  const [selectedInvestigation, setSelectedInvestigation] = useState(MOCK_INVESTIGATIONS[0]);
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');

  // Staff update logistics status
  const handleUpdateLogistics = async (targetStatus) => {
    if (!selectedInvestigation) return;
    try {
      await investigationApi.updateInvestigationStatus(selectedInvestigation._id, {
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
      addToast(`Logistics status updated to: ${targetStatus.replace('_', ' ')}`, 'success');
    } catch (err) {
      addToast(err.message || 'Failed to update logistics status.', 'error');
    }
  };

  const filtered = investigations.filter((inv) => {
    if (statusFilter !== 'all' && inv.status !== statusFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      if (!inv.patient?.name?.toLowerCase().includes(q) && !inv.orderNumber?.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  return (
    <div
      data-testid="diagnostic-staff-view"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-32"
    >
      <DisclaimerBanner variant="clinical" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wider">
              Diagnostic Laboratory Portal
            </span>
            <span className="text-xs text-brand-teal font-telugu">
              ల్యాబ్ మరియు పాథాలజీ సిబ్బంది పోర్టల్
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Diagnostic Orders & Report Intake Desk
          </h1>
          <p className="text-xs text-slate-500">
            Operator: <strong>{user?.fullName || 'Diagnostic Staff'}</strong> • Role:{' '}
            <strong className="uppercase">{user?.role || 'diagnostic_staff'}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-mono font-bold">
            Total Inflow: {filtered.length} Orders
          </span>
        </div>
      </div>

      {/* Role Restriction Banner: Staff cannot see or enter diagnoses */}
      <div
        data-testid="diagnostic-staff-rbac-notice"
        className="p-3.5 bg-slate-100 border border-slate-300 rounded-xl text-xs text-slate-700 flex items-center justify-between gap-3 shadow-sm"
      >
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-slate-500 flex-shrink-0" />
          <span>
            <strong>Role Restriction Enforced:</strong> Diagnostic facility staff manage specimen
            intake, logistics status, and report uploads. Clinical diagnoses and conclusions are
            restricted to Medical Officers and Specialists.
          </span>
        </div>
        <span className="text-[11px] font-telugu text-slate-500 hidden sm:block">
          రోగనిర్ధారణ వివరాలు వైద్యాధికారులకు మాత్రమే పరిమితం
        </span>
      </div>

      {/* Main Layout: Orders on Left, Pipeline & Upload on Right */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Assigned Orders */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-bold text-slate-800">Assigned Laboratory Orders</h2>
              <span className="text-xs text-slate-500 font-mono">{filtered.length} Orders</span>
            </div>

            {/* Search */}
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search patient or order number..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[40px]"
              />
            </div>

            {/* Status Filter */}
            <div className="space-y-1">
              <select
                aria-label="Filter by Status"
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[40px]"
              >
                <option value="all">All Pipeline Stages</option>
                <option value="advised">Advised</option>
                <option value="scheduled">Scheduled</option>
                <option value="sample_collected">Sample Collected</option>
                <option value="report_pending">Report Pending</option>
                <option value="report_received">Report Received</option>
              </select>
            </div>
          </Card>

          {/* Orders Stack */}
          <div className="space-y-3" data-testid="diagnostic-orders-list">
            {filtered.map((inv) => {
              const isSelected = selectedInvestigation?._id === inv._id;
              return (
                <div
                  key={inv._id}
                  onClick={() => setSelectedInvestigation(inv)}
                  data-testid={`diagnostic-order-item-${inv._id}`}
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
                        Specimen: <strong className="uppercase">{inv.type}</strong> • {inv.anatomicalSite}
                      </p>
                    </div>

                    <Badge
                      variant={
                        inv.status === 'report_received'
                          ? 'success'
                          : inv.status === 'sample_collected'
                          ? 'primary'
                          : 'warning'
                      }
                      size="sm"
                    >
                      {inv.status.replace('_', ' ').toUpperCase()}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right Column: Order Processing & Report Upload */}
        <div className="lg:col-span-7 space-y-6">
          {selectedInvestigation && (
            <Card className="p-6 space-y-5" data-testid="diagnostic-order-card">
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

              {/* Status Pipeline with diagnostic staff permissions */}
              <div className="space-y-2">
                <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider">
                  Laboratory Logistics Pipeline
                </h3>
                <InvestigationPipeline
                  currentStatus={selectedInvestigation.status}
                  userRole="diagnostic_staff"
                  onTransitionStatus={handleUpdateLogistics}
                  onOpenUpload={() => setUploadModalOpen(true)}
                />
              </div>

              {/* Upload Report Quick Action Box */}
              <div className="p-5 bg-teal-50/60 border border-teal-200 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <h4 className="text-sm font-bold text-teal-950 flex items-center gap-2">
                    <Upload className="w-4 h-4 text-teal-700" />
                    Attach Verified Diagnostic Report
                  </h4>
                  <p className="text-xs text-teal-800">
                    Upload official pathology/imaging findings (PDF/PNG/JPG). File will be quarantined
                    for malware scan.
                  </p>
                </div>

                <Button
                  variant="primary"
                  onClick={() => setUploadModalOpen(true)}
                  className="min-h-[44px] flex-shrink-0"
                  data-testid="open-upload-modal-trigger"
                >
                  Upload Report
                </Button>
              </div>

              {/* Existing Uploaded Report Display */}
              {selectedInvestigation.report ? (
                <div
                  data-testid="diagnostic-uploaded-report-section"
                  className="p-4 bg-white border border-slate-200 rounded-xl space-y-2"
                >
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <FileCheck2 className="w-5 h-5 text-teal-600" />
                      <div>
                        <span className="font-bold text-xs text-slate-900 block">
                          {selectedInvestigation.report.fileName}
                        </span>
                        <span className="text-[11px] text-slate-500 font-mono">
                          Uploaded: {new Date(selectedInvestigation.report.receivedAt).toLocaleString()}
                        </span>
                      </div>
                    </div>
                    <Badge variant="success" size="sm">
                      {selectedInvestigation.report.virusScanStatus?.toUpperCase() || 'SCAN CLEAN'}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600">
                    Logistics Summary: {selectedInvestigation.report.logisticsSummary}
                  </p>
                </div>
              ) : (
                <div className="p-4 bg-slate-50 border border-dashed border-slate-200 rounded-xl text-center text-xs text-slate-400">
                  No report uploaded for this order yet.
                </div>
              )}
            </Card>
          )}
        </div>
      </div>

      {/* Report Upload Modal */}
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
    </div>
  );
};

export default DiagnosticStaffPortalPage;
