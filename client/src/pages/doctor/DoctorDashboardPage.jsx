import React, { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Stethoscope,
  Video,
  Clock,
  AlertTriangle,
  CheckCircle2,
  Calendar,
  FileText,
  UserCheck,
  Building2,
  ChevronRight,
  Filter,
  Search,
  PlusCircle,
  ArrowRight,
  ShieldAlert,
  Sliders,
  ExternalLink,
  Activity,
  Award,
  User,
  Users,
  FolderLock,
  Download,
  Sparkles,
  ClipboardCheck,
  FileSignature,
  Pill,
  CalendarCheck,
  Share2,
  Eye,
  Check,
  Printer,
  ShieldCheck,
  PhoneCall,
  Trash2,
} from 'lucide-react';

import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import DoctorSidebar from '../../components/layout/DoctorSidebar.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';

export const DoctorDashboardPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { addToast } = useToast();
  const isTe = language === 'te';

  const [activeSection, setActiveSection] = useState('review_queue');
  const [isAvailableOnline, setIsAvailableOnline] = useState(true);
  const [selectedHistoryPatient, setSelectedHistoryPatient] = useState('AD-GMD-00461');
  const [selectedScreeningPatient, setSelectedScreeningPatient] = useState('AD-GMD-00461');

  // Doctor Clinical Profile
  const doctorProfile = {
    fullName: user?.fullName || 'Dr. V. Ramana Rao, MCh Surgical Oncology',
    designation: 'Senior Consultant Head & Neck Oncologist',
    facility: 'King George Hospital (KGH) Visakhapatnam & ITDA Tele-Oncology Hub',
    regNumber: 'APMC-48291',
    assignedMandal: 'ITDA Paderu Tribal Agency (PHC G. Madugula, Araku, Chintapalli)',
    activeQueueCount: 4,
    todayTeleconsultsCount: 3,
  };

  // Assigned Patients Roster
  const [assignedPatients, setAssignedPatients] = useState([
    {
      id: 'p1',
      code: 'AD-GMD-00461',
      name: 'Pangi Nani',
      ageSex: '23y / M',
      village: 'Nurmati, G. Madugula',
      riskTier: 'HIGH',
      lesionSite: 'Left Buccal Mucosa (Leukoplakia, 2.5cm)',
      biopsyStatus: 'Moderate Dysplasia Confirmed',
      nextAction: 'Tele-Consultation at 03:00 PM',
      sharedReportsCount: 2,
    },
    {
      id: 'p2',
      code: 'AD-GMD-00462',
      name: 'Pangi Somulu',
      ageSex: '54y / M',
      village: 'Bheemavaram, G. Madugula',
      riskTier: 'HIGH',
      lesionSite: 'Right Lateral Tongue Ulcer',
      biopsyStatus: 'Biopsy Specimen in Transit',
      nextAction: 'Review Punch Biopsy',
      sharedReportsCount: 1,
    },
    {
      id: 'p3',
      code: 'AD-GMD-00463',
      name: 'Vanugu Parvathi',
      ageSex: '38y / F',
      village: 'Labburu, G. Madugula',
      riskTier: 'MODERATE',
      lesionSite: 'Erythroplakic Patch on Palate',
      biopsyStatus: 'Pending Clinical Re-evaluation',
      nextAction: 'Re-screening in 2 weeks',
      sharedReportsCount: 1,
    },
  ]);

  // Patient Shared Reports (Only shared with doctor under DPDP consent)
  const [sharedReports, setSharedReports] = useState([
    {
      id: 'rep-01',
      patientCode: 'AD-GMD-00461',
      patientName: 'Pangi Nani',
      title: 'Incisional Biopsy Histopathology Report',
      reportType: 'Biopsy',
      uploadedDate: '2026-11-04',
      sharedByPatient: true,
      findings: 'Hyperkeratosis with moderate epithelial dysplasia (WHO Grade II). Margins clear of invasion.',
      lab: 'Central Pathology Laboratory, KGH Visakhapatnam',
    },
    {
      id: 'rep-02',
      patientCode: 'AD-GMD-00461',
      patientName: 'Pangi Nani',
      title: 'Complete Blood Count & Coagulation Profile',
      reportType: 'Hematology',
      uploadedDate: '2026-11-02',
      sharedByPatient: true,
      findings: 'Hb: 11.2 g/dL, Platelets: 240,000, PT/INR: 1.05. Normal coagulation baseline.',
      lab: 'PHC G. Madugula Diagnostic Point',
    },
    {
      id: 'rep-03',
      patientCode: 'AD-GMD-00462',
      patientName: 'Pangi Somulu',
      title: 'Punch Biopsy Initial Requisition Slip',
      reportType: 'Requisition',
      uploadedDate: '2026-11-05',
      sharedByPatient: true,
      findings: 'Indurated exophytic ulcer on lateral border of tongue. Formalin transport verified.',
      lab: 'KGH Oncology Pathology',
    },
  ]);

  // MO Review Queue
  const [queueCases, setQueueCases] = useState([
    {
      id: 'scr-001',
      patientCode: 'AD-GMD-00461',
      name: 'Pangi Nani',
      ageSex: '23y / M',
      village: 'Nurmati, G. Madugula',
      submittedAt: '2 hours ago',
      slaHoursLeft: 22,
      aiFlag: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
      aiConfidence: 0.92,
      chiefComplaint: 'Persistent white patch on left buccal mucosa with burning sensation on eating spicy food (>3 months).',
      tobaccoHistory: 'Chews dried tobacco & gutkha 5-6 times daily for 5 years.',
    },
    {
      id: 'scr-002',
      patientCode: 'AD-GMD-00462',
      name: 'Pangi Somulu',
      ageSex: '54y / M',
      village: 'Bheemavaram, G. Madugula',
      submittedAt: '26 hours ago',
      slaHoursLeft: -2,
      aiFlag: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
      aiConfidence: 0.88,
      chiefComplaint: 'Indurated non-healing ulcer on right lateral border of tongue (>4 weeks).',
      tobaccoHistory: 'Reverse smoking (Chutta) for 24 years.',
    },
  ]);

  // Today's Telemedicine Appointments
  const [appointments, setAppointments] = useState([
    {
      id: 'apt-001',
      patientCode: 'AD-GMD-00461',
      patientName: 'Pangi Nani',
      time: '03:00 PM - 03:30 PM (Today)',
      specialty: 'Head & Neck Oncology Discussion',
      phc: 'PHC G. Madugula (Kumari Lakshmi ASHA assisting)',
      status: 'Ready to Connect',
    },
    {
      id: 'apt-002',
      patientCode: 'AD-GMD-00462',
      patientName: 'Pangi Somulu',
      time: '03:45 PM - 04:15 PM (Today)',
      specialty: 'Surgical Oncology Follow-Up',
      phc: 'PHC G. Madugula Sub-Centre',
      status: 'Scheduled',
    },
  ]);

  // Clinical Review Notes Authoring Form State
  const [reviewNoteForm, setReviewNoteForm] = useState({
    patientCode: 'AD-GMD-00461',
    clinicalImpression: 'Oral Leukoplakia with Moderate Dysplasia. High Risk Pre-malignant Condition.',
    recommendation: 'Urgent excision or close tele-oncology monitoring every 30 days. Complete cessation of tobacco chewing.',
    prescribeMedication: true,
  });

  // Prescription Authoring Form State
  const [rxList, setRxList] = useState([
    { id: '1', medicine: 'Triamcinolone Acetonide Oral Paste 0.1%', dosage: 'Apply thin film', frequency: 'TDS (3 times daily after food)', duration: '14 days' },
    { id: '2', medicine: 'Capsule Lycopene + Beta-Carotene + Vitamin E', dosage: '1 Capsule', frequency: 'OD (Once daily after breakfast)', duration: '30 days' },
    { id: '3', medicine: 'Chlorhexidine Gluconate 0.2% Mouthwash', dosage: '10 ml rinse', frequency: 'BD (Twice daily)', duration: '14 days' },
  ]);

  const [newRx, setNewRx] = useState({ medicine: '', dosage: '', frequency: 'BD', duration: '14 days' });

  // Add prescription item
  const handleAddRx = (e) => {
    e.preventDefault();
    if (!newRx.medicine) return;
    setRxList([...rxList, { id: String(Date.now()), ...newRx }]);
    setNewRx({ medicine: '', dosage: '', frequency: 'BD', duration: '14 days' });
    addToast('Medication added to prescription roster.', 'success');
  };

  // Submit Review Notes
  const handleSubmitReviewNotes = (e) => {
    e.preventDefault();
    addToast('Doctor clinical review notes saved and signed with cryptographic audit trail!', 'success');
  };

  return (
    <DashboardLayout
      role="doctor"
      title="AAROGYA DRISHTI"
      subtitle="Medical Officer & Specialist Tele-Oncology Portal"
      sidebar={DoctorSidebar}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
    >
      <div data-testid="doctor-dashboard-page" className="space-y-6">
        <DisclaimerBanner variant="demo" />

        {/* Doctor Welcome & Status Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-teal-900 via-teal-800 to-emerald-950 text-white p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold border border-teal-500/30 mb-2">
                <ShieldCheck className="w-3.5 h-3.5 text-teal-400" />
                <span>TELE-ONCOLOGY SPECIALIST COMMAND</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                {isTe ? 'స్వాగతం, డాక్టర్ ' : 'Welcome, '}
                <span className="text-teal-300">{doctorProfile.fullName}</span>
              </h1>
              <p className="text-teal-100/90 text-xs sm:text-sm mt-1 max-w-2xl">
                {doctorProfile.designation} • {doctorProfile.facility}
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                data-testid="doctor-online-toggle"
                onClick={() => setIsAvailableOnline(!isAvailableOnline)}
                className={`px-4 py-2 rounded-xl text-xs font-bold border transition-colors flex items-center gap-2 ${
                  isAvailableOnline
                    ? 'bg-emerald-600 text-white border-emerald-400 hover:bg-emerald-700'
                    : 'bg-slate-700 text-slate-300 border-slate-600'
                }`}
              >
                <span className={`w-2.5 h-2.5 rounded-full ${isAvailableOnline ? 'bg-white animate-ping' : 'bg-slate-400'}`} />
                <span>{isAvailableOnline ? (isTe ? 'టెలి-OPD అందుబాటులో ఉంది' : 'Tele-OPD Available') : (isTe ? 'ఆఫ్‌లైన్' : 'In Physical Clinic')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Top 4 Doctor KPIs */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTe ? 'సమీక్ష వేచియున్నవి' : 'Pending Reviews'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-rose-600 mt-2">
              {queueCases.length} Cases
            </div>
            <div className="text-[11px] text-rose-600 font-semibold mt-1">Pending Sign-off</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTe ? 'నేటి వీడియో కాల్స్' : "Today's Tele-Calls"}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-emerald-600 mt-2">
              {appointments.length} Today
            </div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-1">1 Live in Room</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTe ? 'బయాప్సీ ఆర్డర్లు' : 'Biopsy Pipeline'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              {assignedPatients.length} Orders
            </div>
            <div className="text-[11px] text-teal-600 font-semibold mt-1">ITDA Paderu Cohort</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTe ? 'రెఫరల్ లింకేజ్' : 'Oncology Referrals'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-blue-600 mt-2">
              {sharedReports.length} Active
            </div>
            <div className="text-[11px] text-blue-600 font-semibold mt-1">DPDP Consent Granted</div>
          </div>
        </div>

        {/* Quick Duty Tabs */}
        <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
          <button
            type="button"
            data-testid="tab-reviews"
            onClick={() => setActiveSection('review_queue')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'review_queue' ? 'bg-[#0D9488] text-white shadow-sm' : 'bg-white border text-slate-700 hover:bg-slate-50'
            }`}
          >
            Review Queue
          </button>
          <button
            type="button"
            data-testid="tab-telemedicine"
            onClick={() => setActiveSection('video_consultations')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'video_consultations' ? 'bg-[#0D9488] text-white shadow-sm' : 'bg-white border text-slate-700 hover:bg-slate-50'
            }`}
          >
            Telemedicine OPD
          </button>
          <button
            type="button"
            data-testid="tab-investigations"
            onClick={() => setActiveSection('investigations')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'investigations' ? 'bg-[#0D9488] text-white shadow-sm' : 'bg-white border text-slate-700 hover:bg-slate-50'
            }`}
          >
            Investigations Hub
          </button>
          <button
            type="button"
            data-testid="tab-schedule"
            onClick={() => setActiveSection('schedule')}
            className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all ${
              activeSection === 'schedule' ? 'bg-[#0D9488] text-white shadow-sm' : 'bg-white border text-slate-700 hover:bg-slate-50'
            }`}
          >
            Weekly Schedule
          </button>
        </div>

        {/* 1. Doctor Profile */}
        {activeSection === 'profile' && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-black text-slate-900">Clinician Profile & Credentials</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border space-y-2">
                <div><span className="text-slate-500">Doctor Name:</span> <strong className="text-slate-900 ml-1">{doctorProfile.fullName}</strong></div>
                <div><span className="text-slate-500">Medical Council Reg:</span> <strong className="font-mono text-teal-700 ml-1">{doctorProfile.regNumber}</strong></div>
                <div><span className="text-slate-500">Specialty:</span> <strong className="text-slate-800 ml-1">Surgical Oncology & Tele-Dentistry</strong></div>
              </div>
              <div className="p-4 rounded-xl bg-slate-50 border space-y-2">
                <div><span className="text-slate-500">Base Facility:</span> <strong className="text-slate-800 ml-1">{doctorProfile.facility}</strong></div>
                <div><span className="text-slate-500">Coverage Jurisdiction:</span> <strong className="text-slate-800 ml-1">{doctorProfile.assignedMandal}</strong></div>
                <div><span className="text-slate-500">Tele-Oncology Queue:</span> <strong className="text-emerald-700 ml-1">Connected & Authorized</strong></div>
              </div>
            </div>
          </Card>
        )}

        {/* 2. Medical Officer Review Queue */}
        {activeSection === 'review_queue' && (
          <Card className="p-6 space-y-4">
            <div className="border-b pb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'మెడికల్ ఆఫీసర్ సమీక్ష క్యూ' : 'Medical Officer Review Queue (Pre-Inference Triage)'}
                </h2>
                <p className="text-xs text-slate-500">
                  Screening cases flagged as high-risk by ASHA workers. Review photos, symptoms, and issue confirmed clinical opinions.
                </p>
              </div>
              <Badge variant="danger">{queueCases.length} Pending Actions</Badge>
            </div>

            <div className="space-y-4">
              {queueCases.map((caseItem) => (
                <div key={caseItem.id} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                    <div className="flex items-center gap-3">
                      <span className="font-mono font-bold text-teal-700 text-sm">{caseItem.patientCode}</span>
                      <strong className="text-slate-900 text-sm">{caseItem.name}</strong>
                      <span className="text-xs text-slate-500">({caseItem.ageSex})</span>
                      <span className="text-xs text-slate-500">• {caseItem.village}</span>
                    </div>
                    <Badge variant="danger">
                      AI Confidence: {(caseItem.aiConfidence * 100).toFixed(0)}%
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-50 rounded-xl space-y-1">
                      <span className="font-bold text-slate-700">Chief Complaints:</span>
                      <p className="text-slate-600">{caseItem.chiefComplaint}</p>
                    </div>
                    <div className="p-3 bg-amber-50 rounded-xl space-y-1">
                      <span className="font-bold text-amber-900">Habit Exposure:</span>
                      <p className="text-amber-800">{caseItem.tobaccoHistory}</p>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-2 border-t">
                    <Button
                      data-testid={`review-btn-${caseItem.id}`}
                      onClick={() => navigate(`/mo/review/${caseItem.id}`)}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                    >
                      <ClipboardCheck className="w-3.5 h-3.5 mr-1" />
                      <span>Review & Confirm Diagnosis</span>
                    </Button>
                    <Button
                      onClick={() => {
                        setActiveSection('referrals');
                      }}
                      variant="outline"
                      className="text-xs font-bold border-orange-300 text-orange-700 hover:bg-orange-50"
                    >
                      <Share2 className="w-3.5 h-3.5 mr-1 text-orange-600" />
                      <span>Issue Referral</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 3. Assigned Patients */}
        {activeSection === 'assigned_patients' && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-black text-slate-900">Assigned Cohort Patients</h2>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b">
                  <tr>
                    <th className="p-3">Patient Code</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Village</th>
                    <th className="p-3">Oral Lesion Site</th>
                    <th className="p-3">Biopsy Status</th>
                    <th className="p-3">Shared Reports</th>
                    <th className="p-3">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {assignedPatients.map((pat) => (
                    <tr key={pat.id} className="hover:bg-slate-50">
                      <td className="p-3 font-mono font-bold text-teal-700">{pat.code}</td>
                      <td className="p-3 font-bold text-slate-900">{pat.name}</td>
                      <td className="p-3 text-slate-600">{pat.village}</td>
                      <td className="p-3 text-slate-700">{pat.lesionSite}</td>
                      <td className="p-3">
                        <Badge variant="warning">{pat.biopsyStatus}</Badge>
                      </td>
                      <td className="p-3 font-bold text-blue-700">
                        {pat.sharedReportsCount} Authorized
                      </td>
                      <td className="p-3">
                        <button
                          onClick={() => {
                            setSelectedHistoryPatient(pat.code);
                            setActiveSection('medical_history');
                          }}
                          className="text-teal-700 font-bold hover:underline mr-3"
                        >
                          History
                        </button>
                        <button
                          onClick={() => setActiveSection('shared_reports')}
                          className="text-blue-700 font-bold hover:underline"
                        >
                          Reports
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* 4. Patient Medical History */}
        {activeSection === 'medical_history' && (
          <Card className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'రోగి సమగ్ర వైద్య చరిత్ర' : 'Comprehensive Patient Medical & Risk History'}
                </h2>
                <p className="text-xs text-slate-500">
                  Longitudinal health records, habit exposures, biopsy timelines, and co-morbidities.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Select Patient:</span>
                <select
                  value={selectedHistoryPatient}
                  onChange={(e) => setSelectedHistoryPatient(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-mono font-bold text-teal-700"
                >
                  {assignedPatients.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.code} - {p.name} ({p.village})
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-xl bg-slate-50 border space-y-2">
                <span className="font-bold text-slate-400 uppercase text-[10px] block">Patient Profile</span>
                <div className="text-sm font-black text-slate-900">
                  {assignedPatients.find((p) => p.code === selectedHistoryPatient)?.name || 'Pangi Nani'}
                </div>
                <div><span className="text-slate-500">Code:</span> <strong className="font-mono text-teal-700 ml-1">{selectedHistoryPatient}</strong></div>
                <div><span className="text-slate-500">Demographics:</span> <span className="font-semibold text-slate-800 ml-1">{assignedPatients.find((p) => p.code === selectedHistoryPatient)?.ageSex}</span></div>
                <div><span className="text-slate-500">Tribal Village:</span> <span className="font-semibold text-slate-800 ml-1">{assignedPatients.find((p) => p.code === selectedHistoryPatient)?.village}</span></div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 space-y-2">
                <span className="font-bold text-amber-800 uppercase text-[10px] block">Habit & Exposure History</span>
                <div className="space-y-1 text-slate-700">
                  <div><strong>Primary Habit:</strong> Dried raw tobacco & khaini chewing</div>
                  <div><strong>Duration:</strong> 18 years (5-6 times daily)</div>
                  <div><strong>Slaked Lime Usage:</strong> Daily additive (high mucosal erosion risk)</div>
                  <div><strong>Alcohol History:</strong> Occasional country liquor (Jeeluga Kallu)</div>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 space-y-2">
                <span className="font-bold text-teal-800 uppercase text-[10px] block">General & Systemic Health</span>
                <div className="space-y-1 text-slate-700">
                  <div><strong>Blood Pressure:</strong> 128/82 mmHg (Controlled)</div>
                  <div><strong>Random Blood Sugar:</strong> 112 mg/dL</div>
                  <div><strong>Hemoglobin (Hb):</strong> 11.2 g/dL (Mild Anaemia)</div>
                  <div><strong>Known Allergies:</strong> No known drug allergies (NKDA)</div>
                </div>
              </div>
            </div>

            {/* Longitudinal Clinical Timeline */}
            <div className="space-y-3">
              <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                <Activity className="w-4 h-4 text-teal-600" />
                <span>Longitudinal Care Continuum Timeline</span>
              </h3>

              <div className="space-y-3 border-l-2 border-teal-500 pl-4 ml-2 text-xs">
                <div className="relative">
                  <div className="absolute -left-[23px] top-1.5 w-3 h-3 rounded-full bg-teal-600 ring-4 ring-teal-100" />
                  <div className="font-bold text-slate-900">Today, 2026-11-16: Specialist Video Consultation Scheduled</div>
                  <p className="text-slate-600 text-[11px]">Telemedicine slot confirmed with Dr. V. Ramana Rao (KGH Surgical Oncology).</p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[23px] top-1.5 w-3 h-3 rounded-full bg-emerald-600 ring-4 ring-emerald-100" />
                  <div className="font-bold text-slate-900">2026-11-04: Incisional Biopsy Histopathology Received</div>
                  <p className="text-slate-600 text-[11px]">WHO Grade II Moderate Dysplasia confirmed. No invasive carcinoma identified.</p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[23px] top-1.5 w-3 h-3 rounded-full bg-orange-500 ring-4 ring-orange-100" />
                  <div className="font-bold text-slate-900">2026-11-02: PHC Medical Officer Clinical Decision</div>
                  <p className="text-slate-600 text-[11px]">Dr. K. Srinivas ordered urgent punch biopsy and arranged 108/104 transport.</p>
                </div>

                <div className="relative">
                  <div className="absolute -left-[23px] top-1.5 w-3 h-3 rounded-full bg-blue-500 ring-4 ring-blue-100" />
                  <div className="font-bold text-slate-900">2026-11-01: ASHA Village-Level Oral Screening</div>
                  <p className="text-slate-600 text-[11px]">Identified 2.5cm leukoplakic plaque on left buccal mucosa with pain score 6/10.</p>
                </div>
              </div>
            </div>

            <div className="flex gap-2 pt-2 border-t">
              <Button
                onClick={() => {
                  setReviewNoteForm((prev) => ({ ...prev, patientCode: selectedHistoryPatient }));
                  setActiveSection('review_notes');
                }}
                className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
              >
                <FileSignature className="w-3.5 h-3.5 mr-1" />
                <span>Add Doctor Review Note</span>
              </Button>
              <Button
                onClick={() => setActiveSection('prescriptions')}
                className="bg-[#FF8C42] hover:bg-[#e07530] text-white text-xs font-bold"
              >
                <Pill className="w-3.5 h-3.5 mr-1" />
                <span>Prescribe Medication</span>
              </Button>
            </div>
          </Card>
        )}

        {/* 5. Patient Shared Reports (Only Authorized under Consent) */}
        {activeSection === 'shared_reports' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'రోగి పంచుకున్న అధీకృత నివేదికలు' : 'Authorized Patient Shared Reports (DPDP Compliant)'}
                </h2>
                <p className="text-xs text-slate-500">
                  Only reports explicitly shared by patients with verified digital consent appear in this clinical viewer.
                </p>
              </div>
              <Badge variant="success">Access Permitted</Badge>
            </div>

            <div className="space-y-4">
              {sharedReports.map((rep) => (
                <div key={rep.id} className="p-5 rounded-2xl border border-slate-200 bg-white space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-3">
                    <div>
                      <h4 className="font-extrabold text-sm text-slate-900">{rep.title}</h4>
                      <span className="text-xs text-slate-500">
                        Patient: <strong>{rep.patientName}</strong> ({rep.patientCode}) • Uploaded {rep.uploadedDate}
                      </span>
                    </div>
                    <Badge variant="info">{rep.reportType}</Badge>
                  </div>

                  <div className="p-3 bg-slate-50 rounded-xl text-xs space-y-1">
                    <span className="font-bold text-slate-700">Pathology / Diagnostic Findings:</span>
                    <p className="text-slate-800 font-medium">{rep.findings}</p>
                    <div className="text-[11px] text-slate-400 mt-1">Investigating Lab: {rep.lab}</div>
                  </div>

                  <div className="flex justify-end gap-2 pt-1">
                    <Button
                      onClick={() => addToast(`Opening encrypted file preview for ${rep.title}...`, 'info')}
                      variant="outline"
                      className="text-xs font-bold"
                    >
                      <Eye className="w-3.5 h-3.5 mr-1" />
                      <span>View Report</span>
                    </Button>
                    <Button
                      onClick={() => addToast(`Downloading verified clinical PDF: ${rep.title}`, 'success')}
                      className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold"
                    >
                      <Download className="w-3.5 h-3.5 mr-1" />
                      <span>Download Authorized Report</span>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 6. Oral Screening Results */}
        {activeSection === 'screening_results' && (
          <Card className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'నోటి స్క్రీనింగ్ AI విశ్లేషణ ఫలితాలు' : 'Oral Screening Photographic & AI Inference Results'}
                </h2>
                <p className="text-xs text-slate-500">
                  Dual-angle mucosal photo inspection, AI lesion localization bounding box, and clinical grading.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="text-xs font-bold text-slate-600">Select Patient:</span>
                <select
                  value={selectedScreeningPatient}
                  onChange={(e) => setSelectedScreeningPatient(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-mono font-bold text-teal-700"
                >
                  {assignedPatients.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Intraoral photo display simulator with AI box */}
              <div className="p-4 rounded-2xl bg-slate-900 text-white space-y-3">
                <div className="flex justify-between items-center text-xs border-b border-slate-800 pb-2">
                  <span className="font-bold text-teal-400">Target Area: Left Buccal Mucosa</span>
                  <Badge variant="danger">High Dysplasia Risk</Badge>
                </div>

                <div className="relative aspect-4/3 rounded-xl bg-slate-800 flex items-center justify-center overflow-hidden border border-slate-700">
                  {/* Visual simulated lesion */}
                  <div className="w-40 h-28 rounded-2xl bg-rose-950/70 border-2 border-rose-400 border-dashed flex flex-col items-center justify-center p-2 relative">
                    <span className="absolute -top-3 left-2 bg-rose-600 text-white font-mono text-[9px] px-1.5 py-0.5 rounded font-bold">
                      AI: Leukoplakia (Conf: 92%)
                    </span>
                    <div className="w-16 h-8 bg-rose-200/40 rounded-full blur-xs" />
                    <span className="text-[10px] text-rose-200 font-semibold mt-1">2.5 cm Lesion Area</span>
                  </div>

                  <div className="absolute bottom-2 left-2 right-2 bg-black/60 backdrop-blur-xs p-2 rounded-lg text-[10px] flex justify-between items-center">
                    <span>Quality Index: 94/100 (Sharp, Glare-free)</span>
                    <span className="text-emerald-400 font-bold">In-Memory Pre-inference Passed</span>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-[10px]">
                  <div className="p-2 rounded-lg bg-slate-800 border border-slate-700">
                    <span className="text-slate-400 block">Sharpness</span>
                    <strong className="text-teal-300">96.4%</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800 border border-slate-700">
                    <span className="text-slate-400 block">Illumination</span>
                    <strong className="text-teal-300">Adequate</strong>
                  </div>
                  <div className="p-2 rounded-lg bg-slate-800 border border-slate-700">
                    <span className="text-slate-400 block">Resolution</span>
                    <strong className="text-teal-300">1920x1080</strong>
                  </div>
                </div>
              </div>

              {/* Clinical AI Assessment & Decisions */}
              <div className="space-y-4 text-xs">
                <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 space-y-2">
                  <div className="flex justify-between items-center">
                    <strong className="text-sm font-black text-rose-900">AI Pathology Classification</strong>
                    <Badge variant="danger">SUSPICIOUS_FOR_CLINICAL_REVIEW</Badge>
                  </div>
                  <div className="space-y-1 text-rose-800 text-[11px]">
                    <div><strong>Identified Pattern:</strong> Thick, verrucous / homogeneous leukoplakic plaque.</div>
                    <div><strong>Differential Diagnosis:</strong> Erythroleukoplakia vs. In-situ Carcinoma.</div>
                    <div><strong>Statutory SLA:</strong> 24-hour mandatory Medical Officer verification.</div>
                  </div>
                </div>

                <div className="p-4 rounded-2xl bg-slate-50 border space-y-3">
                  <span className="font-bold text-slate-800 block">Doctor Sign-off & Disposition:</span>
                  <div className="space-y-2">
                    <Button
                      onClick={() => {
                        addToast(`Diagnosis confirmed for ${selectedScreeningPatient}. Case locked with cryptographic signature.`, 'success');
                      }}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs py-2.5"
                    >
                      <CheckCircle2 className="w-4 h-4 mr-1.5" />
                      <span>Confirm High Risk & Authorize Immediate Biopsy</span>
                    </Button>

                    <Button
                      onClick={() => {
                        setActiveSection('referrals');
                      }}
                      className="w-full bg-[#FF8C42] hover:bg-[#e07530] text-white font-bold text-xs py-2.5"
                    >
                      <Share2 className="w-4 h-4 mr-1.5" />
                      <span>Escalate to KGH Visakhapatnam Oncology Team</span>
                    </Button>

                    <Button
                      onClick={() => {
                        setActiveSection('video_consultations');
                      }}
                      variant="outline"
                      className="w-full text-xs font-bold border-teal-300 text-teal-800 hover:bg-teal-50"
                    >
                      <Video className="w-4 h-4 mr-1.5" />
                      <span>Launch Video Consultation Room</span>
                    </Button>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* 7. Video Consultations */}
        {activeSection === 'video_consultations' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'ఈరోజు షెడ్యూల్ చేయబడిన టెలి-కాల్స్' : "Today's Tele-Oncology Video Appointments"}
                </h2>
                <p className="text-xs text-slate-500">
                  Direct encrypted connection to PHC telemedicine sub-centres in ITDA Paderu.
                </p>
              </div>
              <Badge variant="success">Room Ready</Badge>
            </div>

            <div className="space-y-4">
              {appointments.map((apt) => (
                <div key={apt.id} className="p-5 rounded-2xl border border-emerald-200 bg-emerald-50/50 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <span className="font-mono text-xs font-bold text-teal-700">{apt.patientCode}</span>
                    <h4 className="font-bold text-sm text-slate-900">{apt.patientName}</h4>
                    <p className="text-xs text-slate-600">{apt.specialty} • {apt.time}</p>
                    <div className="text-[11px] text-slate-500">{apt.phc}</div>
                  </div>

                  <Link to={`/telemedicine/consultations/${apt.id}`}>
                    <Button
                      data-testid={`start-call-${apt.id}`}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md flex items-center gap-2"
                    >
                      <Video className="w-4 h-4 animate-pulse" />
                      <span>Join Consultation Room</span>
                    </Button>
                  </Link>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* Biopsy Investigations */}
        {activeSection === 'investigations' && (
          <Card className="p-6 space-y-4">
            <div className="border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {isTe ? 'కణజాల బయాప్సీ మరియు పాథాలజీ పైప్‌లైన్' : 'Tissue Biopsy & Pathology Pipeline'}
              </h2>
              <p className="text-xs text-slate-500">
                Histopathology examination orders, tissue transport tracking, and lab confirmations.
              </p>
            </div>
            <div className="p-4 rounded-xl border border-teal-200 bg-teal-50/50 space-y-2 text-xs">
              <div className="flex justify-between items-center">
                <span className="font-bold text-teal-900">Patient: Pangi Nani (AD-GMD-00461)</span>
                <Badge variant="warning">Pathology Verified</Badge>
              </div>
              <p className="text-slate-700">
                Diagnosis: <strong>Oral epithelial dysplasia</strong> (WHO Grade II) with hyperkeratosis on left buccal mucosa.
              </p>
              <div className="text-[11px] text-slate-500">
                Pathologist: Dr. P. Arundhati, KGH Visakhapatnam • Specimen received in 10% neutral buffered formalin.
              </div>
            </div>
          </Card>
        )}

        {/* Doctor Schedule */}
        {activeSection === 'schedule' && (
          <Card className="p-6 space-y-4">
            <div className="border-b pb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'వైద్యుల వారపు షెడ్యూల్ మరియు టెలి-క్లినిక్' : 'Weekly Availability & Tele-Clinic Slots'}
                </h2>
                <p className="text-xs text-slate-500">
                  Manage tele-consultation availability for PHC G. Madugula and ITDA Paderu sub-centres.
                </p>
              </div>
              <Button
                data-testid="save-schedule-btn"
                onClick={() => addToast('Weekly schedule updated and synchronized across all PHC sub-centres!', 'success')}
                className="bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-xs"
              >
                <CalendarCheck className="w-3.5 h-3.5 mr-1" />
                <span>Save Weekly Schedule</span>
              </Button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div className="p-3 bg-slate-50 rounded-xl border">
                <span className="font-bold text-slate-800 block">Monday - Wednesday</span>
                <p className="text-slate-500 mt-1">02:00 PM - 05:00 PM (Tele-Oncology OPD)</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border">
                <span className="font-bold text-slate-800 block">Thursday - Friday</span>
                <p className="text-slate-500 mt-1">10:00 AM - 01:00 PM (Clinical Biopsy Review)</p>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl border">
                <span className="font-bold text-slate-800 block">Saturday</span>
                <p className="text-slate-500 mt-1">09:00 AM - 12:00 PM (Emergency Tele-Triage)</p>
              </div>
            </div>
          </Card>
        )}

        {/* 8. Doctor Review Notes */}
        {activeSection === 'review_notes' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {isTe ? 'డాక్టర్ సమీక్ష నోట్స్ సమర్పణ' : 'Author Clinical Review Notes & Expert Opinion'}
              </h2>
              <p className="text-xs text-slate-500">
                Record official clinical diagnosis and sign off for Medical Officer records.
              </p>
            </div>

            <form onSubmit={handleSubmitReviewNotes} className="space-y-4 max-w-2xl text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Target Patient Code</label>
                <input
                  type="text"
                  value={reviewNoteForm.patientCode}
                  onChange={(e) => setReviewNoteForm({ ...reviewNoteForm, patientCode: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 font-mono font-bold bg-slate-50"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Clinical Impression / Diagnosis</label>
                <textarea
                  rows="2"
                  value={reviewNoteForm.clinicalImpression}
                  onChange={(e) => setReviewNoteForm({ ...reviewNoteForm, clinicalImpression: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Clinical Action & Recommendation</label>
                <textarea
                  rows="3"
                  value={reviewNoteForm.recommendation}
                  onChange={(e) => setReviewNoteForm({ ...reviewNoteForm, recommendation: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <Button
                type="submit"
                className="bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md"
              >
                <FileSignature className="w-4 h-4 mr-1.5" />
                <span>Sign & Save Clinical Opinion</span>
              </Button>
            </form>
          </Card>
        )}

        {/* 9. Prescriptions (Rx) */}
        {activeSection === 'prescriptions' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'మందుల చీటీ (ప్రిస్క్రిప్షన్)' : 'Digital Prescription (Rx) Generator'}
                </h2>
                <p className="text-xs text-slate-500">
                  Issue medical therapy, topical ointments, and nutritional supplements.
                </p>
              </div>
              <Button
                onClick={() => window.print()}
                variant="outline"
                className="text-xs font-bold"
              >
                <Printer className="w-3.5 h-3.5 mr-1" />
                <span>Print Rx Slip</span>
              </Button>
            </div>

            <div className="space-y-3">
              <span className="text-xs font-bold text-slate-700">Active Prescribed Medications:</span>
              <div className="space-y-2">
                {rxList.map((rx) => (
                  <div key={rx.id} className="p-3 rounded-xl bg-slate-50 border flex justify-between items-center text-xs">
                    <div>
                      <strong className="text-slate-900">{rx.medicine}</strong>
                      <div className="text-slate-500 mt-0.5">
                        {rx.dosage} • {rx.frequency} • {rx.duration}
                      </div>
                    </div>
                    <Badge variant="success">Active</Badge>
                  </div>
                ))}
              </div>
            </div>

            {/* Add new medication form */}
            <form onSubmit={handleAddRx} className="p-4 bg-teal-50/50 rounded-2xl border border-teal-200 space-y-3 text-xs">
              <span className="font-bold text-teal-900 block">Add New Medication / Therapy:</span>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  required
                  placeholder="Medicine name (e.g. Antioxidant capsule)"
                  value={newRx.medicine}
                  onChange={(e) => setNewRx({ ...newRx, medicine: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white"
                />
                <input
                  type="text"
                  placeholder="Dosage (e.g. 1 Tablet)"
                  value={newRx.dosage}
                  onChange={(e) => setNewRx({ ...newRx, dosage: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <select
                  value={newRx.frequency}
                  onChange={(e) => setNewRx({ ...newRx, frequency: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="OD">OD (Once daily)</option>
                  <option value="BD">BD (Twice daily)</option>
                  <option value="TDS">TDS (Three times daily)</option>
                  <option value="SOS">SOS (As needed)</option>
                </select>
                <input
                  type="text"
                  placeholder="Duration (e.g. 14 days)"
                  value={newRx.duration}
                  onChange={(e) => setNewRx({ ...newRx, duration: e.target.value })}
                  className="p-2.5 rounded-xl border border-slate-200 bg-white"
                />
              </div>

              <Button type="submit" className="bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs">
                <PlusCircle className="w-3.5 h-3.5 mr-1" />
                <span>Add to Prescription</span>
              </Button>
            </form>
          </Card>
        )}

        {/* 10. Specialist Referrals */}
        {activeSection === 'referrals' && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-black text-slate-900">Specialist Tertiary Oncology Referrals</h2>
            <p className="text-xs text-slate-500">
              Escalate high-risk patients to King George Hospital (KGH) or Regional Cancer Centre (RCC).
            </p>
            <div className="p-4 rounded-xl border border-orange-200 bg-orange-50/50 space-y-2 text-xs">
              <span className="font-bold text-orange-900">Active Tertiary Referral: AD-GMD-00461 (Pangi Nani)</span>
              <p className="text-orange-800">
                Reason: Pre-cancerous leukoplakic dysplasia requiring specialist surgical oncology evaluation and cryotherapy / laser excision.
              </p>
              <div className="text-[11px] text-slate-500 pt-1 border-t border-orange-200 flex justify-between items-center">
                <span>Facility: King George Hospital Visakhapatnam</span>
                <span className="font-bold text-emerald-700">Free ITDA Transport Coordinated (108/104)</span>
              </div>
            </div>
          </Card>
        )}

        {/* 11. Follow-up Recommendations */}
        {activeSection === 'followups' && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-black text-slate-900">Doctor Follow-up Schedule</h2>
            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-xl bg-slate-50 border flex justify-between items-center">
                <div>
                  <strong className="text-slate-900">Pangi Nani (AD-GMD-00461)</strong>
                  <div className="text-slate-500">Post-biopsy 14-day tele-mucoscopy review</div>
                </div>
                <Badge variant="warning">Nov 24, 2026</Badge>
              </div>
              <div className="p-3 rounded-xl bg-slate-50 border flex justify-between items-center">
                <div>
                  <strong className="text-slate-900">Pangi Somulu (AD-GMD-00462)</strong>
                  <div className="text-slate-500">Tongue ulcer histopathology review & surgery date</div>
                </div>
                <Badge variant="danger">Nov 20, 2026</Badge>
              </div>
            </div>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboardPage;
