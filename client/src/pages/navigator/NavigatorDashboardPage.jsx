import React, { useState } from 'react';
import {
  Compass,
  Clock,
  UserCheck,
  AlertTriangle,
  Flame,
  Search,
  Filter,
  Phone,
  MessageSquare,
  Bus,
  CheckCircle2,
  Calendar,
  Send,
  Eye,
  ChevronRight,
  ShieldAlert,
} from 'lucide-react';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import PatientPathwayCard from '../../components/navigator/PatientPathwayCard.jsx';
import ContactAttemptModal from '../../components/navigator/ContactAttemptModal.jsx';
import ReminderPreviewModal from '../../components/navigator/ReminderPreviewModal.jsx';
import AssignNavigatorModal from '../../components/navigator/AssignNavigatorModal.jsx';
import TransportSupportCard from '../../components/navigator/TransportSupportCard.jsx';
import FollowUpTasksCard from '../../components/navigator/FollowUpTasksCard.jsx';
import { MOCK_NAVIGATOR_WORKLISTS, navigatorApi } from '../../api/navigatorApi.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';

export const WORKLIST_TABS = [
  { id: 'pending_assessments', labelEn: 'Pending Specialist Assessments', labelTe: 'నిపుణుల సమీక్ష పెండింగ్' },
  { id: 'pending_investigations', labelEn: 'Pending Investigations', labelTe: 'పరిశోధనలు పెండింగ్' },
  { id: 'pending_treatment', labelEn: 'Pending Treatment Linkage', labelTe: 'చికిత్స అనుసంధానం పెండింగ్' },
  { id: 'overdue', labelEn: 'Overdue Cases', labelTe: 'గడువు ముగిసిన రోగులు' },
];

export const NavigatorDashboardPage = () => {
  const { user } = useAuth();
  const { addToast } = useToast();

  const [activeTab, setActiveTab] = useState('pending_assessments');
  const [worklists, setWorklists] = useState(MOCK_NAVIGATOR_WORKLISTS);
  const [selectedPatient, setSelectedPatient] = useState(
    MOCK_NAVIGATOR_WORKLISTS.pending_assessments[0]
  );
  const [searchTerm, setSearchTerm] = useState('');

  // Modals
  const [contactModalOpen, setContactModalOpen] = useState(false);
  const [reminderModalOpen, setReminderModalOpen] = useState(false);
  const [assignModalOpen, setAssignModalOpen] = useState(false);

  // When contact attempt is logged: update the selected patient and worklist state
  const handleAttemptLogged = (attempt) => {
    if (!selectedPatient) return;
    const nowIso = new Date().toISOString();

    const updatePatient = (p) => {
      if (p.patientId === selectedPatient.patientId || p._id === selectedPatient._id) {
        return {
          ...p,
          contactAttemptsCount: (p.contactAttemptsCount || 0) + 1,
          lastContactAttempt: nowIso,
        };
      }
      return p;
    };

    setWorklists((prev) => ({
      pending_assessments: prev.pending_assessments.map(updatePatient),
      pending_investigations: prev.pending_investigations.map(updatePatient),
      pending_treatment: prev.pending_treatment.map(updatePatient),
      overdue: prev.overdue.map(updatePatient),
    }));

    setSelectedPatient((prev) => ({
      ...prev,
      contactAttemptsCount: (prev.contactAttemptsCount || 0) + 1,
      lastContactAttempt: nowIso,
    }));
  };

  const handleEscalated = (patientId) => {
    const updatePatient = (p) => {
      if (p.patientId === patientId || p._id === patientId) {
        return { ...p, isEscalated: true };
      }
      return p;
    };

    setWorklists((prev) => ({
      pending_assessments: prev.pending_assessments.map(updatePatient),
      pending_investigations: prev.pending_investigations.map(updatePatient),
      pending_treatment: prev.pending_treatment.map(updatePatient),
      overdue: prev.overdue.map(updatePatient),
    }));

    setSelectedPatient((prev) => ({ ...prev, isEscalated: true }));
  };

  const currentList = worklists[activeTab] || [];
  const filteredList = currentList.filter((item) => {
    if (searchTerm) {
      const q = searchTerm.toLowerCase();
      if (!item.name?.toLowerCase().includes(q) && !item.patientCode?.toLowerCase().includes(q)) {
        return false;
      }
    }
    return true;
  });

  return (
    <div
      data-testid="navigator-dashboard-view"
      className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6 pb-32"
    >
      <DisclaimerBanner variant="clinical" />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold uppercase tracking-wider">
              Patient Navigation & Pathway Desk
            </span>
            <span className="text-xs text-brand-teal font-telugu">
              పేషెంట్ నేవిగేషన్ మరియు ఫాలో-అప్ నిర్వహణ
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 mt-1">
            Care Continuity & Pathway Worklist
          </h1>
          <p className="text-xs text-slate-500">
            Navigator / Officer: <strong>{user?.fullName || 'Community Navigator'}</strong> • ASR District Tribal Network
          </p>
        </div>

        {/* Global Stats */}
        <div className="flex items-center gap-2">
          <span className="px-3 py-1.5 rounded-xl bg-rose-50 text-rose-800 border border-rose-200 text-xs font-bold font-mono">
            {worklists.overdue.length} Overdue Cases
          </span>
        </div>
      </div>

      {/* Worklist Tabs Bar */}
      <div className="border-b border-slate-200" data-testid="navigator-worklist-tabs">
        <div className="flex space-x-2 overflow-x-auto pb-1 scrollbar-none">
          {WORKLIST_TABS.map((tab) => {
            const count = worklists[tab.id]?.length || 0;
            const isSelected = activeTab === tab.id;
            const isOverdueTab = tab.id === 'overdue';

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id);
                  if (worklists[tab.id]?.[0]) {
                    setSelectedPatient(worklists[tab.id][0]);
                  }
                }}
                data-testid={`tab-${tab.id}`}
                className={`py-3 px-4 text-xs font-bold border-b-2 whitespace-nowrap transition-all flex items-center gap-2 min-h-[44px] ${
                  isSelected
                    ? isOverdueTab
                      ? 'border-rose-600 text-rose-700 bg-rose-50/50'
                      : 'border-brand-teal text-brand-teal bg-teal-50/50'
                    : 'border-transparent text-slate-500 hover:text-slate-800 hover:border-slate-300'
                }`}
              >
                <span>{tab.labelEn}</span>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-mono ${
                    isSelected
                      ? isOverdueTab
                        ? 'bg-rose-600 text-white'
                        : 'bg-brand-teal text-white'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Grid: Worklist on Left (5 cols), Patient Details & Pathway on Right (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Worklist Items */}
        <div className="lg:col-span-5 space-y-4">
          <Card className="p-3.5 space-y-2">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
              <input
                type="text"
                placeholder="Search patient or code in this tab..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-9 pr-3 py-2 rounded-xl border border-slate-300 text-xs text-slate-800 focus:ring-2 focus:ring-teal-500 min-h-[40px]"
              />
            </div>
          </Card>

          {/* Cards Stack */}
          <div className="space-y-3" data-testid="worklist-cards-list">
            {filteredList.length === 0 ? (
              <div className="p-8 bg-white rounded-2xl border border-slate-200 text-center text-xs text-slate-400">
                No cases currently in this worklist queue.
              </div>
            ) : (
              filteredList.map((item) => {
                const isSelected =
                  (selectedPatient?.patientId && selectedPatient.patientId === item.patientId) ||
                  selectedPatient?._id === item._id;

                const isCrit = item.severity === 'critical';
                const isMod = item.severity === 'moderate' || item.severity === 'overdue';

                return (
                  <div
                    key={item._id}
                    onClick={() => setSelectedPatient(item)}
                    data-testid={`worklist-item-${item._id}`}
                    className={`p-4 rounded-2xl border cursor-pointer transition-all ${
                      isSelected
                        ? 'border-brand-teal bg-teal-50/40 ring-2 ring-teal-500/20 shadow-md'
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:shadow-xs'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-teal-800 bg-teal-100/70 px-2 py-0.5 rounded">
                            {item.patientCode}
                          </span>
                          {item.isEscalated && (
                            <Badge variant="danger" size="sm">
                              ESCALATED
                            </Badge>
                          )}
                        </div>
                        <h3 className="text-sm font-bold text-slate-900">
                          {item.name} ({item.approxAgeYears} Yrs • {item.sex})
                        </h3>
                        <p className="text-xs text-slate-500">
                          {item.village}, {item.mandal} Mandal
                        </p>
                      </div>

                      {/* Severity Color Badge */}
                      <span
                        className={`px-2.5 py-1 rounded-full text-[11px] font-bold border ${
                          isCrit
                            ? 'bg-rose-100 text-rose-800 border-rose-300 animate-pulse'
                            : isMod
                            ? 'bg-amber-100 text-amber-900 border-amber-300'
                            : 'bg-slate-100 text-slate-700 border-slate-200'
                        }`}
                      >
                        {item.stuckDurationDays}d delay
                      </span>
                    </div>

                    <div className="mt-3 pt-2.5 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
                      <span>Stuck: <strong className="text-slate-800">{item.stage}</strong></span>
                      <span className="text-[11px] font-mono text-teal-700">
                        {item.assignedNavigator || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Right Column: Deep-Dive Patient Pathway & Actions */}
        <div className="lg:col-span-7 space-y-6">
          {selectedPatient ? (
            <>
              {/* Patient Top Header Card */}
              <Card className="p-6 space-y-4 bg-white border-slate-200" data-testid="selected-patient-header-card">
                <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 border-b border-slate-100 pb-3">
                  <div>
                    <span className="font-mono text-xs font-bold text-teal-800 bg-teal-50 px-2.5 py-0.5 rounded border border-teal-200">
                      {selectedPatient.patientCode}
                    </span>
                    <h2 className="text-2xl font-black text-slate-900 mt-1">
                      {selectedPatient.name}
                    </h2>
                    <p className="text-xs text-slate-500">
                      Village: <strong>{selectedPatient.village}</strong> ({selectedPatient.mandal} Mandal) • Preferred Lang:{' '}
                      <strong className="uppercase">{selectedPatient.preferredLanguage || 'te'}</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Assign Navigator */}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setAssignModalOpen(true)}
                      className="min-h-[40px] text-xs flex items-center gap-1.5"
                      data-testid="open-assign-nav-btn"
                    >
                      <UserCheck className="w-4 h-4 text-teal-600" />
                      <span>{selectedPatient.assignedNavigator ? 'Reassign' : 'Assign'}</span>
                    </Button>

                    {/* Preview Reminder */}
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setReminderModalOpen(true)}
                      className="min-h-[40px] text-xs flex items-center gap-1.5"
                      data-testid="open-reminder-preview-btn"
                    >
                      <MessageSquare className="w-4 h-4 text-teal-600" />
                      <span>Preview Reminder</span>
                    </Button>

                    {/* Log Contact */}
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setContactModalOpen(true)}
                      className="min-h-[40px] text-xs flex items-center gap-1.5"
                      data-testid="open-contact-modal-btn"
                    >
                      <Phone className="w-4 h-4" />
                      <span>Log Contact</span>
                    </Button>
                  </div>
                </div>

                {/* Patient Pathway View */}
                <PatientPathwayCard
                  patient={selectedPatient}
                  onEscalated={handleEscalated}
                />
              </Card>

              {/* Transport Support Card */}
              <TransportSupportCard patient={selectedPatient} />

              {/* Follow Up Tasks Card */}
              <FollowUpTasksCard patientId={selectedPatient.patientId || selectedPatient._id} />
            </>
          ) : (
            <Card className="p-12 text-center text-slate-400 bg-white">
              Select a patient from the worklist to inspect their care pathway.
            </Card>
          )}
        </div>
      </div>

      {/* Contact Attempt Modal */}
      <ContactAttemptModal
        isOpen={contactModalOpen}
        onClose={() => setContactModalOpen(false)}
        patient={selectedPatient}
        onAttemptLogged={handleAttemptLogged}
      />

      {/* Reminder Preview Modal */}
      <ReminderPreviewModal
        isOpen={reminderModalOpen}
        onClose={() => setReminderModalOpen(false)}
        patient={selectedPatient}
      />

      {/* Assign Navigator Modal */}
      <AssignNavigatorModal
        isOpen={assignModalOpen}
        onClose={() => setAssignModalOpen(false)}
        patient={selectedPatient}
        onAssigned={(navName) => {
          setSelectedPatient((prev) => ({ ...prev, assignedNavigator: navName }));
        }}
      />
    </div>
  );
};

export default NavigatorDashboardPage;
