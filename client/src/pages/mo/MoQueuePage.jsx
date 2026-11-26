import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  Stethoscope,
  Filter,
  Search,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  MapPin,
  ArrowRight,
  ShieldAlert,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
  FileText,
  UserCheck,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { reviewApi } from '../../api/reviewApi.js';

export const MoQueuePage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();

  // Filters State
  const [statusFilter, setStatusFilter] = useState('all');
  const [priorityFilter, setPriorityFilter] = useState('all');
  const [villageSearch, setVillageSearch] = useState('');
  const [slaFilter, setSlaFilter] = useState('all'); // 'all', 'within_sla', 'breached'
  const [sortField, setSortField] = useState('slaAgeHours'); // 'slaAgeHours', 'priority'
  const [sortOrder, setSortOrder] = useState('desc'); // 'desc', 'asc'
  const [page, setPage] = useState(1);
  const limit = 5;

  // Mock initial queue data for demo / testing
  const mockQueue = [
    {
      screeningId: '6735e1234567890abcdef042',
      patient: {
        patientCode: 'AD-GMAD-2026-0042',
        name: 'Korra Devudu',
        approxAgeYears: 46,
        sex: 'male',
        address: { village: 'Nurmati', mandal: 'G. Madugula', phc: 'PHC G. Madugula' },
      },
      status: 'submitted',
      priorityHint: 'urgent',
      submittedAt: new Date(Date.now() - 32 * 60 * 60 * 1000).toISOString(), // 32 hrs ago -> Breached SLA for urgent
      slaAgeHours: 32,
      phcId: 'PHC_GMAD',
      imageCount: 5,
      latestAI: {
        state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        confidence: 0.84,
      },
    },
    {
      screeningId: '6735e1234567890abcdef043',
      patient: {
        patientCode: 'AD-GMAD-2026-0043',
        name: 'Pangi Somamma',
        approxAgeYears: 52,
        sex: 'female',
        address: { village: 'G. Madugula', mandal: 'G. Madugula', phc: 'PHC G. Madugula' },
      },
      status: 'under_review',
      priorityHint: 'soon',
      submittedAt: new Date(Date.now() - 14 * 60 * 60 * 1000).toISOString(),
      slaAgeHours: 14,
      phcId: 'PHC_GMAD',
      imageCount: 4,
      latestAI: {
        state: 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
        confidence: 0.91,
      },
    },
    {
      screeningId: '6735e1234567890abcdef044',
      patient: {
        patientCode: 'AD-GMAD-2026-0044',
        name: 'Killo Ramu',
        approxAgeYears: 61,
        sex: 'male',
        address: { village: 'Solabham', mandal: 'G. Madugula', phc: 'PHC G. Madugula' },
      },
      status: 'recapture_requested',
      priorityHint: 'urgent',
      submittedAt: new Date(Date.now() - 8 * 60 * 60 * 1000).toISOString(),
      slaAgeHours: 8,
      phcId: 'PHC_GMAD',
      imageCount: 2,
      latestAI: {
        state: 'IMAGE_INSUFFICIENT',
        confidence: null,
      },
    },
    {
      screeningId: '6735e1234567890abcdef045',
      patient: {
        patientCode: 'AD-GMAD-2026-0045',
        name: 'Gemmeli Apparao',
        approxAgeYears: 58,
        sex: 'male',
        address: { village: 'Vanabhasingi', mandal: 'G. Madugula', phc: 'PHC G. Madugula' },
      },
      status: 'submitted',
      priorityHint: 'routine',
      submittedAt: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
      slaAgeHours: 6,
      phcId: 'PHC_GMAD',
      imageCount: 5,
      latestAI: {
        state: 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
        confidence: 0.88,
      },
    },
  ];

  // Role Guard Check: Only MO or Admin can access
  const isAuthorizedRole = !user || user.role === 'mo' || user.role === 'admin';

  if (!isAuthorizedRole) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Access Restricted: Medical Officer Portal
        </h1>
        <p className="text-sm text-slate-600 max-w-md mx-auto">
          You do not have authorization to view or sign clinical reviews. A verified PHC Medical Officer or Administrator credential is required.
        </p>
        <Button
          type="button"
          variant="outline"
          size="md"
          onClick={() => navigate('/')}
        >
          Return to Public Home
        </Button>
      </div>
    );
  }

  // Filter queue records
  const filteredQueue = mockQueue.filter((item) => {
    if (statusFilter !== 'all' && item.status !== statusFilter) return false;
    if (priorityFilter !== 'all' && item.priorityHint !== priorityFilter) return false;
    if (villageSearch.trim() && !item.patient.address.village.toLowerCase().includes(villageSearch.toLowerCase())) {
      return false;
    }
    if (slaFilter === 'breached' && item.slaAgeHours <= 24) return false;
    if (slaFilter === 'within_sla' && item.slaAgeHours > 24) return false;
    return true;
  });

  // Sort queue records
  const sortedQueue = [...filteredQueue].sort((a, b) => {
    if (sortField === 'slaAgeHours') {
      return sortOrder === 'desc' ? b.slaAgeHours - a.slaAgeHours : a.slaAgeHours - b.slaAgeHours;
    }
    return 0;
  });

  // Pagination
  const totalPages = Math.ceil(sortedQueue.length / limit) || 1;
  const paginatedQueue = sortedQueue.slice((page - 1) * limit, page * limit);

  const getSlaBadge = (hours, priority) => {
    const isUrgent = priority === 'urgent';
    const isBreached = (isUrgent && hours > 24) || (!isUrgent && hours > 48);

    if (isBreached) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-red-100 text-red-800 flex items-center gap-1">
          <AlertTriangle className="w-3 h-3 text-red-600" />
          SLA Breached ({hours}h)
        </span>
      );
    }
    if (hours > 12) {
      return (
        <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-amber-100 text-amber-800 flex items-center gap-1">
          <Clock className="w-3 h-3 text-amber-600" />
          Nearing SLA ({hours}h)
        </span>
      );
    }
    return (
      <span className="px-2.5 py-1 rounded-full text-[11px] font-bold bg-emerald-100 text-emerald-800 flex items-center gap-1">
        <CheckCircle2 className="w-3 h-3 text-emerald-600" />
        On Track ({hours}h)
      </span>
    );
  };

  const getAiBadge = (state) => {
    switch (state) {
      case 'SUSPICIOUS_FOR_CLINICAL_REVIEW':
        return <Badge variant="danger" size="sm">Suspicious</Badge>;
      case 'IMAGE_INSUFFICIENT':
        return <Badge variant="warning" size="sm">Insufficient</Badge>;
      default:
        return <Badge variant="success" size="sm">No Finding</Badge>;
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-28">
      {/* Top Protocol Notice */}
      <DisclaimerBanner variant="clinical" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-blue-100 text-blue-800 text-xs font-bold uppercase tracking-wider">
              Clinical Review Portal
            </span>
            <span className="text-xs text-brand-teal font-telugu">
              ప్రాథమిక ఆరోగ్య కేంద్ర వైద్య అధికారి పోర్టల్
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            PHC Medical Officer Review Queue
          </h1>
          <p className="text-xs text-slate-500">
            Assigned Facility: <strong>PHC G. Madugula</strong> • Supervising Clinician: <strong>{user?.fullName || 'Dr. V. S. Ramana, MD'}</strong>
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-slate-100 text-slate-700 text-xs font-mono font-bold">
            Pending Cases: {sortedQueue.length}
          </span>
        </div>
      </div>

      {/* Filter & Search Bar Card */}
      <Card className="p-5 space-y-4">
        <div className="flex items-center gap-2 text-xs font-bold text-slate-500 uppercase tracking-wider">
          <Filter className="w-4 h-4 text-brand-teal" />
          <span>Queue Filters & Case Selection:</span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          {/* Status Filter */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-600 block">Review Status:</label>
            <select
              aria-label="Filter by review status"
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:ring-2 focus:ring-brand-teal focus:outline-none min-h-[40px]"
            >
              <option value="all">All Review Statuses</option>
              <option value="submitted">Submitted (Pending Review)</option>
              <option value="under_review">Under Review</option>
              <option value="recapture_requested">Recapture Requested</option>
              <option value="completed">Completed / Signed</option>
            </select>
          </div>

          {/* Priority Filter */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-600 block">Priority Level:</label>
            <select
              aria-label="Filter by priority level"
              value={priorityFilter}
              onChange={(e) => {
                setPriorityFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:ring-2 focus:ring-brand-teal focus:outline-none min-h-[40px]"
            >
              <option value="all">All Priorities</option>
              <option value="urgent">Urgent Priority</option>
              <option value="soon">Soon (Semi-urgent)</option>
              <option value="routine">Routine</option>
            </select>
          </div>

          {/* SLA Age Filter */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-600 block">SLA Compliance:</label>
            <select
              aria-label="Filter by SLA compliance"
              value={slaFilter}
              onChange={(e) => {
                setSlaFilter(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-300 bg-white text-slate-800 focus:ring-2 focus:ring-brand-teal focus:outline-none min-h-[40px]"
            >
              <option value="all">All SLAs</option>
              <option value="within_sla">Within SLA Target</option>
              <option value="breached">Breached SLA (&gt; 24h)</option>
            </select>
          </div>

          {/* Village Search */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-600 block">Filter by Village:</label>
            <div className="relative">
              <input
                type="text"
                placeholder="Village (e.g. Nurmati)..."
                value={villageSearch}
                onChange={(e) => {
                  setVillageSearch(e.target.value);
                  setPage(1);
                }}
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-300 bg-white text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none min-h-[40px]"
              />
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-2.5 top-3" />
            </div>
          </div>
        </div>
      </Card>

      {/* Queue Table */}
      <Card className="overflow-hidden border-slate-200 shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase tracking-wider">
                <th className="py-3.5 px-4">Patient Code & Name</th>
                <th className="py-3.5 px-4">Village / Hamlet</th>
                <th className="py-3.5 px-4">Priority</th>
                <th className="py-3.5 px-4">
                  <button
                    type="button"
                    onClick={() => {
                      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
                    }}
                    className="flex items-center gap-1 hover:text-slate-900"
                  >
                    <span>SLA Indicator</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </button>
                </th>
                <th className="py-3.5 px-4">AI Advisory Stance</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {paginatedQueue.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <div className="space-y-2">
                      <CheckCircle2 className="w-8 h-8 text-slate-300 mx-auto" />
                      <p className="text-sm font-bold text-slate-700">No Review Cases Pending</p>
                      <p className="text-xs text-slate-400">All screenings matching the current filters have been reviewed.</p>
                    </div>
                  </td>
                </tr>
              ) : (
                paginatedQueue.map((item) => (
                  <tr
                    key={item.screeningId}
                    className="hover:bg-slate-50/80 transition-colors"
                  >
                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        <span className="font-mono text-xs font-bold text-brand-teal">
                          {item.patient?.patientCode}
                        </span>
                        <div className="font-bold text-slate-900 text-sm">
                          {item.patient?.name}
                        </div>
                        <span className="text-[11px] text-slate-500">
                          {item.patient?.approxAgeYears} Yrs • {item.patient?.sex}
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                        <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                        <span>{item.patient?.address?.village}</span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <Badge
                        variant={
                          item.priorityHint === 'urgent'
                            ? 'danger'
                            : item.priorityHint === 'soon'
                            ? 'warning'
                            : 'neutral'
                        }
                      >
                        {item.priorityHint?.toUpperCase()}
                      </Badge>
                    </td>

                    <td className="py-3.5 px-4">
                      {getSlaBadge(item.slaAgeHours, item.priorityHint)}
                    </td>

                    <td className="py-3.5 px-4">
                      <div className="space-y-0.5">
                        {getAiBadge(item.latestAI?.state)}
                        <span className="text-[10px] text-slate-400 block font-mono">
                          Advisory Only
                        </span>
                      </div>
                    </td>

                    <td className="py-3.5 px-4">
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                        {item.status}
                      </span>
                    </td>

                    <td className="py-3.5 px-4 text-right">
                      <Button
                        type="button"
                        variant="primary"
                        size="sm"
                        onClick={() => navigate(`/mo/review/${item.screeningId}`)}
                        rightIcon={<ArrowRight className="w-3.5 h-3.5" />}
                        className="min-h-[36px]"
                      >
                        Review Case
                      </Button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Bar */}
        {sortedQueue.length > limit && (
          <div className="p-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
            <span>
              Showing {(page - 1) * limit + 1} to {Math.min(page * limit, sortedQueue.length)} of {sortedQueue.length} cases
            </span>

            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                disabled={page === 1}
                leftIcon={<ChevronLeft className="w-3.5 h-3.5" />}
                className="min-h-[36px]"
              >
                Prev
              </Button>
              <span className="px-2 font-bold font-mono">
                {page} / {totalPages}
              </span>
              <Button
                type="button"
                variant="outline"
                size="sm"
                onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                disabled={page === totalPages}
                rightIcon={<ChevronRight className="w-3.5 h-3.5" />}
                className="min-h-[36px]"
              >
                Next
              </Button>
            </div>
          </div>
        )}
      </Card>
    </div>
  );
};

export default MoQueuePage;
