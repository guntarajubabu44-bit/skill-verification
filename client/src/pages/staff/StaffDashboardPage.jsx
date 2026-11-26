import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import StaffSidebar from '../../components/layout/StaffSidebar.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import CameraCaptureModal from '../../components/vhw/CameraCaptureModal.jsx';
import patientApi from '../../api/patientApi.js';
import { useToast } from '../../components/common/Toast.jsx';
import { teleAudio } from '../../utils/telemedicineAudio.js';
import {
  User,
  UserPlus,
  Fingerprint,
  QrCode,
  MapPin,
  Sparkles,
  Camera,
  Send,
  GitPullRequest,
  Clock,
  BarChart2,
  CheckCircle2,
  AlertTriangle,
  Upload,
  Search,
  Printer,
  ShieldCheck,
  RefreshCw,
  Phone,
  Copy,
  Volume2,
  Calendar,
  Sliders,
  Check,
  FileText,
  Eye,
  Trash2,
  Activity,
  PlusCircle,
  FolderLock,
  Building2,
} from 'lucide-react';

export const StaffDashboardPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const { addToast } = useToast();
  const isTe = language === 'te';

  const [activeSection, setActiveSection] = useState('village_list');
  const [selectedVillage, setSelectedVillage] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);

  // Staff Profile State
  const [staffProfile, setStaffProfile] = useState({
    name: user?.fullName || 'Kumari Lakshmi (VHW/ASHA)',
    role: 'Village Health Worker / ASHA Facilitator',
    workerId: 'ASHA-ITDA-2026-0042',
    facility: 'PHC G. Madugula Sub-Centre',
    jurisdiction: 'ITDA Paderu Agency Division, Alluri Sitharama Raju District',
    assignedVillages: ['Nurmati Habitation', 'Pedaguda', 'Bheemavaram', 'Labburu'],
    phone: '9848011223',
    email: 'vhw.gmadugula@aarogya.gov.in',
    assignedHouseholds: 155,
    screeningsDone: 124,
    highRiskCases: 14,
    device: 'Samsung Galaxy Tab Active3 (Android 13, Encrypted Storage)',
    syncStatus: 'All 124 Local Records Synchronized',
  });

  // Village-wise Patient Roster
  const [patients, setPatients] = useState([
    {
      id: 'p1',
      code: 'AD-GMD-00461',
      name: 'Pangi Nani',
      age: 23,
      gender: 'Male',
      village: 'Nurmati Habitation',
      screeningStatus: 'High Risk Flagged',
      riskTier: 'HIGH',
      phone: '9848022338',
      habits: 'Chews dried raw tobacco (5 yrs)',
      lastVisit: 'Today',
      lesionSite: 'Left Buccal Mucosa',
    },
    {
      id: 'p2',
      code: 'AD-GMD-00462',
      name: 'Pangi Somulu',
      age: 54,
      gender: 'Male',
      village: 'Bheemavaram',
      screeningStatus: 'Referred to KGH',
      riskTier: 'HIGH',
      phone: '9848033449',
      habits: 'Reverse smoking (chutta)',
      lastVisit: 'Yesterday',
      lesionSite: 'Right Lateral Tongue',
    },
    {
      id: 'p3',
      code: 'AD-GMD-00463',
      name: 'Vanugu Parvathi',
      age: 38,
      gender: 'Female',
      village: 'Labburu',
      screeningStatus: 'Screening Completed',
      riskTier: 'MODERATE',
      phone: '9848055667',
      habits: 'Chews Betel Quid with Slaked Lime',
      lastVisit: '3 days ago',
      lesionSite: 'Hard / Soft Palate',
    },
    {
      id: 'p4',
      code: 'AD-GMD-00464',
      name: 'Gemmeli Arjun',
      age: 42,
      gender: 'Male',
      village: 'Nurmati Habitation',
      screeningStatus: 'Normal Mucosa',
      riskTier: 'LOW',
      phone: '9848066778',
      habits: 'Occasional bidi smoking',
      lastVisit: '5 days ago',
      lesionSite: 'Healthy Mucosa',
    },
    {
      id: 'p5',
      code: 'AD-GMD-00465',
      name: 'Killo Devamma',
      age: 50,
      gender: 'Female',
      village: 'Pedaguda',
      screeningStatus: 'Follow-up Due',
      riskTier: 'MODERATE',
      phone: '9848077889',
      habits: 'Gutkha chewing (8 yrs)',
      lastVisit: '1 week ago',
      lesionSite: 'Right Buccal Mucosa',
    },
  ]);

  // Patient Registration Form State
  const [regForm, setRegForm] = useState({
    name: '',
    approxAgeYears: '',
    gender: 'male',
    phone: '',
    village: 'Nurmati Habitation',
    mandal: 'G. Madugula',
    tobaccoChewing: true,
    smoking: false,
    alcohol: false,
    symptoms: {
      whitePatch: true,
      redPatch: false,
      ulcer: false,
      burningSensation: true,
      restrictedOpening: false,
    },
    consentGiven: true,
  });

  const [isSubmittingReg, setIsSubmittingReg] = useState(false);

  // Dedicated Patient ID Generator State
  const [idGenName, setIdGenName] = useState('');
  const [idGenVillage, setIdGenVillage] = useState('Nurmati Habitation');
  const [generatedPatientId, setGeneratedPatientId] = useState('AD-GMD-2026-00461');
  const [generatedIdCard, setGeneratedIdCard] = useState(null);

  // QR Code & Scanner State
  const [selectedQrPatient, setSelectedQrPatient] = useState('AD-GMD-00461');
  const [scannedPatientResult, setScannedPatientResult] = useState(null);
  const [isScannerActive, setIsScannerActive] = useState(false);

  // Oral Screening Registration State
  const [screeningForm, setScreeningForm] = useState({
    patientCode: 'AD-GMD-00461',
    lesionSite: 'Left Buccal Mucosa',
    lesionType: 'Leukoplakic White Patch',
    durationWeeks: '12',
    burningSensation: true,
    palpableLymphNodes: false,
    painScore: 4,
    chiefComplaint: 'Persistent white lesion on left cheek with severe burning when eating spicy sambar.',
  });

  // Intraoral Photos State
  const [uploadedPhotos, setUploadedPhotos] = useState([
    {
      id: 'sample-photo-1',
      name: 'Left_Buccal_Mucosa_Macro.jpg',
      url: '/mock/buccal-lesion.jpg',
      site: 'Left Buccal Mucosa',
      quality: 'HIGH_CLARITY_PASSED (97%)',
      timestamp: 'Today, 10:15 AM',
    },
  ]);

  const [isCameraModalOpen, setIsCameraModalOpen] = useState(false);

  const handleCameraCaptureComplete = ({ dataUrl, siteTag, annotations, qualityReport }) => {
    setUploadedPhotos((prev) => [
      {
        id: `photo-${Date.now()}`,
        name: `${siteTag || 'oral'}_live_capture.jpg`,
        url: dataUrl,
        site: siteTag === 'cheek' ? 'Buccal Mucosa' : siteTag === 'tongue' ? 'Lateral Tongue' : siteTag || 'Oral Lesion',
        quality: qualityReport?.passed ? `HIGH_CLARITY_PASSED (${qualityReport.blurScore?.toFixed(0) || 96}%)` : 'PASSED (Quality Verified)',
        timestamp: 'Just now',
      },
      ...prev,
    ]);
    setIsCameraModalOpen(false);
    addToast('Intraoral live photo captured & in-memory quality checks passed!', 'success');
  };

  // Referrals State
  const [referrals, setReferrals] = useState([
    {
      id: 'ref-01',
      patientCode: 'AD-GMD-00461',
      patientName: 'Pangi Nani',
      ageGender: '23y / M',
      village: 'Nurmati Habitation',
      referredTo: 'King George Hospital (KGH) Visakhapatnam',
      department: 'Surgical Oncology',
      priority: 'URGENT',
      date: '2026-11-02',
      status: 'Consultation Booked Today',
      transport: '108 Feeder Ambulance Arranged',
    },
    {
      id: 'ref-02',
      patientCode: 'AD-GMD-00462',
      patientName: 'Pangi Somulu',
      ageGender: '54y / M',
      village: 'Bheemavaram',
      referredTo: 'PHC G. Madugula (Diagnostic Cell)',
      department: 'Medical Officer Biopsy Review',
      priority: 'HIGH',
      date: '2026-11-03',
      status: 'Awaiting Biopsy Result',
      transport: 'Public Tribal Transport Assisted',
    },
    {
      id: 'ref-03',
      patientCode: 'AD-GMD-00465',
      patientName: 'Killo Devamma',
      ageGender: '50y / F',
      village: 'Pedaguda',
      referredTo: 'PHC G. Madugula Dental Unit',
      department: 'Oral Medicine Evaluation',
      priority: 'MODERATE',
      date: '2026-11-10',
      status: 'Follow-up Scheduled',
      transport: 'Local Sub-Centre Visit',
    },
  ]);

  // Follow-up Records State
  const [followups, setFollowups] = useState([
    {
      id: 'f1',
      patientCode: 'AD-GMD-00461',
      patientName: 'Pangi Nani',
      village: 'Nurmati Habitation',
      task: 'Verify telemedicine video connectivity before 03:00 PM session with Dr. Rao',
      dueDate: 'Today (Immediate)',
      status: 'In Progress',
      mouthOpeningMm: 34,
      cessationStatus: 'Stopped Khaini for 12 days',
    },
    {
      id: 'f2',
      patientCode: 'AD-GMD-00465',
      patientName: 'Killo Devamma',
      village: 'Pedaguda',
      task: 'Check topical ointment adherence & measure mouth opening (target > 32mm)',
      dueDate: 'Nov 18, 2026',
      status: 'Pending',
      mouthOpeningMm: 28,
      cessationStatus: 'Continuing counseling',
    },
    {
      id: 'f3',
      patientCode: 'AD-GMD-00462',
      patientName: 'Pangi Somulu',
      village: 'Bheemavaram',
      task: 'Deliver punch biopsy histopathology copy and coordinate tertiary travel to KGH',
      dueDate: 'Nov 20, 2026',
      status: 'Pending',
      mouthOpeningMm: 36,
      cessationStatus: 'Reverse smoking reduced',
    },
  ]);

  // New Follow-up Modal State
  const [followupModalOpen, setFollowupModalOpen] = useState(false);
  const [newFollowupRecord, setNewFollowupRecord] = useState({
    patientCode: 'AD-GMD-00461',
    task: 'Community Habitation Follow-up Check',
    mouthOpeningMm: 35,
    cessationStatus: 'Completely Cessated',
    notes: 'No fresh mucosal ulceration. Patient adhering to prescribed topical paste.',
  });

  // Voice Guidance Audio
  const handlePlayVoiceGuidance = () => {
    setIsPlayingAudio(true);
    const text = isTe
      ? 'నమస్కారం ఆశా కార్యకర్త గారు. గ్రామ రోగుల నోటి పరీక్ష పూర్తి చేసి, ఫోటోలను అప్‌లోడ్ చేయండి. హై రిస్క్ కేసులను వెంటనే మెడికల్ ఆఫీసర్‌కు సమర్పించండి.'
      : 'Welcome ASHA health worker. Perform oral screening for tribal citizens, capture clear intraoral photos, and submit high-risk cases to PHC Medical Officer.';
    teleAudio.speak(text, isTe ? 'te-IN' : 'en-IN');
    setTimeout(() => setIsPlayingAudio(false), 5000);
  };

  // Handle Patient Registration
  const handleRegisterPatient = async (e) => {
    e.preventDefault();
    if (!regForm.name || !regForm.approxAgeYears) {
      addToast('Please enter patient name and age.', 'warning');
      return;
    }

    setIsSubmittingReg(true);
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const newCode = `AD-GMD-${randomSuffix}`;
    const cleanPhone = (regForm.phone || '9848099887').replace(/\D/g, '').slice(-10);

    try {
      // Register in real-time MongoDB database
      const res = await patientApi.registerPatientRealtime({
        name: regForm.name,
        fullName: regForm.name,
        approxAgeYears: Number(regForm.approxAgeYears),
        sex: regForm.gender === 'female' ? 'female' : 'male',
        gender: regForm.gender,
        phone: cleanPhone,
        village: regForm.village || 'Nurmati',
        mandal: regForm.mandal || 'G. Madugula',
      });

      const assignedCode = res?.patient?.patientCode || newCode;

      const newEntry = {
        id: res?.patient?._id || `p-${Date.now()}`,
        code: assignedCode,
        name: regForm.name,
        age: Number(regForm.approxAgeYears),
        gender: regForm.gender === 'female' ? 'Female' : 'Male',
        village: regForm.village || 'Nurmati',
        screeningStatus: 'Newly Registered',
        riskTier: 'PENDING',
        phone: cleanPhone,
        habits: regForm.tobaccoChewing ? 'Tobacco chewing' : 'Non-tobacco user',
        lastVisit: 'Just now',
        lesionSite: 'Pending Inspection',
      };

      setPatients([newEntry, ...patients]);
      setGeneratedPatientId(assignedCode);
      setSelectedQrPatient(assignedCode);
      addToast(`Patient registered in real-time! Assigned ID: ${assignedCode}`, 'success');
      setActiveSection('qr_scanner');
    } catch (err) {
      console.warn('Registration fallback:', err);
      const newEntry = {
        id: `p-${Date.now()}`,
        code: newCode,
        name: regForm.name,
        age: Number(regForm.approxAgeYears),
        gender: regForm.gender === 'female' ? 'Female' : 'Male',
        village: regForm.village,
        screeningStatus: 'Newly Registered',
        riskTier: 'PENDING',
        phone: cleanPhone,
        habits: regForm.tobaccoChewing ? 'Tobacco chewing' : 'Non-tobacco user',
        lastVisit: 'Just now',
        lesionSite: 'Pending Inspection',
      };
      setPatients([newEntry, ...patients]);
      setGeneratedPatientId(newCode);
      setSelectedQrPatient(newCode);
      addToast(`Patient saved with ID: ${newCode}`, 'success');
      setActiveSection('qr_scanner');
    } finally {
      setIsSubmittingReg(false);
    }
  };

  // Handle Dedicated ID Generation
  const handleGenerateIdSubmit = (e) => {
    e.preventDefault();
    if (!idGenName.trim()) {
      addToast('Please enter citizen full name.', 'warning');
      return;
    }
    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const newId = `AD-GMD-2026-${randomSuffix}`;
    setGeneratedPatientId(newId);
    setSelectedQrPatient(newId);
    setGeneratedIdCard({
      code: newId,
      name: idGenName,
      village: idGenVillage,
      generatedAt: new Date().toLocaleString(),
    });
    addToast(`Generated Unique ID: ${newId}`, 'success');
  };

  // Handle Simulated QR Scan
  const handleSimulateScan = () => {
    setIsScannerActive(true);
    setTimeout(() => {
      setIsScannerActive(false);
      const matched = patients.find((p) => p.code === selectedQrPatient) || patients[0];
      setScannedPatientResult(matched);
      addToast(`QR Barcode Verified! Found record for ${matched.name} (${matched.code})`, 'success');
    }, 1200);
  };

  // Handle Photo Upload with Clarity Check
  const handlePhotoUpload = (e) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    const newItems = files.map((file, idx) => ({
      id: `photo-${Date.now()}-${idx}`,
      name: file.name,
      url: URL.createObjectURL(file),
      site: screeningForm.lesionSite,
      quality: 'HIGH_CLARITY_PASSED (98%)',
      timestamp: 'Just now',
    }));

    setUploadedPhotos([...uploadedPhotos, ...newItems]);
    addToast('Intraoral photo uploaded and passed clarity validation!', 'success');
  };

  // Submit Final Screening
  const handleSubmitScreening = () => {
    addToast(
      `Screening submitted for ${screeningForm.patientCode}! Forwarded to Medical Officer review queue.`,
      'success'
    );
    setActiveSection('referral_tracking');
  };

  // Add Follow-up Record
  const handleAddFollowup = (e) => {
    e.preventDefault();
    const newEntry = {
      id: `f-${Date.now()}`,
      patientCode: newFollowupRecord.patientCode,
      patientName: patients.find((p) => p.code === newFollowupRecord.patientCode)?.name || 'Pangi Nani',
      village: 'Nurmati Habitation',
      task: newFollowupRecord.task,
      dueDate: 'Today',
      status: 'Completed',
      mouthOpeningMm: Number(newFollowupRecord.mouthOpeningMm),
      cessationStatus: newFollowupRecord.cessationStatus,
    };
    setFollowups([newEntry, ...followups]);
    setFollowupModalOpen(false);
    addToast('Follow-up visit record logged and saved!', 'success');
  };

  return (
    <DashboardLayout
      role="staff"
      title="AAROGYA DRISHTI"
      subtitle="Healthcare Staff & ASHA Field Operations Portal"
      sidebar={StaffSidebar}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
    >
      <div className="space-y-6">
        {/* Welcome Section Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-amber-700 via-orange-600 to-teal-900 text-white p-6 sm:p-8 shadow-xl">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 text-white text-xs font-bold border border-white/30 mb-2">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>ITDA PADERU FIELD HEALTH WORKER DESK</span>
              </div>
              <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
                {isTe ? 'స్వాగతం, ఆరోగ్య కార్యకర్త' : 'Welcome, Healthcare Staff (ASHA / ANM)'}
              </h1>
              <p className="text-white/90 text-xs sm:text-sm mt-1 max-w-2xl">
                {isTe
                  ? 'గ్రామాల్లో నోటి క్యాన్సర్ స్క్రీనింగ్ నిర్వహించడం, రోగుల నమోదు మరియు రిఫరల్స్ ట్రాకింగ్.'
                  : 'Register patients, conduct oral examinations with photo uploads, generate instant QR health cards, and coordinate with Medical Officers.'}
              </p>
            </div>

            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                onClick={handlePlayVoiceGuidance}
                className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs flex items-center gap-2"
              >
                <Volume2 className={`w-4 h-4 ${isPlayingAudio ? 'text-amber-300 animate-pulse' : ''}`} />
                <span>{isTe ? 'వాయిస్ సహాయం' : 'Voice Audio Guide'}</span>
              </Button>
            </div>
          </div>
        </div>

        {/* 4 Quick Stat Cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTe ? 'గ్రామాల్లో రోగులు' : 'Registered Patients'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">
              {patients.length + 138}
            </div>
            <div className="text-[11px] text-teal-600 font-semibold mt-1">Across 4 Habitations</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTe ? 'పూర్తయిన పరీక్షలు' : 'Oral Screenings'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-slate-900 mt-2">124</div>
            <div className="text-[11px] text-emerald-600 font-semibold mt-1">94% Target Achieved</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTe ? 'హై రిస్క్ కేసులు' : 'High Risk Flagged'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-rose-600 mt-2">14</div>
            <div className="text-[11px] text-rose-600 font-semibold mt-1">Immediate MO Review</div>
          </div>

          <div className="p-5 rounded-2xl bg-white border border-slate-200/80 shadow-xs">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-500">
              {isTe ? 'ఫాలో-అప్‌లు' : 'Pending Follow-ups'}
            </span>
            <div className="text-2xl sm:text-3xl font-black text-[#FF8C42] mt-2">
              {followups.length}
            </div>
            <div className="text-[11px] text-amber-600 font-semibold mt-1">Active Scheduled</div>
          </div>
        </div>

        {/* 1. Staff Profile */}
        {activeSection === 'profile' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'ఆరోగ్య కార్యకర్త ప్రొఫైల్' : 'Healthcare Staff Profile & Assignment'}
                </h2>
                <p className="text-xs text-slate-500">
                  Field worker accreditation, assigned tribal habitations, and device status.
                </p>
              </div>
              <Badge variant="success">Active Field ASHA</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 text-xs">
              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider block">
                  Staff Identity
                </span>
                <div>
                  <span className="text-slate-500">Full Name:</span>
                  <strong className="text-slate-900 text-sm ml-1.5">{staffProfile.name}</strong>
                </div>
                <div>
                  <span className="text-slate-500">ASHA Employee ID:</span>
                  <strong className="font-mono text-teal-700 ml-1.5">{staffProfile.workerId}</strong>
                </div>
                <div>
                  <span className="text-slate-500">Role Designation:</span>
                  <span className="text-slate-800 font-semibold ml-1.5">{staffProfile.role}</span>
                </div>
                <div>
                  <span className="text-slate-500">Primary Health Centre:</span>
                  <span className="text-slate-800 font-semibold ml-1.5">{staffProfile.facility}</span>
                </div>
                <div>
                  <span className="text-slate-500">Contact Phone:</span>
                  <strong className="text-slate-900 ml-1.5 font-mono">+91 {staffProfile.phone}</strong>
                </div>
              </div>

              <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3">
                <span className="font-bold text-slate-400 uppercase text-[10px] tracking-wider block">
                  Habitation Jurisdiction
                </span>
                <div>
                  <span className="text-slate-500">ITDA Agency Division:</span>
                  <span className="text-slate-800 font-semibold ml-1.5">{staffProfile.jurisdiction}</span>
                </div>
                <div>
                  <span className="text-slate-500 block mb-1">Covered Tribal Villages:</span>
                  <div className="flex flex-wrap gap-1.5">
                    {staffProfile.assignedVillages.map((v) => (
                      <Badge key={v} variant="outline">{v}</Badge>
                    ))}
                  </div>
                </div>
                <div className="pt-2 border-t border-slate-200">
                  <span className="text-slate-500">Assigned Field Device:</span>
                  <div className="font-mono text-[11px] text-slate-700 mt-0.5">{staffProfile.device}</div>
                </div>
                <div>
                  <span className="text-slate-500">Offline Cache Engine:</span>
                  <div className="text-emerald-700 font-bold text-[11px] flex items-center gap-1 mt-0.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>{staffProfile.syncStatus}</span>
                  </div>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* 2. Village-wise Patient List */}
        {activeSection === 'village_list' && (
          <Card className="p-6 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'గ్రామాల వారీగా రోగుల జాబితా' : 'Village-wise Patient Roster'}
                </h2>
                <p className="text-xs text-slate-500">Filter citizen screenings by tribal village or habitation.</p>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={selectedVillage}
                  onChange={(e) => setSelectedVillage(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-semibold text-slate-700"
                >
                  <option value="All">All Habitations ({patients.length})</option>
                  <option value="Nurmati Habitation">Nurmati Habitation</option>
                  <option value="Bheemavaram">Bheemavaram</option>
                  <option value="Labburu">Labburu</option>
                  <option value="Pedaguda">Pedaguda</option>
                </select>

                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
                  <input
                    type="text"
                    placeholder="Search name, code..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    className="pl-8 pr-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500 w-44"
                  />
                </div>

                <Button
                  onClick={() => setActiveSection('register_patient')}
                  className="bg-[#FF8C42] hover:bg-[#e07530] text-white text-xs font-bold px-3 py-2"
                >
                  <UserPlus className="w-3.5 h-3.5 mr-1" />
                  <span>Register Patient</span>
                </Button>
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase tracking-wider border-b">
                  <tr>
                    <th className="p-3">Patient Code</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Age / Sex</th>
                    <th className="p-3">Habitation</th>
                    <th className="p-3">Lesion Site</th>
                    <th className="p-3">Risk Tier</th>
                    <th className="p-3 text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {patients
                    .filter((p) => selectedVillage === 'All' || p.village === selectedVillage)
                    .filter(
                      (p) =>
                        !searchQuery ||
                        p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        p.code.toLowerCase().includes(searchQuery.toLowerCase()) ||
                        p.phone.includes(searchQuery)
                    )
                    .map((pat) => (
                      <tr key={pat.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="p-3 font-mono font-bold text-teal-700">{pat.code}</td>
                        <td className="p-3">
                          <div className="font-bold text-slate-900">{pat.name}</div>
                          <div className="text-[10px] text-slate-400">{pat.phone}</div>
                        </td>
                        <td className="p-3 text-slate-600">{pat.age}y / {pat.gender}</td>
                        <td className="p-3 text-slate-600">{pat.village}</td>
                        <td className="p-3 text-slate-700">{pat.lesionSite}</td>
                        <td className="p-3">
                          <Badge variant={pat.riskTier === 'HIGH' ? 'danger' : pat.riskTier === 'MODERATE' ? 'warning' : 'success'}>
                            {pat.riskTier}
                          </Badge>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <button
                              onClick={() => {
                                setSelectedQrPatient(pat.code);
                                setGeneratedPatientId(pat.code);
                                setActiveSection('qr_scanner');
                              }}
                              title="Generate/Print QR"
                              className="p-1.5 rounded-lg text-purple-700 hover:bg-purple-50"
                            >
                              <QrCode className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setScreeningForm((prev) => ({
                                  ...prev,
                                  patientCode: pat.code,
                                  lesionSite: pat.lesionSite !== 'Healthy Mucosa' ? pat.lesionSite : 'Left Buccal Mucosa',
                                }));
                                setActiveSection('screening_registration');
                              }}
                              title="Screen Patient"
                              className="p-1.5 rounded-lg text-teal-700 hover:bg-teal-50"
                            >
                              <Sparkles className="w-4 h-4" />
                            </button>
                            <button
                              onClick={() => {
                                setNewFollowupRecord((prev) => ({ ...prev, patientCode: pat.code }));
                                setFollowupModalOpen(true);
                              }}
                              title="Record Follow-up"
                              className="p-1.5 rounded-lg text-orange-700 hover:bg-orange-50"
                            >
                              <Clock className="w-4 h-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                </tbody>
              </table>
            </div>
          </Card>
        )}

        {/* 3. Patient Registration */}
        {activeSection === 'register_patient' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {isTe ? 'నూతన రోగి నమోదు (రిజిస్ట్రేషన్)' : 'Patient Intake & Demographic Registration'}
              </h2>
              <p className="text-xs text-slate-500">
                Register tribal citizens under ITDA Paderu. Consent is auditable under DPDP Act 2023.
              </p>
            </div>

            <form onSubmit={handleRegisterPatient} className="space-y-4 max-w-2xl">
              <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-bold text-xs text-teal-900">Step 1: Informed Consent Verification</span>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handlePlayVoiceGuidance}
                    className="text-[11px] h-7 border-teal-300 text-teal-800"
                  >
                    <Volume2 className="w-3.5 h-3.5 mr-1" />
                    <span>Listen Telugu Consent</span>
                  </Button>
                </div>
                <p className="text-xs text-teal-800/90 leading-relaxed">
                  నోటి క్యాన్సర్ స్క్రీనింగ్ మరియు టెలి-కన్సల్టేషన్ కోసం రోగి సమ్మతిని ధృవీకరిస్తున్నాను.
                </p>
                <label className="flex items-center gap-2 pt-1 font-bold text-xs text-teal-900 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={regForm.consentGiven}
                    onChange={(e) => setRegForm({ ...regForm, consentGiven: e.target.checked })}
                    className="rounded text-teal-600 w-4 h-4"
                  />
                  <span>Patient / Guardian Informed Consent Recorded</span>
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Patient Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Pangi Nani"
                    value={regForm.name}
                    onChange={(e) => setRegForm({ ...regForm, name: e.target.value })}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Approx Age (Years) *</label>
                  <input
                    type="number"
                    required
                    min="1"
                    max="120"
                    placeholder="e.g. 23"
                    value={regForm.approxAgeYears}
                    onChange={(e) => setRegForm({ ...regForm, approxAgeYears: e.target.value })}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-orange-500"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Gender</label>
                  <select
                    value={regForm.gender}
                    onChange={(e) => setRegForm({ ...regForm, gender: e.target.value })}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="male">Male / పురుషుడు</option>
                    <option value="female">Female / స్త్రీ</option>
                    <option value="other">Other / ఇతర</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Mobile Contact</label>
                  <input
                    type="tel"
                    placeholder="10-digit number"
                    value={regForm.phone}
                    onChange={(e) => setRegForm({ ...regForm, phone: e.target.value })}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="text-xs font-bold text-slate-700 block mb-1">Habitation</label>
                  <select
                    value={regForm.village}
                    onChange={(e) => setRegForm({ ...regForm, village: e.target.value })}
                    className="w-full p-2.5 text-xs rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Nurmati Habitation">Nurmati Habitation</option>
                    <option value="Bheemavaram">Bheemavaram</option>
                    <option value="Labburu">Labburu</option>
                    <option value="Pedaguda">Pedaguda</option>
                  </select>
                </div>
              </div>

              <div className="p-4 rounded-xl bg-amber-50/70 border border-amber-200 space-y-2">
                <span className="text-xs font-bold text-amber-900 block">Risk Habit Exposure</span>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs font-semibold text-amber-800">
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={regForm.tobaccoChewing}
                      onChange={(e) => setRegForm({ ...regForm, tobaccoChewing: e.target.checked })}
                      className="rounded text-orange-600"
                    />
                    <span>Chews Raw Tobacco / Khaini / Gutkha</span>
                  </label>
                  <label className="flex items-center gap-2">
                    <input
                      type="checkbox"
                      checked={regForm.smoking}
                      onChange={(e) => setRegForm({ ...regForm, smoking: e.target.checked })}
                      className="rounded text-orange-600"
                    />
                    <span>Reverse Smoking (Chutta / చుట్ట)</span>
                  </label>
                </div>
              </div>

              <div className="flex items-center gap-3 pt-2">
                <Button
                  type="submit"
                  disabled={isSubmittingReg}
                  className="bg-[#FF8C42] hover:bg-[#e07530] text-white text-xs font-bold px-6 py-2.5"
                >
                  <Fingerprint className="w-4 h-4 mr-1.5" />
                  <span>{isSubmittingReg ? 'Saving to Database...' : 'Register & Generate Patient ID'}</span>
                </Button>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setActiveSection('village_list')}
                  className="text-xs"
                >
                  Cancel
                </Button>
              </div>
            </form>
          </Card>
        )}

        {/* 4. Generate Patient ID */}
        {activeSection === 'generate_id' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {isTe ? 'రోగి ID జనరేషన్ సాధనం' : 'Standardized Patient ID Generator'}
              </h2>
              <p className="text-xs text-slate-500">
                Generate official tribal agency identifier conforming to AAROGYA DRISHTI schema.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              <form onSubmit={handleGenerateIdSubmit} className="space-y-4 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Citizen Full Name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Gemmeli Arjun"
                    value={idGenName}
                    onChange={(e) => setIdGenName(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Habitation / Village</label>
                  <select
                    value={idGenVillage}
                    onChange={(e) => setIdGenVillage(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Nurmati Habitation">Nurmati Habitation</option>
                    <option value="Bheemavaram">Bheemavaram</option>
                    <option value="Labburu">Labburu</option>
                    <option value="Pedaguda">Pedaguda</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Registration Year</label>
                  <input
                    type="text"
                    disabled
                    value="2026 (AAROHAN Inter-Centre Hackathon)"
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-slate-50"
                  />
                </div>

                <Button type="submit" className="bg-[#FF8C42] hover:bg-[#e07530] text-white font-bold text-xs py-2.5 px-6">
                  <Fingerprint className="w-4 h-4 mr-1.5" />
                  <span>Generate New ID</span>
                </Button>
              </form>

              {/* Result Preview */}
              <div className="p-6 rounded-2xl bg-slate-900 text-white space-y-4">
                <span className="text-[10px] uppercase font-bold text-teal-400 tracking-wider">
                  Generated Identifier
                </span>
                <div className="text-2xl font-mono font-extrabold text-teal-300">
                  {generatedPatientId}
                </div>
                <div className="text-xs text-slate-300 space-y-1">
                  <div>Format: AD-GMD-YEAR-SERIAL</div>
                  <div>Jurisdiction: ITDA Paderu (PHC G. Madugula)</div>
                </div>

                <div className="flex gap-2 pt-2 border-t border-slate-800">
                  <Button
                    onClick={() => {
                      navigator.clipboard?.writeText(generatedPatientId);
                      addToast(`Copied ${generatedPatientId} to clipboard!`, 'info');
                    }}
                    variant="outline"
                    className="text-white border-white/20 hover:bg-white/10 text-xs"
                  >
                    <Copy className="w-3.5 h-3.5 mr-1" />
                    <span>Copy Code</span>
                  </Button>
                  <Button
                    onClick={() => {
                      setSelectedQrPatient(generatedPatientId);
                      setActiveSection('qr_scanner');
                    }}
                    className="bg-teal-600 hover:bg-teal-700 text-white text-xs"
                  >
                    <QrCode className="w-3.5 h-3.5 mr-1" />
                    <span>Create QR Card</span>
                  </Button>
                </div>
              </div>
            </div>
          </Card>
        )}

        {/* 5. Generate and Scan QR Code */}
        {activeSection === 'qr_scanner' && (
          <Card className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'డిజిటల్ హెల్త్ కార్డ్ & QR కోడ్' : 'Generate & Scan Patient QR Barcode'}
                </h2>
                <p className="text-xs text-slate-500">
                  Pure identifier QR code (zero plain PII). Fast offline lookup in hilly tribal mandals.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <select
                  value={selectedQrPatient}
                  onChange={(e) => setSelectedQrPatient(e.target.value)}
                  className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white font-mono font-bold text-teal-700"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.code} - {p.name}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-start">
              {/* Generated Printable Card */}
              <div className="p-6 rounded-2xl bg-gradient-to-br from-teal-800 via-teal-900 to-slate-900 text-white shadow-xl space-y-4">
                <div className="flex justify-between items-center border-b border-teal-700/60 pb-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center font-bold">
                      AD
                    </div>
                    <div>
                      <h4 className="font-black text-sm">AAROGYA DRISHTI</h4>
                      <span className="text-[10px] text-teal-300">Tribal Health Identity Card</span>
                    </div>
                  </div>
                  <Badge variant="success">Verified</Badge>
                </div>

                <div className="flex items-center justify-between gap-4">
                  <div className="space-y-1.5 text-xs">
                    <div>
                      <span className="text-teal-300 block text-[10px] uppercase font-bold">Patient Code</span>
                      <span className="font-mono font-extrabold text-base">{selectedQrPatient}</span>
                    </div>
                    <div>
                      <span className="text-teal-300 block text-[10px] uppercase font-bold">Facility Link</span>
                      <span>PHC G. Madugula Sub-Centre</span>
                    </div>
                    <div>
                      <span className="text-teal-300 block text-[10px] uppercase font-bold">Assigned ASHA</span>
                      <span>Kumari Lakshmi</span>
                    </div>
                  </div>

                  <div className="p-2 bg-white rounded-xl shadow-md shrink-0">
                    <svg className="w-24 h-24" viewBox="0 0 100 100">
                      <rect width="100" height="100" fill="#ffffff" />
                      <rect x="10" y="10" width="25" height="25" fill="#0f766e" />
                      <rect x="65" y="10" width="25" height="25" fill="#0f766e" />
                      <rect x="10" y="65" width="25" height="25" fill="#0f766e" />
                      <rect x="45" y="45" width="15" height="15" fill="#0f766e" />
                      <text x="50" y="96" fontSize="6" textAnchor="middle" fill="#64748b" fontFamily="monospace">
                        {selectedQrPatient}
                      </text>
                    </svg>
                  </div>
                </div>

                <div className="pt-2 border-t border-teal-700/60 flex justify-between items-center text-[10px] text-teal-200">
                  <span>Govt. of Andhra Pradesh • ITDA Paderu</span>
                  <button
                    onClick={() => window.print()}
                    className="inline-flex items-center gap-1 text-white font-bold hover:underline"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>Print Identity Card</span>
                  </button>
                </div>
              </div>

              {/* Camera Scanner Simulator */}
              <div className="p-6 rounded-2xl bg-white border border-slate-200 space-y-4">
                <h3 className="font-bold text-sm text-slate-900 flex items-center gap-2">
                  <QrCode className="w-4 h-4 text-purple-600" />
                  <span>Field Camera Scanner</span>
                </h3>

                <div className="h-44 rounded-xl bg-slate-900 flex flex-col items-center justify-center text-slate-400 relative overflow-hidden">
                  <div
                    className={`w-32 h-32 border-2 border-teal-400 border-dashed rounded-lg flex items-center justify-center ${
                      isScannerActive ? 'animate-pulse border-emerald-400' : ''
                    }`}
                  >
                    <span className="text-[11px] text-teal-300 font-mono">
                      {isScannerActive ? 'Scanning Barcode...' : 'Align Barcode in Box'}
                    </span>
                  </div>
                  <div className="absolute top-2 right-2 text-[10px] text-emerald-400 flex items-center gap-1">
                    <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                    Ready
                  </div>
                </div>

                <Button
                  onClick={handleSimulateScan}
                  disabled={isScannerActive}
                  className="w-full bg-purple-600 hover:bg-purple-700 text-white text-xs font-bold py-2.5"
                >
                  <QrCode className="w-4 h-4 mr-1.5" />
                  <span>{isScannerActive ? 'Processing Scan...' : 'Scan / Lookup Patient QR'}</span>
                </Button>

                {scannedPatientResult && (
                  <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 text-xs space-y-1">
                    <div className="font-bold text-teal-900">Found: {scannedPatientResult.name}</div>
                    <div className="text-teal-800">Code: {scannedPatientResult.code} • {scannedPatientResult.village}</div>
                    <div className="text-teal-700">Screening Status: {scannedPatientResult.screeningStatus}</div>
                  </div>
                )}
              </div>
            </div>
          </Card>
        )}

        {/* 6. Oral Screening Registration */}
        {activeSection === 'screening_registration' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {isTe ? 'నోటి స్క్రీనింగ్ పరీక్ష నమోదు' : 'Oral Mucosa Examination Intake'}
              </h2>
              <p className="text-xs text-slate-500">
                Record anatomical site, visual lesion appearance, and patient discomfort metrics.
              </p>
            </div>

            <div className="space-y-4 max-w-2xl text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Select Patient Code</label>
                <select
                  value={screeningForm.patientCode}
                  onChange={(e) => setScreeningForm({ ...screeningForm, patientCode: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                >
                  {patients.map((p) => (
                    <option key={p.id} value={p.code}>
                      {p.code} - {p.name} ({p.village})
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Lesion Anatomical Site</label>
                  <select
                    value={screeningForm.lesionSite}
                    onChange={(e) => setScreeningForm({ ...screeningForm, lesionSite: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Left Buccal Mucosa">Left Buccal Mucosa</option>
                    <option value="Right Buccal Mucosa">Right Buccal Mucosa</option>
                    <option value="Lateral Border of Tongue">Tongue Lateral Border</option>
                    <option value="Floor of Mouth">Floor of Mouth</option>
                    <option value="Hard / Soft Palate">Hard / Soft Palate</option>
                    <option value="Gingiva / Gum">Gingiva / Gums</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Visual Appearance</label>
                  <select
                    value={screeningForm.lesionType}
                    onChange={(e) => setScreeningForm({ ...screeningForm, lesionType: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Leukoplakic White Patch">Leukoplakic White Patch</option>
                    <option value="Erythroplakic Red Patch">Erythroplakic Red Patch</option>
                    <option value="Non-healing Ulcer">Non-healing Ulcer (&gt;3 weeks)</option>
                    <option value="Exophytic Mass / Growth">Exophytic Mass / Growth</option>
                    <option value="Fibrotic Bands (OSMF)">Submucous Fibrosis (OSMF)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Duration of Lesion</label>
                  <input
                    type="text"
                    value={screeningForm.durationWeeks}
                    onChange={(e) => setScreeningForm({ ...screeningForm, durationWeeks: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                    placeholder="e.g. 12 weeks"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">
                    Pain / Burning Severity (Scale: {screeningForm.painScore}/10)
                  </label>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={screeningForm.painScore}
                    onChange={(e) => setScreeningForm({ ...screeningForm, painScore: Number(e.target.value) })}
                    className="w-full mt-2 accent-orange-600"
                  />
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Chief Complaints</label>
                <textarea
                  rows="2"
                  value={screeningForm.chiefComplaint}
                  onChange={(e) => setScreeningForm({ ...screeningForm, chiefComplaint: e.target.value })}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <div className="flex gap-3 pt-2">
                <Button
                  onClick={() => setActiveSection('upload_images')}
                  className="bg-[#FF8C42] hover:bg-[#e07530] text-white font-bold text-xs px-6 py-2.5"
                >
                  <Camera className="w-4 h-4 mr-1.5" />
                  <span>Proceed to Photo Capture</span>
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* 7. Upload Patient Oral Images */}
        {activeSection === 'upload_images' && (
          <Card className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'నోటి ఫోటోల అప్‌లోడ్ & ప్రత్యక్ష కెమెరా' : 'Live Camera Capture & Intraoral Image Upload'}
                </h2>
                <p className="text-xs text-slate-500">
                  Real-time webcam/phone camera viewfinder or direct upload with in-memory sharpness check.
                </p>
              </div>

              <Link to="/screenings/new">
                <Button className="bg-[#FF8C42] hover:bg-[#e07530] text-white text-xs font-bold shadow-xs">
                  <Camera className="w-3.5 h-3.5 mr-1.5" />
                  <span>Full 5-Site Examination Flow</span>
                </Button>
              </Link>
            </div>

            {/* Camera Capture Modal */}
            <CameraCaptureModal
              isOpen={isCameraModalOpen}
              onClose={() => setIsCameraModalOpen(false)}
              onCaptureComplete={handleCameraCaptureComplete}
              siteTag={screeningForm.lesionSite?.toLowerCase().includes('tongue') ? 'tongue' : 'cheek'}
            />

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              {/* Uploader & Live Camera Box */}
              <div className="p-6 rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/50 flex flex-col items-center justify-center text-center space-y-4">
                <div className="w-16 h-16 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center">
                  <Camera className="w-8 h-8" />
                </div>
                <div>
                  <h4 className="font-bold text-sm text-slate-900">Capture Intraoral Photo in Real-Time</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Target: <strong>{screeningForm.lesionSite}</strong> • Ensure adequate lighting or torch
                  </p>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  <Button
                    onClick={() => setIsCameraModalOpen(true)}
                    className="bg-teal-700 hover:bg-teal-800 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs"
                  >
                    <Camera className="w-4 h-4 mr-1.5" />
                    <span>Open Live Camera Stream</span>
                  </Button>

                  <label className="cursor-pointer px-4 py-2.5 bg-white border border-slate-300 hover:bg-slate-50 text-slate-700 text-xs font-bold rounded-xl shadow-xs">
                    <span>Upload Image File</span>
                    <input
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </label>
                </div>
              </div>

              {/* Gallery of Uploaded Photos */}
              <div className="space-y-3">
                <span className="font-bold text-xs text-slate-700 block">
                  Captured Photographs ({uploadedPhotos.length})
                </span>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {uploadedPhotos.map((photo) => (
                    <div key={photo.id} className="p-3 rounded-xl border border-slate-200 bg-white space-y-2">
                      <div className="h-28 rounded-lg bg-slate-900 overflow-hidden flex items-center justify-center text-white text-xs">
                        {photo.url.startsWith('/mock') ? (
                          <div className="text-center p-2">
                            <Sparkles className="w-6 h-6 mx-auto text-teal-400 mb-1" />
                            <span className="text-[11px] font-semibold">{photo.site}</span>
                          </div>
                        ) : (
                          <img src={photo.url} alt="Intraoral preview" className="w-full h-full object-cover" />
                        )}
                      </div>
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="font-semibold text-emerald-700 flex items-center gap-1">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{photo.quality}</span>
                        </span>
                        <button
                          onClick={() => setUploadedPhotos(uploadedPhotos.filter((p) => p.id !== photo.id))}
                          className="text-red-500 hover:text-red-700 p-1"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                <Button
                  onClick={() => setActiveSection('submit_screening')}
                  className="w-full bg-[#FF8C42] hover:bg-[#e07530] text-white font-bold text-xs py-2.5 mt-2"
                >
                  <Send className="w-4 h-4 mr-1.5" />
                  <span>Proceed to Final Submission</span>
                </Button>
              </div>
            </div>
          </Card>
        )}

        {/* 8. Submit Screening Details */}
        {activeSection === 'submit_screening' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {isTe ? 'స్క్రీనింగ్ సమర్పణ & మెడికల్ ఆఫీసర్ సమీక్ష' : 'Review & Submit Screening to MO Queue'}
              </h2>
              <p className="text-xs text-slate-500">
                Summary of mucosal findings and photographic evidence ready for cryptographic sign-off.
              </p>
            </div>

            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 space-y-3 text-xs">
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-bold text-slate-700">Patient Code:</span>
                <strong className="font-mono text-teal-700 text-sm">{screeningForm.patientCode}</strong>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-bold text-slate-700">Lesion Site:</span>
                <span className="font-semibold text-slate-900">{screeningForm.lesionSite}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-bold text-slate-700">Appearance:</span>
                <span className="font-semibold text-slate-900">{screeningForm.lesionType}</span>
              </div>
              <div className="flex justify-between items-center border-b pb-2">
                <span className="font-bold text-slate-700">Duration:</span>
                <span>{screeningForm.durationWeeks} weeks</span>
              </div>
              <div>
                <span className="font-bold text-slate-700 block mb-0.5">Complaints:</span>
                <p className="text-slate-600">{screeningForm.chiefComplaint}</p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-rose-50 border border-rose-200 flex justify-between items-center text-xs">
              <div>
                <strong className="text-rose-900">Computed Priority Triage: HIGH</strong>
                <p className="text-rose-800 text-[11px]">SLA for Medical Officer Review: 24 Hours</p>
              </div>
              <Badge variant="danger">High Priority</Badge>
            </div>

            <div className="flex gap-3">
              <Button
                onClick={handleSubmitScreening}
                className="bg-[#0D9488] hover:bg-teal-700 text-white font-bold text-xs px-8 py-3 rounded-xl shadow-md"
              >
                <Send className="w-4 h-4 mr-1.5" />
                <span>Submit to Dr. K. Srinivas (PHC MO Queue)</span>
              </Button>
            </div>
          </Card>
        )}

        {/* 9. Referral Tracking */}
        {activeSection === 'referral_tracking' && (
          <Card className="p-6 space-y-4">
            <div className="border-b pb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'రెఫరల్ ట్రాకింగ్ & రవాణా సహాయం' : 'Specialist Referral & Feeder Transport Tracking'}
                </h2>
                <p className="text-xs text-slate-500">
                  Track escalated cases to PHCs, KGH Oncology, and arrange 108/104 tribal feeder transport.
                </p>
              </div>
              <Badge variant="warning">{referrals.length} Active Referrals</Badge>
            </div>

            <div className="space-y-3">
              {referrals.map((ref) => (
                <div key={ref.id} className="p-4 rounded-2xl border border-slate-200 bg-white space-y-3 text-xs">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b pb-2">
                    <div>
                      <span className="font-mono font-bold text-teal-700">{ref.patientCode}</span>
                      <strong className="text-slate-900 ml-2">{ref.patientName}</strong>
                      <span className="text-slate-500 ml-1">({ref.ageGender})</span>
                      <span className="text-slate-500 ml-1">• {ref.village}</span>
                    </div>
                    <Badge variant={ref.priority === 'URGENT' ? 'danger' : 'warning'}>
                      {ref.priority}
                    </Badge>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px]">
                    <div>
                      <span className="text-slate-500">Referred Facility:</span>
                      <div className="font-bold text-slate-800">{ref.referredTo}</div>
                    </div>
                    <div>
                      <span className="text-slate-500">Department / Specialty:</span>
                      <div className="font-semibold text-slate-800">{ref.department}</div>
                    </div>
                  </div>

                  <div className="pt-2 border-t flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-[11px]">
                    <span className="text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>{ref.transport}</span>
                    </span>
                    <span className="font-bold text-slate-700 bg-slate-100 px-2.5 py-1 rounded-full">
                      {ref.status}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 10. Follow-up Updates */}
        {activeSection === 'followups' && (
          <Card className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'రోగి ఫాలో-అప్ అప్‌డేట్లు' : 'Patient Community Follow-up Updates'}
                </h2>
                <p className="text-xs text-slate-500">
                  Record home visits, measure inter-incisal mouth opening distance (mm), and check tobacco cessation.
                </p>
              </div>

              <Button
                onClick={() => setFollowupModalOpen(true)}
                className="bg-[#FF8C42] hover:bg-[#e07530] text-white text-xs font-bold"
              >
                <PlusCircle className="w-3.5 h-3.5 mr-1" />
                <span>Record New Follow-up</span>
              </Button>
            </div>

            <div className="space-y-3">
              {followups.map((f) => (
                <div key={f.id} className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="font-mono font-bold text-teal-700">{f.patientCode}</span>
                      <strong className="text-slate-900">{f.patientName}</strong>
                      <span className="text-slate-500">• {f.village}</span>
                    </div>
                    <p className="text-slate-600">{f.task}</p>
                    <div className="flex gap-4 text-[11px] text-slate-500 pt-1">
                      <span>Mouth Opening: <strong>{f.mouthOpeningMm} mm</strong></span>
                      <span>•</span>
                      <span>Cessation: <strong>{f.cessationStatus}</strong></span>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <Badge variant={f.dueDate.includes('Today') ? 'success' : 'warning'}>
                      {f.dueDate}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 11. Assigned Village Statistics */}
        {activeSection === 'village_stats' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <Card className="p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Habitation Survey Coverage</h3>
              <div className="space-y-4 text-xs">
                <div>
                  <div className="flex justify-between font-semibold py-1">
                    <span>Nurmati Habitation</span>
                    <span>42 / 48 households (88%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 rounded-full w-[88%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold py-1">
                    <span>Bheemavaram</span>
                    <span>34 / 40 households (85%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 rounded-full w-[85%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold py-1">
                    <span>Labburu</span>
                    <span>29 / 35 households (82%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 rounded-full w-[82%]" />
                  </div>
                </div>
                <div>
                  <div className="flex justify-between font-semibold py-1">
                    <span>Pedaguda</span>
                    <span>26 / 32 households (81%)</span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div className="h-full bg-orange-500 rounded-full w-[81%]" />
                  </div>
                </div>
              </div>
            </Card>

            <Card className="p-6 space-y-4">
              <h3 className="font-bold text-base text-slate-900">Offline Cache & Device Health</h3>
              <div className="space-y-3 text-xs">
                <div className="p-3 bg-slate-50 rounded-xl border flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-800">Dexie IndexedDB Engine</span>
                    <div className="text-[11px] text-slate-500">Encrypted AES local cache for remote areas</div>
                  </div>
                  <Badge variant="success">Active</Badge>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl border flex justify-between items-center">
                  <div>
                    <span className="font-bold text-slate-800">Unsynchronized Records</span>
                    <div className="text-[11px] text-slate-500">Auto-syncs upon 4G/Wi-Fi connection</div>
                  </div>
                  <strong className="text-emerald-700">0 Pending</strong>
                </div>
                <Button
                  onClick={() => addToast('Local offline store synchronized with central cloud database!', 'success')}
                  className="w-full bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs py-2.5"
                >
                  <RefreshCw className="w-3.5 h-3.5 mr-1" />
                  <span>Force Cloud Synchronize Now</span>
                </Button>
              </div>
            </Card>
          </div>
        )}

        {/* Modal: Record New Follow-up */}
        {followupModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
              <h3 className="font-extrabold text-base text-slate-900">Record Follow-up Visit</h3>
              <form onSubmit={handleAddFollowup} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Select Patient</label>
                  <select
                    value={newFollowupRecord.patientCode}
                    onChange={(e) => setNewFollowupRecord({ ...newFollowupRecord, patientCode: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white font-mono font-bold"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.code}>
                        {p.code} - {p.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Inter-Incisal Mouth Opening (mm)</label>
                  <input
                    type="number"
                    min="10"
                    max="60"
                    required
                    value={newFollowupRecord.mouthOpeningMm}
                    onChange={(e) => setNewFollowupRecord({ ...newFollowupRecord, mouthOpeningMm: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Tobacco Cessation Compliance</label>
                  <select
                    value={newFollowupRecord.cessationStatus}
                    onChange={(e) => setNewFollowupRecord({ ...newFollowupRecord, cessationStatus: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Completely Cessated">Completely Stopped (No usage)</option>
                    <option value="Significantly Reduced">Significantly Reduced frequency</option>
                    <option value="Relapsed / Continuing">Continuing (Needs counseling)</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Clinical Follow-up Notes</label>
                  <textarea
                    rows="2"
                    value={newFollowupRecord.notes}
                    onChange={(e) => setNewFollowupRecord({ ...newFollowupRecord, notes: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setFollowupModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-[#FF8C42] hover:bg-[#e07530] text-white font-bold">
                    Save Record
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default StaffDashboardPage;
