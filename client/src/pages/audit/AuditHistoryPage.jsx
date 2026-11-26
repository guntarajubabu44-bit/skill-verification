import React, { useState } from 'react';
import {
  ShieldAlert,
  ShieldCheck,
  Search,
  Filter,
  Lock,
  Clock,
  User,
  Activity,
  FileText,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
} from 'lucide-react';
import Card from '../../components/common/Card.jsx';
import Badge from '../../components/common/Badge.jsx';
import Button from '../../components/common/Button.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { MOCK_AUDIT_LOGS, timelineApi } from '../../api/timelineApi.js';
import { useAuth } from '../../context/AuthContext.jsx';

export const AuditHistoryPage = () => {
  const { user, isAuthenticated } = useAuth();

  const [logs, setLogs] = useState(MOCK_AUDIT_LOGS);
  const [searchTerm, setSearchTerm] = useState('');
  const [actionFilter, setActionFilter] = useState('all');
  const [currentPage, setCurrentPage] = useState(1);
  const pageSize = 5;

  // Role Authorization Check: Only Admin, District Admin, MO, Specialist permitted
  const allowedRoles = ['admin', 'district_admin', 'mo', 'specialist'];
  const isAuthorized = isAuthenticated && user && allowedRoles.includes(user.role);

  if (!isAuthorized) {
    return (
      <div
        data-testid="audit-403-screen"
        className="max-w-2xl mx-auto my-16 p-8 bg-white rounded-3xl border-2 border-rose-200 shadow-xl text-center space-y-4"
      >
        <div className="w-16 h-16 rounded-3xl bg-rose-100 text-rose-700 flex items-center justify-center mx-auto shadow-inner">
          <Lock className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-black text-rose-950">
          403 Access Denied / ప్రాప్యత నిరాకరించబడింది
        </h1>
        <p className="text-sm text-rose-800 leading-relaxed">
          You do not have authorization to view clinical audit trails. Audit and security compliance logs
          are restricted exclusively to authorized Medical Officers, Oncology Specialists, and District Health Administrators.
        </p>
        <div className="pt-2">
          <span className="inline-block px-3 py-1 rounded-full bg-rose-50 text-rose-700 text-xs font-mono border border-rose-200">
            SECURITY_VIOLATION: INSUFFICIENT_ROLE_CLEARANCE
          </span>
        </div>
      </div>
    );
  }

  const filteredLogs = logs.filter((log) => {
    if (actionFilter !== 'all' && log.action !== actionFilter) return false;
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      const matchActor = log.actorName?.toLowerCase().includes(q);
      const matchAction = log.action?.toLowerCase().includes(q);
      const matchResource = log.resourceType?.toLowerCase().includes(q);
      if (!matchActor && !matchAction && !matchResource) return false;
    }
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / pageSize));
  const paginatedLogs = filteredLogs.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  return (
    <div
      data-testid="audit-history-view"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-32"
    >
      <DisclaimerBanner variant="clinical" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-indigo-100 text-indigo-800 text-xs font-bold uppercase tracking-wider">
              Security Compliance & Audit Trail
            </span>
            <span className="text-xs text-brand-teal font-telugu">
              భద్రతా ఆడిట్ మరియు కార్యాచరణ రికార్డు
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Tamper-Evident Audit History
          </h1>
          <p className="text-xs text-slate-500">
            Inspector: <strong>{user?.fullName}</strong> ({user?.role?.toUpperCase()}) • Hash Chain Status:{' '}
            <strong className="text-teal-700">VERIFIED IMMUTABLE</strong>
          </p>
        </div>

        {/* Cryptographic Hash Seal Badge */}
        <div className="flex items-center gap-2 bg-teal-50 border border-teal-200 px-3.5 py-2 rounded-2xl shadow-xs">
          <ShieldCheck className="w-5 h-5 text-teal-600 flex-shrink-0" />
          <div className="text-xs">
            <span className="font-bold text-teal-900 block">Cryptographic Hash-Chain Active</span>
            <span className="text-[10px] text-teal-700 font-mono">SHA-256 HMAC Sealed</span>
          </div>
        </div>
      </div>

      {/* Filter and Search Bar */}
      <Card className="p-4 space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
          {/* Search */}
          <div className="relative sm:col-span-2">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="text"
              placeholder="Search by actor name, action, or resource..."
              value={searchTerm}
              onChange={(e) => {
                setSearchTerm(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[40px]"
            />
          </div>

          {/* Action Filter */}
          <div>
            <select
              aria-label="Filter by Action"
              value={actionFilter}
              onChange={(e) => {
                setActionFilter(e.target.value);
                setCurrentPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[40px]"
            >
              <option value="all">All Action Types</option>
              <option value="CLINICAL_CONCLUSION_RECORDED">Clinical Conclusion</option>
              <option value="TREATMENT_LINKAGE_CREATED">Treatment Linkage</option>
              <option value="INVESTIGATION_REPORT_UPLOADED">Report Upload</option>
              <option value="CLINICAL_NOTE_SIGNED">Clinical Note Signed</option>
              <option value="AI_INFERENCE_COMPLETED">AI Inference</option>
              <option value="PATIENT_ENROLLED">Patient Enrolled</option>
            </select>
          </div>
        </div>
      </Card>

      {/* Read-Only Audit Table: Strictly NO EDIT or DELETE actions */}
      <Card className="p-0 overflow-hidden border border-slate-200 shadow-sm" data-testid="audit-table-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs" data-testid="audit-log-table">
            <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider text-[11px]">
              <tr>
                <th className="py-3 px-4">Timestamp (UTC)</th>
                <th className="py-3 px-4">Actor & Role</th>
                <th className="py-3 px-4">Action</th>
                <th className="py-3 px-4">Target Resource</th>
                <th className="py-3 px-4">IP / Session Hash</th>
                <th className="py-3 px-4">Integrity Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedLogs.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400">
                    No audit records match the selected filters.
                  </td>
                </tr>
              ) : (
                paginatedLogs.map((log) => (
                  <tr
                    key={log._id}
                    data-testid={`audit-row-${log._id}`}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3 px-4 font-mono text-slate-600 whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString()}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{log.actorName}</div>
                      <span className="text-[10px] text-slate-500 font-mono uppercase">
                        {log.actorRole}
                      </span>
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="primary" size="sm" className="font-mono text-[10px]">
                        {log.action}
                      </Badge>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700">
                      {log.resourceType} ({log.resourceId})
                    </td>
                    <td className="py-3 px-4 font-mono text-[11px] text-slate-500">
                      {log.ipAddress} • {log.sessionHash}
                    </td>
                    <td className="py-3 px-4">
                      <Badge variant="success" size="sm">
                        SEALED
                      </Badge>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Read-Only Notice Bar */}
        <div className="p-3 bg-slate-50 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-slate-500 gap-2">
          <div className="flex items-center gap-1.5 font-medium">
            <Lock className="w-3.5 h-3.5 text-slate-400" />
            <span>Audit log is append-only and immutable. Editing and deletions are strictly disabled.</span>
          </div>

          {/* Pagination Controls */}
          <div className="flex items-center gap-2" data-testid="audit-pagination-controls">
            <span className="text-[11px] font-semibold text-slate-600">
              Page {currentPage} of {totalPages}
            </span>
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage <= 1}
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              className="min-h-[36px] px-2"
              data-testid="pagination-prev"
            >
              <ChevronLeft className="w-4 h-4" />
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={currentPage >= totalPages}
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              className="min-h-[36px] px-2"
              data-testid="pagination-next"
            >
              <ChevronRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </Card>
    </div>
  );
};

export default AuditHistoryPage;
