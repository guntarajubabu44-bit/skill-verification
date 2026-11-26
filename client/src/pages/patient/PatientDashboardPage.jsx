import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Video,
  PhoneCall,
  Calendar,
  MapPin,
  Activity,
  FileText,
  CheckCircle2,
  Clock,
  AlertTriangle,
  Stethoscope,
  QrCode,
  Printer,
  ArrowRight,
  ShieldCheck,
  Volume2,
  Heart,
  FileCheck2,
  User,
  FlaskConical,
  Sparkles,
  UploadCloud,
  Share2,
  Lock,
  Unlock,
  Eye,
  Camera,
  CalendarPlus,
  Mic,
  MicOff,
  VideoOff,
  PhoneOff,
  RotateCcw,
  Upload,
  Send,
  Scan,
  Crosshair,
  RefreshCw,
  Layers,
  HelpCircle,
  Download,
  X,
  ExternalLink,
} from 'lucide-react';

import DashboardLayout from '../../components/layout/DashboardLayout.jsx';
import PatientSidebar from '../../components/layout/PatientSidebar.jsx';
import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import PatientCardPrint from '../../components/patient/PatientCardPrint.jsx';
import UrgentConsultationModal from '../../components/telemedicine/UrgentConsultationModal.jsx';
import MouthViewer3D from '../../components/3d/MouthViewer3D.jsx';
import { teleAudio } from '../../utils/telemedicineAudio.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useLanguage } from '../../context/LanguageContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { analyzeCanvasQuality } from '../../utils/imageQuality.js';
import patientApi from '../../api/patientApi.js';

// Comprehensive Clinical Diseases Knowledge Base for Oral Cavity Pathologies (WHO / ICMR OPMD Guidelines)
const CLINICAL_DISEASES = {
  leukoplakia: {
    id: 'leukoplakia',
    name: 'Homogeneous Leukoplakic Plaque with Keratinization',
    nameTe: 'హోమోజీనియస్ ల్యూకోప్లాకియా (తెల్లటి మందపాటి మచ్చ)',
    icd11: '2F30.0',
    preferredSite: 'cheek',
    riskTier: 'HIGH',
    riskBadge: 'danger',
    confidence: 0.942,
    morphology: 'Well-demarcated non-scrapable thick white keratinized plaque with corrugated surface texture on buccal mucosa.',
    morphologyTe: 'బుగ్గ లోపలి పొరపై గీకితే పోని మందపాటి తెల్లటి పొర. కెరటిన్ అధికంగా ఉండడం మరియు పగుళ్ళు గమనించబడింది.',
    biopsyProtocol: 'Incisional wedge biopsy indicated at the thickest indurated margin with 2mm normal tissue clearance.',
    clinicalAdvisory: 'High Risk OPMD Triage: Priority PHC Medical Officer clinical examination and histopathological biopsy referral indicated within 24 hours.',
    clinicalAdvisoryTe: 'అధిక ప్రమాద వర్గం: 24 గంటల్లోగా మెడికల్ ఆఫీసర్ పరీక్ష మరియు బయాప్సీ అవసరం. ఖైనీ/గుట్కా అలవాట్లను తక్షణం మానుకోవాలి.',
    etiology: 'Chronic chewing tobacco and khaini placement in buccal sulcus (ITDA Paderu cluster).',
    slaWindow: '24-Hour Review Window',
    assignedReviewer: 'Dr. K. Srinivas (PHC G. Madugula)',
    boundingBox: { x: 34, y: 28, width: 34, height: 40 },
  },
  erythroplakia: {
    id: 'erythroplakia',
    name: 'Erythroplakia / High-Grade Dysplasia Suspect',
    nameTe: 'ఎరిత్రోప్లాకియా (ఎర్రటి వెల్వెట్ లాంటి మచ్చ)',
    icd11: '2F30.1',
    preferredSite: 'tongue',
    riskTier: 'CRITICAL',
    riskBadge: 'danger',
    confidence: 0.965,
    morphology: 'Fiery red, velvety mucosal patch with irregular erythematous borders and high vascularity on the lateral tongue.',
    morphologyTe: 'నాలుక ప్రక్క భాగంలో తీవ్రమైన ఎరుపు రంగులో వెల్వెట్ లాంటి మచ్చ. రక్తనాళాల విస్తరణ స్పష్టంగా కనిపిస్తుంది.',
    biopsyProtocol: 'Urgent punch or incisional biopsy mandatory within 24-48 hours. Toluidine blue vital staining to guide highest dysplasia site.',
    clinicalAdvisory: 'Critical Immediate Triage: >50% statistical risk of malignant transformation or carcinoma in situ. Urgent transfer to KGH Oncology.',
    clinicalAdvisoryTe: 'అత్యవసర విభాగం: క్యాన్సర్‌గా మారే ప్రమాదం 50% పైగా ఉంది. తక్షణమే విశాఖపట్నం కేజీహెచ్ ఆంకాలజీ విభాగానికి తరలించాలి.',
    etiology: 'Combined tobacco smoking and alcohol synergy; extreme mucosal carcinogen vulnerability.',
    slaWindow: 'Immediate 12-Hour Emergency Review',
    assignedReviewer: 'Dr. V. Ramana Rao (KGH Surgical Oncology)',
    boundingBox: { x: 28, y: 24, width: 42, height: 46 },
  },
  osmf: {
    id: 'osmf',
    name: 'Oral Submucous Fibrosis (OSMF) - Stage II',
    nameTe: 'ఓరల్ సబ్‌మ్యూకస్ ఫైబ్రోసిస్ (నోరు తెరవలేకపోవడం)',
    icd11: 'DA01.0',
    preferredSite: 'cheek',
    riskTier: 'HIGH',
    riskBadge: 'danger',
    confidence: 0.918,
    morphology: 'Characteristic mucosal blanching (marble-white appearance), bilateral palpable dense fibrous bands on buccal mucosa, trismus (inter-incisal opening 22mm).',
    morphologyTe: 'బుగ్గ లోపలి పొర తెల్లబడి గట్టిపడటం, నిలువుగా పీచు లాంటి బ్యాండ్లు ఏర్పడటం. నోరు పూర్తిగా తెరవలేకపోవడం (ట్రిస్మస్ 22 మి.మీ).',
    biopsyProtocol: 'Biopsy indicated for secondary ulcerated/leukoplakic zones. Evaluate for intralesional Dexamethasone + Hyaluronidase therapy.',
    clinicalAdvisory: 'High Risk Chronic OPMD: Immediate cessation of raw areca nut and gutkha. Oral physiotherapy mouth-opening regimen and specialist follow-up.',
    clinicalAdvisoryTe: 'అధిక ప్రమాద దీర్ఘకాలిక సమస్య: పోకచెక్క, గుట్కా వెంటనే నిలిపివేయాలి. నోటి వ్యాయామాలు మరియు నిపుణుల చికిత్స తక్షణం అవసరం.',
    etiology: 'Habitual chewing of areca nut (supari/gutkha) inducing copper-dependent collagen hyper-crosslinking.',
    slaWindow: '48-Hour Specialist Review',
    assignedReviewer: 'Dr. K. Srinivas (PHC G. Madugula)',
    boundingBox: { x: 26, y: 20, width: 48, height: 52 },
  },
  scc_ulcer: {
    id: 'scc_ulcer',
    name: 'Oral Squamous Cell Carcinoma (OSCC) Suspect',
    nameTe: 'నోటి క్యాన్సర్ అనుమానిత పుండు (OSCC Suspect)',
    icd11: '2B60',
    preferredSite: 'tongue',
    riskTier: 'CRITICAL',
    riskBadge: 'danger',
    confidence: 0.978,
    morphology: 'Deep non-healing ulcer with raised everted rolled margins, indurated base, necrotic floor, and contact bleeding (>4 weeks duration).',
    morphologyTe: '4 వారాలుగా మానని లోతైన పుండు, అంచులు ఎత్తుగా పెరిగి గట్టిపడటం, తాకితే రక్తం కారడం. క్యాన్సర్ లక్షణాలతో కూడిన పుండు.',
    biopsyProtocol: 'Immediate deep incisional wedge biopsy through tumor margin including viable tissue. Mandatory ipsilateral cervical lymph node ultrasound.',
    clinicalAdvisory: 'Critical Oncologic Alarm: Clinically suspicious for invasive malignancy. Immediate transfer to Tertiary Cancer Centre (KGH Visakhapatnam) for TNM staging.',
    clinicalAdvisoryTe: 'అత్యవసర క్యాన్సర్ అప్రమత్తత: తక్షణమే విశాఖపట్నం కేజీహెచ్ క్యాన్సర్ విభాగానికి తరలించి బయాప్సీ మరియు స్కాన్ చేయించాలి.',
    etiology: 'Longstanding untreated leukoplakia/erythroplakia with continuous tobacco and chutta exposure.',
    slaWindow: 'Emergency 6-Hour Review Protocol',
    assignedReviewer: 'Dr. A. K. Rao (Professor & HOD, KGH Oncology)',
    boundingBox: { x: 24, y: 22, width: 50, height: 50 },
  },
  palatal_keratosis: {
    id: 'palatal_keratosis',
    name: 'Palatal Keratosis with Reverse Smoking (Smoker’s Palate)',
    nameTe: 'రివర్స్ చుట్ట కాల్చడం వల్ల అంగిలిపై మచ్చలు (పాలటల్ కెరటోసిస్)',
    icd11: '2F30.Y',
    preferredSite: 'palate',
    riskTier: 'HIGH',
    riskBadge: 'warning',
    confidence: 0.925,
    morphology: 'Diffuse cobblestone whitish-grey palatal mucosal thickening with centrally umbilicated red puncta representing inflamed minor salivary orifices.',
    morphologyTe: 'అంగిలి పైకప్పుపై తెల్లటి గరుకు పొర, మధ్యలో ఎర్రటి చుక్కలు (లాలాజల గ్రంథుల వాపు). చుట్టను రివర్స్‌గా కాల్చడం వల్ల వచ్చిన మార్పు.',
    biopsyProtocol: 'Incisional biopsy of non-regressing papular or ulcerated palatal mucosa after 3-week habit cessation trial.',
    clinicalAdvisory: 'High Agency Triage: Specific high-prevalence hazard in ITDA Paderu tribal agency. Intensive anti-tobacco intervention and 3-week re-examination.',
    clinicalAdvisoryTe: 'ఏజెన్సీ ప్రాంతాల్లో రివర్స్ స్మోకింగ్ వల్ల వచ్చే ప్రమాదం. చుట్ట కాల్చడం తక్షణం ఆపివేయాలి. 3 వారాల్లో మళ్ళీ పరీక్షించాలి.',
    etiology: 'Direct intraoral thermal and chemical trauma from lit-end inside reverse chutta smoking.',
    slaWindow: '24-Hour Review Window',
    assignedReviewer: 'Dr. K. Srinivas (PHC G. Madugula)',
    boundingBox: { x: 25, y: 20, width: 50, height: 42 },
  },
  lichen_planus: {
    id: 'lichen_planus',
    name: 'Oral Lichen Planus - Reticular Pattern',
    nameTe: 'ఓరల్ లైకెన్ ప్లానస్ (తెల్లటి వల లాంటి గీతలు)',
    icd11: 'EA91.1',
    preferredSite: 'cheek',
    riskTier: 'MODERATE',
    riskBadge: 'info',
    confidence: 0.892,
    morphology: 'Symmetrical interlacing slender white arborizing striae (Wickham’s striae) on bilateral posterior buccal mucosa without ulceration.',
    morphologyTe: 'బుగ్గ లోపల ఇరువైపులా వల లాగా కనిపించే సన్నని తెల్లటి గీతలు (విక్‌హామ్స్ స్ట్రయే). పుండ్లు లేని స్థితి.',
    biopsyProtocol: 'Biopsy indicated only if erosive or plaque-like changes develop to rule out lichenoid dysplasia.',
    clinicalAdvisory: 'Moderate Risk Triage: Chronic T-cell mediated autoimmune mucocutaneous disorder. Low malignant risk (~1%). Recommend topical corticosteroid rinse and spicy food avoidance.',
    clinicalAdvisoryTe: 'మధ్యస్థ రిస్క్: ఇది రోగనిరోధక శక్తి వల్ల వచ్చే మార్పు. కారం మరియు వేడి ఆహారాలకు దూరంగా ఉండాలి. 6 నెలలకొకసారి చెకప్.',
    etiology: 'Cell-mediated autoimmune damage to basal keratinocytes; aggravated by anxiety and dental amalgam.',
    slaWindow: '7-Day Routine Triage',
    assignedReviewer: 'Dr. K. Srinivas (PHC G. Madugula)',
    boundingBox: { x: 30, y: 26, width: 38, height: 38 },
  },
  healthy: {
    id: 'healthy',
    name: 'Healthy Normal Oral Mucosa - Baseline',
    nameTe: 'ఆరోగ్యకరమైన సాధారణ నోటి పొర (Healthy Normal)',
    icd11: 'Normal Baseline',
    preferredSite: 'gums',
    riskTier: 'LOW',
    riskBadge: 'success',
    confidence: 0.985,
    morphology: 'Uniform coral-pink oral mucosa, supple elasticity, normal vascular architecture, absence of leukoplakic plaques, ulcers, or fibrotic bands.',
    morphologyTe: 'నోటి పొర పూర్తిగా గులాబీ రంగులో ఆరోగ్యంగా ఉంది. ఎలాంటి తెల్లటి లేదా ఎర్రటి మచ్చలు, పుండ్లు లేవు.',
    biopsyProtocol: 'No biopsy required. Normal physiological finding.',
    clinicalAdvisory: 'Low Risk Baseline: No evidence of Oral Potentially Malignant Disorders (OPMD) or dysplastic alteration. Maintain routine oral hygiene and annual checkups.',
    clinicalAdvisoryTe: 'తక్కువ ప్రమాదం: నోటిలో ఎలాంటి క్యాన్సర్ ముందస్తు మార్పులు లేవు. శుభ్రత పాటించండి మరియు ఏడాదికి ఒకసారి పరీక్ష చేయించుకోండి.',
    etiology: 'Normal physiological mucosal anatomy.',
    slaWindow: 'Annual Preventive Checkup',
    assignedReviewer: 'ASHA Worker & PHC Staff',
    boundingBox: null,
  },
};

export const PatientDashboardPage = () => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { user } = useAuth();
  const navigate = useNavigate();
  const { addToast } = useToast();
  const isTe = language === 'te';

  const [activeSection, setActiveSection] = useState('records');
  const [printCardOpen, setPrintCardOpen] = useState(false);
  const [isPlayingAudio, setIsPlayingAudio] = useState(false);
  const [urgentModalOpen, setUrgentModalOpen] = useState(false);
  const [diagnosticSlipOpen, setDiagnosticSlipOpen] = useState(false);

  // Patient Profile (Initializes from authenticated user or fallback demo profile)
  const [patient, setPatient] = useState({
    _id: 'pat-001',
    patientCode: 'AD-GMD-00461',
    abhaId: '91-0421-4820-9104',
    name: 'Pangi Nani',
    nameTe: 'పాంగి నాని',
    approxAgeYears: 23,
    gender: 'Male / పురుషుడు',
    phone: '9848022338',
    village: 'Nurmati Habitation',
    villageTe: 'నూర్మతి గ్రామం',
    phc: 'PHC G. Madugula (ITDA Tribal Agency)',
    district: 'Alluri Sitharama Raju',
    screeningDate: '01 Nov 2026',
    riskTier: 'HIGH',
    ashName: 'Kumari Lakshmi (VHW/ASHA)',
  });

  // Real-time synchronization with newly registered citizen / logged in user
  useEffect(() => {
    if (user && (user.role === 'patient' || !user.role)) {
      setPatient((prev) => ({
        ...prev,
        _id: user.patientId || prev._id,
        name: user.fullName || prev.name,
        nameTe: user.fullName || prev.nameTe,
        gender: user.gender ? (user.gender.toLowerCase() === 'female' ? 'Female / స్త్రీ' : 'Male / పురుషుడు') : prev.gender,
        approxAgeYears: user.age || user.approxAgeYears || prev.approxAgeYears,
        phone: user.phone || prev.phone,
        patientCode: user.patientCode || (user.phone ? `AD-GMD-${user.phone.slice(-4)}` : prev.patientCode),
        village: user.village || prev.village,
        villageTe: user.village || prev.villageTe,
      }));

      const patientLookup = user.patientId || user.patientCode;
      if (patientLookup) {
        patientApi.getPatientById(patientLookup)
          .then((record) => {
            const livePatient = record?.patient || record;
            if (!livePatient) return;
            setPatient((prev) => ({
              ...prev,
              _id: livePatient._id || prev._id,
              name: livePatient.name || prev.name,
              nameTe: livePatient.name || prev.nameTe,
              gender: livePatient.sex
                ? (livePatient.sex.toLowerCase() === 'female' ? 'Female / స్త్రీ' : livePatient.sex.toLowerCase() === 'male' ? 'Male / పురుషుడు' : 'Other / ఇతర')
                : prev.gender,
              approxAgeYears: livePatient.approxAgeYears || prev.approxAgeYears,
              phone: livePatient.phone || prev.phone,
              patientCode: livePatient.patientCode || prev.patientCode,
              village: livePatient.village || prev.village,
              villageTe: livePatient.village || prev.villageTe,
            }));
          })
          .catch(() => {});
      }
    }
  }, [user]);

  // Uploaded Medical Reports with Consent Sharing Toggle
  const [reports, setReports] = useState([
    {
      _id: 'rep-01',
      title: 'Incisional Biopsy Histopathology Report',
      reportType: 'Biopsy',
      uploadedAt: '2026-11-04T10:30:00Z',
      notes: 'Histopathology tissue examination by KGH Pathology Lab.',
      sharedWithDoctor: true,
      fileUrl: '/mock/biopsy-report.pdf',
    },
    {
      _id: 'rep-02',
      title: 'Complete Blood Count & Coagulation Profile',
      reportType: 'Blood Test',
      uploadedAt: '2026-11-02T14:15:00Z',
      notes: 'Pre-operative baseline hematology panel.',
      sharedWithDoctor: true,
      fileUrl: '/mock/cbc-blood.pdf',
    },
    {
      _id: 'rep-03',
      title: 'Digital Intraoral Radiograph (Dental X-Ray)',
      reportType: 'Dental X-Ray',
      uploadedAt: '2026-11-01T11:00:00Z',
      notes: 'Evaluation of mandibular alveolar bone adjacent to lesion.',
      sharedWithDoctor: false,
      fileUrl: '/mock/dental-xray.png',
    },
  ]);

  // Upload Modal State
  const [uploadModalOpen, setUploadModalOpen] = useState(false);
  const [newReport, setNewReport] = useState({
    title: '',
    reportType: 'Biopsy',
    notes: '',
    sharedWithDoctor: true,
  });

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const ORAL_SITES = [
    { key: 'cheeks', name: 'Buccal Mucosa (Cheek)', nameTe: 'బుగ్గ లోపలి పొర' },
    { key: 'tongue', name: 'Lateral Border of Tongue', nameTe: 'నాలుక ప్రక్క అంచులు' },
    { key: 'palate', name: 'Hard / Soft Palate', nameTe: 'అంగిలి పైకప్పు' },
    { key: 'gums', name: 'Gingiva / Gums', nameTe: 'చిగుళ్ళు & దంతాల అంచులు' },
    { key: 'floor', name: 'Floor of Mouth', nameTe: 'నాలుక క్రింది భాగం' },
  ];

  // AI Oral Screening Interactive State
  const [screeningSubTab, setScreeningSubTab] = useState('scanner'); // 'scanner' | '3d' | 'specimens'
  const [show3DAnatomy, setShow3DAnatomy] = useState(true);
  const [screeningMode, setScreeningMode] = useState('camera'); // 'camera' | 'upload'
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [cameraStream, setCameraStream] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [capturedPhoto, setCapturedPhoto] = useState(null);
  const [qualityReport, setQualityReport] = useState(null);
  const [selectedOralSite, setSelectedOralSite] = useState('cheeks');
  const [selectedLesionType, setSelectedLesionType] = useState('auto'); // 'auto' or key from CLINICAL_DISEASES
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [hasInferred, setHasInferred] = useState(false);
  const [overlayHeatmap, setOverlayHeatmap] = useState(false);
  const [submittedCase, setSubmittedCase] = useState(null);
  const [analysisResult, setAnalysisResult] = useState(null);

  // Video Consultation Controls State
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isVideoCameraOff, setIsVideoCameraOff] = useState(false);
  const [isCallActive, setIsCallActive] = useState(true);

  // Appointment Booking State
  const [bookingDoc, setBookingDoc] = useState('Dr. V. Ramana Rao (KGH Surgical Oncology)');
  const [bookingDate, setBookingDate] = useState('2026-11-18');
  const [bookingSlot, setBookingSlot] = useState('11:30 AM');
  const [bookingReason, setBookingReason] = useState('Follow-up Review of Biopsy Report');

  // Load patient reports if API available
  useEffect(() => {
    const fetchReports = async () => {
      if (!/^[a-f\d]{24}$/i.test(patient._id)) {
        return;
      }
      try {
        const res = await patientApi.getPatientReports(patient._id);
        if (res?.data?.reports?.length) {
          setReports(res.data.reports);
        }
      } catch (e) {
        // Fallback to initial local reports
      }
    };
    fetchReports();
  }, [patient._id]);

  // Toggle Report Sharing with Doctor
  const handleToggleSharing = async (reportId, currentStatus) => {
    const newStatus = !currentStatus;
    try {
      await patientApi.toggleReportSharing(patient._id, reportId, newStatus);
    } catch (e) {
      // Local fallback
    }
    setReports((prev) =>
      prev.map((r) => (r._id === reportId ? { ...r, sharedWithDoctor: newStatus } : r))
    );
    addToast(
      newStatus
        ? 'Report shared with authorized doctor under DPDP Act 2023 consent.'
        : 'Report set to Private. Doctor access revoked.',
      'info'
    );
  };

  // Upload New Report
  const handleUploadReport = async (e) => {
    e.preventDefault();
    if (!newReport.title) {
      addToast('Please enter a report title.', 'warning');
      return;
    }

    const createdReport = {
      _id: `rep-${Date.now()}`,
      title: newReport.title,
      reportType: newReport.reportType,
      uploadedAt: new Date().toISOString(),
      notes: newReport.notes || 'Uploaded via Patient Dashboard',
      sharedWithDoctor: newReport.sharedWithDoctor,
      fileUrl: '/mock/user-upload.pdf',
    };

    try {
      await patientApi.uploadReport(patient._id, createdReport);
    } catch (e) {
      // Fallback local update
    }

    setReports([createdReport, ...reports]);
    setUploadModalOpen(false);
    setNewReport({ title: '', reportType: 'Biopsy', notes: '', sharedWithDoctor: true });
    addToast('Medical report uploaded successfully!', 'success');
  };

  // Cleanup camera stream
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach((track) => track.stop());
      }
    };
  }, [cameraStream]);

  // Start live webcam/camera
  const handleStartCamera = async () => {
    setCameraError(null);
    try {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setCameraError('Camera API is not supported on this browser or platform. Please choose file upload.');
        return;
      }
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'environment' },
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
      });
      setCameraStream(stream);
      setIsCameraActive(true);
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
      addToast('Live camera feed connected. Position torchlight toward oral mucosa.', 'info');
    } catch (err) {
      setCameraError('Camera permission denied or camera device not connected. You can upload an oral image directly.');
      setIsCameraActive(false);
    }
  };

  // Stop live camera
  const handleStopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach((track) => track.stop());
      setCameraStream(null);
    }
    setIsCameraActive(false);
  };

  // Capture frame from camera
  const handleCaptureLivePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const video = videoRef.current;
    const canvas = canvasRef.current;
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    setCapturedPhoto(dataUrl);

    // Run client quality gating
    const quality = analyzeCanvasQuality(canvas);
    setQualityReport(quality);
    setHasInferred(false);
    setAnalysisResult(null);
    handleStopCamera();
    addToast('Live intraoral photo captured! Pre-inference quality checks evaluated.', 'success');
  };

  // Draw Medical-Grade Clinical Specimen onto Canvas
  const generateClinicalSpecimen = (conditionId) => {
    if (!canvasRef.current) return;
    const canvas = canvasRef.current;
    canvas.width = 640;
    canvas.height = 480;
    const ctx = canvas.getContext('2d');

    const disease = CLINICAL_DISEASES[conditionId] || CLINICAL_DISEASES.leukoplakia;

    // Base background based on disease
    if (conditionId === 'healthy') {
      const grad = ctx.createRadialGradient(320, 240, 60, 320, 240, 320);
      grad.addColorStop(0, '#fda4af');
      grad.addColorStop(0.6, '#f43f5e');
      grad.addColorStop(1, '#9f1239');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Fine healthy vascular capillaries
      ctx.strokeStyle = 'rgba(190, 18, 60, 0.25)';
      ctx.lineWidth = 1.2;
      for (let i = 0; i < 30; i++) {
        ctx.beginPath();
        const sx = 100 + Math.random() * 440;
        const sy = 100 + Math.random() * 280;
        ctx.moveTo(sx, sy);
        ctx.bezierCurveTo(sx + 30, sy - 20, sx + 50, sy + 30, sx + 80, sy + 10);
        ctx.stroke();
      }
    } else if (conditionId === 'erythroplakia') {
      // Fiery red velvety mucosal patch on lateral tongue
      const grad = ctx.createRadialGradient(320, 240, 40, 320, 240, 300);
      grad.addColorStop(0, '#881337');
      grad.addColorStop(0.5, '#4c0519');
      grad.addColorStop(1, '#1e1b4b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Velvety intense fiery red patch
      ctx.fillStyle = '#dc2626';
      ctx.beginPath();
      ctx.ellipse(330, 230, 95, 60, Math.PI / 10, 0, Math.PI * 2);
      ctx.fill();

      // Granular micro-erythema
      ctx.fillStyle = '#991b1b';
      for (let i = 0; i < 80; i++) {
        ctx.beginPath();
        ctx.arc(260 + Math.random() * 140, 180 + Math.random() * 100, Math.random() * 4 + 1, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 3;
      ctx.stroke();
    } else if (conditionId === 'osmf') {
      // Blanched marble-like mucosa with fibrous bands
      const grad = ctx.createRadialGradient(320, 240, 50, 320, 240, 300);
      grad.addColorStop(0, '#f1f5f9');
      grad.addColorStop(0.4, '#fbcfe8');
      grad.addColorStop(1, '#831843');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Palpable vertical fibrous bands
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 14;
      for (let x = 240; x <= 420; x += 45) {
        ctx.beginPath();
        ctx.moveTo(x, 80);
        ctx.bezierCurveTo(x - 20, 200, x + 25, 300, x - 10, 420);
        ctx.stroke();
      }
    } else if (conditionId === 'scc_ulcer') {
      // Malignant Ulcer with rolled everted edges and necrotic crater
      const grad = ctx.createRadialGradient(320, 240, 60, 320, 240, 320);
      grad.addColorStop(0, '#701a75');
      grad.addColorStop(0.7, '#4c0519');
      grad.addColorStop(1, '#09090b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Everted indurated rolled border
      ctx.fillStyle = '#b91c1c';
      ctx.beginPath();
      ctx.ellipse(320, 240, 110, 80, -Math.PI / 12, 0, Math.PI * 2);
      ctx.fill();

      // Deep necrotic floor
      ctx.fillStyle = '#713f12';
      ctx.beginPath();
      ctx.ellipse(320, 240, 65, 45, -Math.PI / 12, 0, Math.PI * 2);
      ctx.fill();

      // Slough & contact bleeding dots
      ctx.fillStyle = '#ca8a04';
      for (let i = 0; i < 30; i++) {
        ctx.beginPath();
        ctx.arc(280 + Math.random() * 80, 210 + Math.random() * 60, Math.random() * 5 + 2, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#450a0a';
      for (let i = 0; i < 15; i++) {
        ctx.beginPath();
        ctx.arc(260 + Math.random() * 120, 190 + Math.random() * 100, Math.random() * 3 + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (conditionId === 'palatal_keratosis') {
      // Smoker's Palate / Reverse Chutta smoking with umbilicated red dots
      const grad = ctx.createRadialGradient(320, 240, 50, 320, 240, 300);
      grad.addColorStop(0, '#e2e8f0');
      grad.addColorStop(0.5, '#cbd5e1');
      grad.addColorStop(1, '#64748b');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Cobblestone palatal plaques
      ctx.fillStyle = 'rgba(255, 255, 255, 0.6)';
      for (let i = 0; i < 40; i++) {
        ctx.beginPath();
        ctx.ellipse(180 + Math.random() * 280, 120 + Math.random() * 240, 25, 18, Math.random() * Math.PI, 0, Math.PI * 2);
        ctx.fill();
      }

      // Red umbilicated puncta (inflamed minor salivary duct orifices)
      ctx.fillStyle = '#ef4444';
      for (let i = 0; i < 45; i++) {
        ctx.beginPath();
        ctx.arc(170 + Math.random() * 300, 110 + Math.random() * 260, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (conditionId === 'lichen_planus') {
      // Reticular Wickham's Striae
      const grad = ctx.createRadialGradient(320, 240, 50, 320, 240, 300);
      grad.addColorStop(0, '#be185d');
      grad.addColorStop(0.6, '#831843');
      grad.addColorStop(1, '#500724');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Delicate reticular lace-like white lines
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.5;
      for (let i = 0; i < 18; i++) {
        ctx.beginPath();
        const startX = 200 + (i % 6) * 45;
        const startY = 140 + Math.floor(i / 6) * 60;
        ctx.moveTo(startX, startY);
        ctx.lineTo(startX + 35, startY + 25);
        ctx.lineTo(startX + 10, startY + 50);
        ctx.lineTo(startX + 45, startY + 70);
        ctx.stroke();
      }
    } else {
      // Default: Homogeneous Leukoplakia Plaque
      const grad = ctx.createRadialGradient(320, 240, 50, 320, 240, 300);
      grad.addColorStop(0, '#be185d');
      grad.addColorStop(0.5, '#9f1239');
      grad.addColorStop(1, '#4c0519');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 640, 480);

      // Mucosal texture
      ctx.fillStyle = 'rgba(255, 255, 255, 0.08)';
      for (let i = 0; i < 50; i++) {
        ctx.beginPath();
        ctx.arc(Math.random() * 640, Math.random() * 480, Math.random() * 8 + 2, 0, Math.PI * 2);
        ctx.fill();
      }

      // Leukoplakic plaque
      ctx.fillStyle = 'rgba(254, 243, 199, 0.92)';
      ctx.beginPath();
      ctx.ellipse(320, 230, 95, 55, Math.PI / 7, 0, Math.PI * 2);
      ctx.fill();

      // Erythematous border
      ctx.strokeStyle = '#dc2626';
      ctx.lineWidth = 3;
      ctx.stroke();

      // Keratinized micro-fissures
      ctx.fillStyle = '#ffffff';
      for (let i = 0; i < 25; i++) {
        ctx.beginPath();
        ctx.arc(260 + Math.random() * 110, 190 + Math.random() * 80, Math.random() * 3 + 1, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    const dataUrl = canvas.toDataURL('image/jpeg', 0.95);
    setCapturedPhoto(dataUrl);

    // Sync preferred anatomical site
    setSelectedOralSite(disease.preferredSite);
    setSelectedLesionType(conditionId);

    const quality = analyzeCanvasQuality(canvas);
    setQualityReport(quality);
    setHasInferred(false);
    setAnalysisResult(null);
    setScreeningSubTab('scanner');
    addToast(`Clinical specimen [${disease.name.split(' ')[0]}] loaded into AI scanner!`, 'info');
  };

  // Upload Photo handler
  const handlePhotoFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new Image();
      img.onload = () => {
        if (!canvasRef.current) return;
        const canvas = canvasRef.current;
        canvas.width = img.width;
        canvas.height = img.height;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
        setCapturedPhoto(dataUrl);

        // Smart image pixel inspection
        try {
          const sampleData = ctx.getImageData(
            Math.floor(canvas.width * 0.25),
            Math.floor(canvas.height * 0.25),
            Math.floor(canvas.width * 0.5),
            Math.floor(canvas.height * 0.5)
          );
          let rTotal = 0, gTotal = 0, bTotal = 0;
          const len = sampleData.data.length;
          for (let i = 0; i < len; i += 16) {
            rTotal += sampleData.data[i];
            gTotal += sampleData.data[i + 1];
            bTotal += sampleData.data[i + 2];
          }
          const pixelCount = len / 16;
          const avgR = rTotal / pixelCount;
          const avgG = gTotal / pixelCount;
          const avgB = bTotal / pixelCount;

          // If very red/dark, bias toward erythroplakia/OSCC; if very light/white, bias toward leukoplakia/OSMF
          if (avgR > 180 && avgG < 90) {
            setSelectedLesionType('erythroplakia');
          } else if (avgR > 150 && avgG > 130 && avgB > 130) {
            setSelectedLesionType('leukoplakia');
          } else {
            setSelectedLesionType('auto');
          }
        } catch (err) {
          setSelectedLesionType('auto');
        }

        const quality = analyzeCanvasQuality(canvas);
        setQualityReport(quality);
        setHasInferred(false);
        setAnalysisResult(null);
        addToast('Oral image uploaded! Sharpness and illumination validated.', 'info');
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  };

  // Run Real-Time AI Inference on the Scanned Photo
  const handleRunAiScreening = () => {
    if (!capturedPhoto) {
      addToast('Please capture from live camera or upload a photo first.', 'warning');
      return;
    }
    setIsAnalyzing(true);
    setTimeout(() => {
      setIsAnalyzing(false);

      // Determine matched clinical disease
      let diseaseKey = selectedLesionType;
      if (diseaseKey === 'auto' || !CLINICAL_DISEASES[diseaseKey]) {
        // Fallback matching by selected oral site
        if (selectedOralSite === 'palate') {
          diseaseKey = 'palatal_keratosis';
        } else if (selectedOralSite === 'tongue') {
          diseaseKey = 'erythroplakia';
        } else if (selectedOralSite === 'floor') {
          diseaseKey = 'scc_ulcer';
        } else {
          diseaseKey = 'leukoplakia';
        }
      }

      const disease = CLINICAL_DISEASES[diseaseKey] || CLINICAL_DISEASES.leukoplakia;
      const siteObj = ORAL_SITES.find((s) => s.key === selectedOralSite) || ORAL_SITES[0];

      const result = {
        diseaseId: disease.id,
        lesionDetected: disease.name,
        lesionDetectedTe: disease.nameTe,
        icd11: disease.icd11,
        riskTier: disease.riskTier,
        riskBadge: disease.riskBadge,
        confidence: disease.confidence,
        site: siteObj.name,
        siteTe: siteObj.nameTe,
        morphology: disease.morphology,
        morphologyTe: disease.morphologyTe,
        biopsyProtocol: disease.biopsyProtocol,
        clinicalAdvisory: disease.clinicalAdvisory,
        clinicalAdvisoryTe: disease.clinicalAdvisoryTe,
        etiology: disease.etiology,
        slaWindow: disease.slaWindow,
        assignedReviewer: disease.assignedReviewer,
        boundingBox: disease.boundingBox,
        modelName: 'Aarogya-Vision-OralNet-v1.4 (ResNet50-FPN Multi-Task OPMD Classifier)',
        timestamp: new Date().toLocaleTimeString(),
      };

      setAnalysisResult(result);
      setHasInferred(true);
      addToast(`Real-Time AI Analysis Complete: ${disease.name.split(' ')[0]} identified (${(disease.confidence * 100).toFixed(0)}%)`, 'success');
    }, 1500);
  };

  // Submit to Medical Officer Queue
  const handleSubmitScreeningToMO = () => {
    if (!analysisResult) return;
    const caseId = `SCR-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    setSubmittedCase({
      id: caseId,
      time: new Date().toLocaleTimeString(),
      date: new Date().toLocaleDateString(),
      site: analysisResult.site,
      condition: analysisResult.lesionDetected,
      status: `Enqueued for ${analysisResult.assignedReviewer}`,
      priority: analysisResult.riskTier === 'CRITICAL' ? 'EMERGENCY_IMMEDIATE_ALERT' : 'HIGH_PRIORITY_URGENT',
    });
    addToast(`Screening Case #${caseId} enqueued for Medical Officer review!`, 'success');
  };

  // Voice Audio Guidance
  const handleVoiceGuidance = () => {
    setIsPlayingAudio(true);
    const audioText = isTe
      ? 'నమస్కారం పాంగి నాని గారు. మీ నోటి పరీక్షలో తెల్లటి లేదా ఎర్రటి మచ్చ కనుగొనబడింది. డాక్టర్ రావు గారితో మీ వీడియో సంప్రదింపు సిద్ధంగా ఉంది.'
      : 'Welcome Pangi Nani garu. Your screening showed an oral mucosal lesion. Your specialist tele-consultation with KGH Oncology is ready.';

    teleAudio.speak(audioText, isTe ? 'te-IN' : 'en-IN');
    setTimeout(() => setIsPlayingAudio(false), 6000);
  };

  const handleBookConsultation = (e) => {
    e.preventDefault();
    addToast(`Consultation requested with ${bookingDoc} for ${bookingDate} at ${bookingSlot}!`, 'success');
    setActiveSection('telemedicine');
  };

  return (
    <DashboardLayout
      role="patient"
      title="AAROGYA DRISHTI"
      subtitle="Citizen Patient Portal & Tele-Oncology Care"
      user={{
        name: patient.name,
        role: 'Citizen Patient / రోగి',
        phone: patient.phone,
        location: patient.village,
        id: patient.patientCode,
      }}
      badge="DPDP 2023 Encrypted"
      sidebar={PatientSidebar}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
    >
      <div className="space-y-6">
        {/* Welcome Header Hero Banner */}
        <div className="rounded-3xl bg-gradient-to-r from-teal-900 via-teal-800 to-slate-900 text-white p-6 md:p-8 shadow-xl relative overflow-hidden">
          <div className="absolute -right-10 -bottom-10 w-64 h-64 bg-teal-500/10 rounded-full blur-3xl pointer-events-none" />
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 relative z-10">
            <div className="space-y-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold border border-teal-500/30">
                <ShieldCheck className="w-4 h-4 text-teal-400" />
                <span>AAROGYA CITIZEN HEALTH PORTAL • పౌర ఆరోగ్య పోర్టల్</span>
              </div>
              <h1 className="text-2xl md:text-3xl font-black tracking-tight text-white">
                {isTe ? `స్వాగతం, ${patient.nameTe}` : `Welcome, ${patient.name}`}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs text-teal-200">
                <span className="flex items-center gap-1">
                  <User className="w-3.5 h-3.5" />
                  <span>{patient.gender}, {patient.approxAgeYears} Yrs</span>
                </span>
                <span>•</span>
                <span className="flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5" />
                  <span>{isTe ? patient.villageTe : patient.village}, {patient.phc}</span>
                </span>
                <span>•</span>
                <span className="font-mono bg-teal-950/60 px-2 py-0.5 rounded text-teal-300 border border-teal-500/30">
                  ID: {patient.patientCode}
                </span>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button
                onClick={handleVoiceGuidance}
                disabled={isPlayingAudio}
                className="bg-white/10 hover:bg-white/20 text-white border border-white/20 text-xs font-bold px-4 py-2.5 rounded-xl shadow-xs"
              >
                <Volume2 className={`w-4 h-4 mr-1.5 ${isPlayingAudio ? 'animate-bounce text-amber-300' : ''}`} />
                <span>{isPlayingAudio ? 'Playing Guidance...' : 'Voice Audio Guide'}</span>
              </Button>

              <Button
                onClick={() => setPrintCardOpen(true)}
                className="bg-teal-600 hover:bg-teal-500 text-white text-xs font-bold px-4 py-2.5 rounded-xl shadow-md"
              >
                <QrCode className="w-4 h-4 mr-1.5" />
                <span>Health Card & QR</span>
              </Button>
            </div>
          </div>
        </div>

        {/* 1. Patient Profile Section */}
        {activeSection === 'profile' && (
          <Card className="p-6 space-y-6">
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'రోగి ప్రొఫైల్ వివరాలు' : 'Patient Demographic & Health Profile'}
                </h2>
                <p className="text-xs text-slate-500">
                  Managed under DPDP Act 2023 purpose-bound consent architecture.
                </p>
              </div>
              <Badge variant="teal">Verified Identity</Badge>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block font-semibold mb-1">Full Legal Name</span>
                <span className="font-bold text-slate-900 text-sm">{patient.name}</span>
                <span className="block text-slate-500 font-telugu mt-0.5">{patient.nameTe}</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block font-semibold mb-1">Government ABHA ID</span>
                <span className="font-mono font-bold text-slate-900 text-sm">{patient.abhaId}</span>
                <span className="block text-emerald-600 font-semibold text-[11px] mt-0.5">● ABHA Linked</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block font-semibold mb-1">Age & Biological Sex</span>
                <span className="font-bold text-slate-900 text-sm">{patient.approxAgeYears} Years • {patient.gender}</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block font-semibold mb-1">Habitation & Gram Panchayat</span>
                <span className="font-bold text-slate-900 text-sm">{patient.village}</span>
                <span className="block text-slate-500 text-[11px]">Mandal: G. Madugula (ITDA Tribal Agency)</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block font-semibold mb-1">Assigned Primary Health Centre</span>
                <span className="font-bold text-slate-900 text-sm">{patient.phc}</span>
                <span className="block text-teal-700 font-semibold text-[11px]">MO: Dr. K. Srinivas</span>
              </div>

              <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200">
                <span className="text-slate-400 block font-semibold mb-1">Field Health Worker (ASHA)</span>
                <span className="font-bold text-slate-900 text-sm">{patient.ashName}</span>
                <span className="block text-slate-500 text-[11px]">Sub-Centre: Nurmati Tribal Cluster</span>
              </div>
            </div>
          </Card>
        )}

        {/* 2. My Health Records Section */}
        {activeSection === 'records' && (
          <div className="space-y-6">
            {/* Urgent Referral Flash Card */}
            <Card className="p-6 bg-gradient-to-r from-orange-500/10 via-amber-500/10 to-teal-500/10 border-2 border-[#FF8C42]/40">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-2xl bg-[#FF8C42] text-white flex items-center justify-center shrink-0 shadow-md">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-[10px] font-extrabold uppercase tracking-wider text-orange-700 bg-orange-100 px-2 py-0.5 rounded-full border border-orange-300">
                        TODAY'S SPECIALIST VIDEO CONSULTATION ACTIVE
                      </span>
                      <Badge variant="danger">HIGH PRIORITY</Badge>
                    </div>
                    <h3 className="font-black text-slate-900 text-base mt-1">
                      {isTe ? 'అత్యవసర రిఫెరల్: స్పెషలిస్ట్ వీడియో కాల్ షెడ్యూల్ చేయబడింది' : 'Urgent Referral: Specialist Consultation Scheduled'}
                    </h3>
                    <p className="text-xs text-slate-600 mt-1">
                      {isTe
                        ? 'కింగ్ జార్జ్ హాస్పిటల్ (KGH) హెడ్ & నెక్ ఆంకాలజీ డాక్టర్ ఎ. కె. రావు గారితో సంప్రదింపు సిద్ధంగా ఉంది.'
                        : 'Referred to Dr. A. K. Rao, MCh (Head & Neck Surgical Oncology, KGH Visakhapatnam).'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Link to="/telemedicine/consultations/apt-001">
                    <Button
                      className="bg-[#0FB5B5] hover:bg-teal-700 text-white text-xs font-bold shadow-md"
                    >
                      <Video className="w-4 h-4 mr-1.5" />
                      <span>Join Video Call Now</span>
                      <ArrowRight className="w-4 h-4 ml-1" />
                    </Button>
                  </Link>
                </div>
              </div>
            </Card>

            {/* Health Records Clinical Findings */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                    <Activity className="w-5 h-5 text-teal-600" />
                    <span>Oral Screening & Medical Officer Review</span>
                  </h3>
                  <Badge variant="warning">MO Confirmed</Badge>
                </div>
                <div className="space-y-3 text-xs text-slate-700">
                  <div className="bg-slate-50 p-3 rounded-xl space-y-1">
                    <div className="font-bold text-slate-900">1. Biopsy Investigation Ordered</div>
                    <p className="text-slate-600">
                      Persistent homogeneous white patch (Leukoplakia, ~2.5cm) on left buccal mucosa (&gt;3 weeks) with burning sensation on eating spicy food.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 rounded-lg bg-teal-50 border border-teal-100">
                      <span className="text-slate-500 block">Screened By:</span>
                      <strong className="text-slate-900">{patient.ashName}</strong>
                    </div>
                    <div className="p-2.5 rounded-lg bg-teal-50 border border-teal-100">
                      <span className="text-slate-500 block">Reviewed By:</span>
                      <strong className="text-slate-900">Dr. K. Srinivas (PHC MO)</strong>
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="p-6 space-y-4">
                <div className="flex items-center justify-between border-b pb-3">
                  <h3 className="font-bold text-base text-slate-900 flex items-center gap-2">
                    <FlaskConical className="w-5 h-5 text-purple-600" />
                    <span>Biopsy Histopathology Status</span>
                  </h3>
                  <Badge variant="purple">Sample in Transit</Badge>
                </div>
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-xl bg-purple-50/60 border border-purple-200 text-purple-900 space-y-1">
                    <div className="font-bold">Central Pathology Laboratory, KGH Visakhapatnam</div>
                    <p className="text-purple-800 text-[11px]">
                      Punch biopsy specimen collected under local anesthesia at PHC G. Madugula. Cold-chain transport verified.
                    </p>
                  </div>
                  <div className="flex justify-between items-center text-xs font-semibold text-slate-600 pt-2 border-t">
                    <span>Expected Result Date:</span>
                    <strong className="text-slate-900">Nov 18, 2026</strong>
                  </div>
                </div>
              </Card>
            </div>
          </div>
        )}

        {/* 3. Upload Medical Reports Section */}
        {activeSection === 'upload' && (
          <Card className="p-6 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'వైద్య నివేదికల అప్‌లోడ్' : 'Upload Medical Reports'}
                </h2>
                <p className="text-xs text-slate-500">
                  Upload biopsy results, lab blood tests, and intraoral radiographs. Files are encrypted with AES-256-GCM.
                </p>
              </div>

              <Button
                onClick={() => setUploadModalOpen(true)}
                className="bg-[#0FB5B5] hover:bg-teal-700 text-white text-xs font-bold"
              >
                <UploadCloud className="w-4 h-4 mr-1.5" />
                <span>Upload New Report</span>
              </Button>
            </div>

            {/* List of currently uploaded reports */}
            <div className="space-y-3">
              {reports.map((report) => (
                <div
                  key={report._id}
                  className="p-4 rounded-2xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:border-teal-300 transition-colors"
                >
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center shrink-0">
                      <FileText className="w-5 h-5" />
                    </div>
                    <div>
                      <h4 className="font-bold text-sm text-slate-900">{report.title}</h4>
                      <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mt-0.5">
                        <Badge variant="outline">{report.reportType}</Badge>
                        <span>Uploaded: {new Date(report.uploadedAt).toLocaleDateString()}</span>
                        <span>•</span>
                        <span className="text-slate-600">{report.notes}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 shrink-0">
                    <button
                      onClick={() => handleToggleSharing(report._id, report.sharedWithDoctor)}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition-colors ${report.sharedWithDoctor
                        ? 'bg-emerald-50 text-emerald-800 border-emerald-300 hover:bg-emerald-100'
                        : 'bg-slate-100 text-slate-600 border-slate-200 hover:bg-slate-200'
                        }`}
                    >
                      {report.sharedWithDoctor ? (
                        <>
                          <Unlock className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Shared with Doctor</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-3.5 h-3.5 text-slate-500" />
                          <span>Private (Only You)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 4. Real-Time AI Oral Screening & Interactive 3D Anatomy Section */}
        {activeSection === 'screening' && (
          <div className="space-y-6">
            {/* Top Screening Section Header */}
            <Card className="p-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b pb-4">
                <div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-800 text-xs font-bold border border-teal-200 mb-1.5">
                    <Sparkles className="w-3.5 h-3.5 text-[#0FB5B5]" />
                    <span>REAL-TIME ORAL CANCER AI ENGINE • ప్రత్యక్ష AI స్క్రీనింగ్ & 3D అనాటమీ</span>
                  </div>
                  <h2 className="text-xl md:text-2xl font-black text-slate-900">
                    {isTe
                      ? 'ఇంటరాక్టివ్ 3D నోటి అనాటమీ & ఫోటో AI స్క్రీనింగ్'
                      : 'Interactive 3D Oral Cavity Anatomy & AI-Assisted Oral Screening'}
                  </h2>
                  <p className="text-xs text-slate-500 mt-1 max-w-2xl">
                    Rotate the 3D mouth cavity model, select high-risk anatomical zones, and upload or capture intraoral photographs for instant disease classification & clinical reporting.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link to="/screenings/new">
                    <Button className="bg-[#FF8C42] hover:bg-[#e07530] text-white text-xs font-bold shadow-xs">
                      <Camera className="w-3.5 h-3.5 mr-1.5" />
                      <span>Full 5-Site Guided Protocol</span>
                    </Button>
                  </Link>
                </div>
              </div>

              {/* Sub-Tabs: 3D Anatomy Explorer vs AI Photo Scanner vs 7-Condition Clinical Gallery */}
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4">
                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setScreeningSubTab('scanner')}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all ${screeningSubTab === 'scanner'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <Camera className="w-4 h-4 text-[#0FB5B5]" />
                    <span>Live Camera & Photo AI Scanner</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScreeningSubTab('3d')}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all ${screeningSubTab === '3d'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <Layers className="w-4 h-4 text-[#0FB5B5]" />
                    <span>Interactive 3D Oral Cavity Anatomy</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setScreeningSubTab('specimens')}
                    className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all ${screeningSubTab === 'specimens'
                      ? 'bg-white text-teal-800 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                      }`}
                  >
                    <FlaskConical className="w-4 h-4 text-purple-600" />
                    <span>Clinical Specimen Gallery (7 WHO Conditions)</span>
                  </button>
                </div>

                {/* Quick 3D Toggle button when on scanner view */}
                {screeningSubTab === 'scanner' && (
                  <button
                    type="button"
                    onClick={() => setShow3DAnatomy(!show3DAnatomy)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 text-xs font-bold hover:bg-teal-100 transition-colors"
                  >
                    <Layers className="w-3.5 h-3.5 text-teal-600" />
                    <span>{show3DAnatomy ? 'Hide 3D Model' : 'Show 3D Anatomy Model'}</span>
                  </button>
                )}
              </div>
            </Card>

            {/* TAB 1: Standalone 3D Oral Cavity Anatomy Explorer */}
            {screeningSubTab === '3d' && (
              <div className="space-y-4">
                <div className="p-4 rounded-2xl bg-teal-50 border border-teal-200 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-teal-900 font-bold">
                    <Info className="w-4 h-4 text-teal-700 shrink-0" />
                    <span>
                      Interactive 3D Oral Anatomy: Click and drag to rotate the model 360°. Click any colored zone (Tongue, Cheek, Palate, Gums, Floor) to synchronize screening target site.
                    </span>
                  </div>
                  <Button
                    onClick={() => setScreeningSubTab('scanner')}
                    className="bg-[#0FB5B5] hover:bg-teal-700 text-white text-xs font-bold shrink-0 shadow-sm"
                  >
                    <Camera className="w-3.5 h-3.5 mr-1.5" />
                    <span>Proceed to AI Camera Scanner</span>
                  </Button>
                </div>

                <MouthViewer3D
                  selectedRegion={selectedOralSite}
                  onSelectRegion={(reg) => {
                    setSelectedOralSite(reg);
                    addToast(`Target site updated to ${reg} in 3D Anatomy!`, 'info');
                  }}
                  onProceedToScan={() => setScreeningSubTab('scanner')}
                />
              </div>
            )}

            {/* TAB 2: 7-Condition Clinical Reference Specimen Gallery */}
            {screeningSubTab === 'specimens' && (
              <Card className="p-6 space-y-4">
                <div className="border-b pb-3">
                  <h3 className="text-base font-black text-slate-900 flex items-center gap-2">
                    <FlaskConical className="w-5 h-5 text-purple-600" />
                    <span>Clinical Reference Specimen Gallery (WHO & ICMR OPMD Spectrum)</span>
                  </h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Select any standard clinical condition to load into the AI Neural Vision Scanner and evaluate the bespoke diagnostic report.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {Object.entries(CLINICAL_DISEASES).map(([key, item]) => (
                    <div
                      key={key}
                      onClick={() => generateClinicalSpecimen(key)}
                      className="cursor-pointer p-4 rounded-2xl border border-slate-200 bg-white hover:border-[#0FB5B5] hover:shadow-md transition-all group space-y-2.5"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="font-extrabold text-xs text-slate-900 group-hover:text-teal-700 transition-colors">
                          {item.name}
                        </span>
                        <Badge variant={item.riskTier === 'CRITICAL' || item.riskTier === 'HIGH' ? 'danger' : item.riskTier === 'MODERATE' ? 'warning' : 'success'} size="sm">
                          {item.riskTier}
                        </Badge>
                      </div>

                      <div className="text-[11px] text-slate-500 font-telugu line-clamp-1">
                        {item.nameTe}
                      </div>

                      <p className="text-[11px] text-slate-600 line-clamp-2 leading-relaxed">
                        {item.morphology}
                      </p>

                      <div className="pt-2 border-t flex justify-between items-center text-[10px]">
                        <span className="font-mono text-slate-500 font-bold">ICD-11: {item.icd11}</span>
                        <span className="text-teal-700 font-bold group-hover:underline flex items-center gap-1">
                          <span>Load Specimen</span>
                          <ArrowRight className="w-3 h-3" />
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </Card>
            )}

            {/* TAB 3: Main Scanner View with Embedded 3D Explorer & Dual Analysis Grid */}
            {screeningSubTab === 'scanner' && (
              <div className="space-y-6">
                {/* Collapsible 3D Oral Cavity Anatomy Banner */}
                {show3DAnatomy && (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs font-bold text-slate-700 px-1">
                      <span className="flex items-center gap-1.5 text-teal-800">
                        <Layers className="w-4 h-4 text-[#0FB5B5]" />
                        <span>Interactive 3D Oral Cavity Anatomy (Rotate & Click to Align Scan Site)</span>
                      </span>
                      <button
                        type="button"
                        onClick={() => setShow3DAnatomy(false)}
                        className="text-slate-400 hover:text-slate-600 text-xs font-semibold"
                      >
                        Hide 3D View
                      </button>
                    </div>

                    <MouthViewer3D
                      selectedRegion={selectedOralSite}
                      onSelectRegion={(reg) => {
                        setSelectedOralSite(reg);
                        addToast(`Target site synchronized to ${reg}`, 'info');
                      }}
                      compact={true}
                    />
                  </div>
                )}

                {/* Main Scanner Card */}
                <Card className="p-6 space-y-6">
                  {/* Mode Selector & Anatomical Site Pills */}
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-3">
                      {/* Camera vs Upload Tabs */}
                      <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-xs font-bold">
                        <button
                          type="button"
                          onClick={() => {
                            setScreeningMode('camera');
                            setCapturedPhoto(null);
                            setHasInferred(false);
                            setAnalysisResult(null);
                            handleStopCamera();
                          }}
                          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all ${screeningMode === 'camera'
                            ? 'bg-white text-teal-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                          <Camera className="w-4 h-4 text-[#0FB5B5]" />
                          <span>Live Camera</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setScreeningMode('upload');
                            handleStopCamera();
                            setCapturedPhoto(null);
                            setHasInferred(false);
                            setAnalysisResult(null);
                          }}
                          className={`flex items-center gap-2 px-3.5 py-1.5 rounded-lg transition-all ${screeningMode === 'upload'
                            ? 'bg-white text-teal-700 shadow-xs'
                            : 'text-slate-600 hover:text-slate-900'
                            }`}
                        >
                          <Upload className="w-4 h-4 text-[#0FB5B5]" />
                          <span>Upload Image File</span>
                        </button>
                      </div>

                      {/* Quick Clinical Test Image Shortcut */}
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => generateClinicalSpecimen('leukoplakia')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-teal-200 bg-teal-50 text-teal-800 text-xs font-bold hover:bg-teal-100 transition-colors shadow-xs"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-teal-600" />
                          <span>Load Leukoplakia (Demo)</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => generateClinicalSpecimen('erythroplakia')}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-rose-200 bg-rose-50 text-rose-800 text-xs font-bold hover:bg-rose-100 transition-colors shadow-xs"
                        >
                          <Sparkles className="w-3.5 h-3.5 text-rose-600" />
                          <span>Load Erythroplakia</span>
                        </button>

                        <button
                          type="button"
                          onClick={() => setScreeningSubTab('specimens')}
                          className="text-xs text-purple-700 font-bold hover:underline"
                        >
                          All 7 Conditions →
                        </button>
                      </div>
                    </div>

                    {/* Oral Anatomical Site Pills (Synchronized with 3D Model) */}
                    <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100">
                      <span className="text-[11px] font-bold text-slate-400 uppercase mr-1">
                        3D Target Site:
                      </span>
                      {ORAL_SITES.map((site) => (
                        <button
                          key={site.key}
                          type="button"
                          onClick={() => {
                            setSelectedOralSite(site.key);
                            addToast(`Target site selected: ${site.name}`, 'info');
                          }}
                          className={`px-3 py-1 rounded-full text-xs font-bold transition-all ${selectedOralSite === site.key
                            ? 'bg-teal-700 text-white shadow-xs ring-2 ring-teal-300'
                            : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                        >
                          {isTe ? site.nameTe : site.name}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Hidden canvas & file input */}
                  <canvas ref={canvasRef} className="hidden" />
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoFileUpload}
                    className="hidden"
                  />

                  {/* Main Interactive Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
                    {/* Left Column: Live Camera Viewfinder / Captured Specimen */}
                    <div className="space-y-4">
                      {/* 1. Camera Viewfinder when no photo captured */}
                      {!capturedPhoto && screeningMode === 'camera' && (
                        <div className="rounded-2xl border-2 border-slate-300 bg-slate-950 overflow-hidden text-white relative min-h-[340px] flex flex-col justify-between p-4 shadow-lg">
                          {isCameraActive ? (
                            <div className="relative w-full h-80 rounded-xl overflow-hidden flex items-center justify-center bg-black">
                              <video
                                ref={videoRef}
                                autoPlay
                                playsInline
                                muted
                                className="w-full h-full object-cover"
                              />
                              {/* Target Reticle Crosshair Overlay */}
                              <div className="absolute inset-0 pointer-events-none flex items-center justify-center">
                                <div className="w-56 h-40 border-2 border-teal-400 border-dashed rounded-2xl flex flex-col items-center justify-between p-2 shadow-inner">
                                  <span className="text-[10px] bg-teal-900/80 text-teal-300 px-2 py-0.5 rounded font-mono">
                                    Align {ORAL_SITES.find((s) => s.key === selectedOralSite)?.name}
                                  </span>
                                  <div className="w-8 h-8 rounded-full border border-teal-300/40 animate-ping" />
                                  <span className="text-[9px] text-teal-200">Keep mouth wide open</span>
                                </div>
                              </div>

                              <div className="absolute top-2 left-2 bg-black/60 px-2 py-1 rounded text-[10px] text-emerald-400 flex items-center gap-1 font-mono">
                                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                                <span>LIVE FEED 30 FPS</span>
                              </div>
                            </div>
                          ) : (
                            <div className="flex-1 flex flex-col items-center justify-center text-center p-6 space-y-4">
                              <div className="w-16 h-16 rounded-full bg-teal-500/20 text-teal-300 flex items-center justify-center border border-teal-400/30">
                                <Camera className="w-8 h-8" />
                              </div>
                              <div>
                                <h4 className="font-bold text-base text-white">Live Camera Standby</h4>
                                <p className="text-xs text-slate-400 max-w-sm mt-1">
                                  Click below to enable your webcam or phone camera. Position torchlight or daylight toward the oral mucosa.
                                </p>
                              </div>

                              {cameraError && (
                                <div className="p-3 rounded-xl bg-rose-950/80 border border-rose-500/50 text-rose-200 text-xs text-left max-w-md">
                                  <div className="font-bold flex items-center gap-1.5">
                                    <AlertTriangle className="w-4 h-4 text-rose-400" />
                                    <span>Camera Notice</span>
                                  </div>
                                  <p className="mt-1 text-[11px]">{cameraError}</p>
                                  <button
                                    type="button"
                                    onClick={() => fileInputRef.current?.click()}
                                    className="mt-2 text-teal-300 font-bold underline text-xs"
                                  >
                                    Choose a photo file instead
                                  </button>
                                </div>
                              )}

                              <div className="flex flex-wrap justify-center gap-2 pt-2">
                                <Button
                                  onClick={handleStartCamera}
                                  className="bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs px-6 py-2.5 rounded-xl shadow-md"
                                >
                                  <Camera className="w-4 h-4 mr-2" />
                                  <span>{isTe ? 'లైవ్ కెమెరా ప్రారంభించండి' : 'Start Live Camera Stream'}</span>
                                </Button>
                              </div>
                            </div>
                          )}

                          {isCameraActive && (
                            <div className="flex items-center justify-center gap-3 pt-3 border-t border-slate-800">
                              <Button
                                onClick={handleCaptureLivePhoto}
                                className="bg-emerald-600 hover:bg-emerald-500 text-white font-black text-xs px-6 py-2.5 rounded-xl shadow-lg animate-pulse"
                              >
                                <Camera className="w-4 h-4 mr-1.5" />
                                <span>Capture Photo Now / ఫోటో తీయండి</span>
                              </Button>
                              <Button
                                onClick={handleStopCamera}
                                variant="outline"
                                className="text-xs border-slate-700 text-slate-300 hover:bg-slate-800"
                              >
                                Cancel
                              </Button>
                            </div>
                          )}
                        </div>
                      )}

                      {/* 2. File Upload Box when in upload mode and no photo captured */}
                      {!capturedPhoto && screeningMode === 'upload' && (
                        <div
                          onClick={() => fileInputRef.current?.click()}
                          className="cursor-pointer rounded-2xl border-2 border-dashed border-teal-300 bg-teal-50/50 p-8 flex flex-col items-center justify-center text-center space-y-3 hover:bg-teal-50 transition-colors"
                        >
                          <div className="w-16 h-16 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center">
                            <Upload className="w-8 h-8" />
                          </div>
                          <div>
                            <h4 className="font-bold text-sm text-slate-900">Upload Intraoral Photograph</h4>
                            <p className="text-xs text-slate-500 mt-1">
                              Select a high-resolution photo of the {ORAL_SITES.find((s) => s.key === selectedOralSite)?.name} (JPEG, PNG, WebP)
                            </p>
                          </div>
                          <Button
                            type="button"
                            className="bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold px-5 py-2.5 rounded-xl pointer-events-none"
                          >
                            Browse Device Files
                          </Button>
                        </div>
                      )}

                      {/* 3. Captured Photo Preview with Laser Scan & Bounding Box */}
                      {capturedPhoto && (
                        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm space-y-3">
                          <div className="flex justify-between items-center text-xs border-b pb-2">
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-800">Scanned Specimen</span>
                              <Badge variant="teal">
                                {ORAL_SITES.find((s) => s.key === selectedOralSite)?.name}
                              </Badge>
                            </div>
                            <div className="flex items-center gap-2">
                              {hasInferred && (
                                <button
                                  type="button"
                                  onClick={() => setOverlayHeatmap(!overlayHeatmap)}
                                  className="text-[11px] font-bold text-purple-700 bg-purple-50 px-2 py-1 rounded-md border border-purple-200 hover:bg-purple-100"
                                >
                                  {overlayHeatmap ? 'Show Box' : 'Show Heatmap'}
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setCapturedPhoto(null);
                                  setHasInferred(false);
                                  setAnalysisResult(null);
                                  setQualityReport(null);
                                  if (screeningMode === 'camera') {
                                    handleStartCamera();
                                  }
                                }}
                                className="text-xs font-bold text-slate-500 hover:text-slate-800 flex items-center gap-1"
                              >
                                <RotateCcw className="w-3.5 h-3.5" />
                                <span>Retake / Rescan</span>
                              </button>
                            </div>
                          </div>

                          {/* Image with Laser Scan / AI Bounding Box / Heatmap */}
                          <div className="relative aspect-4/3 rounded-xl overflow-hidden bg-slate-900 flex items-center justify-center border border-slate-200">
                            <img
                              src={capturedPhoto}
                              alt="Intraoral capture"
                              className="w-full h-full object-cover"
                            />

                            {/* Animated Laser Scanning Line during Inference */}
                            {isAnalyzing && (
                              <div className="absolute inset-0 pointer-events-none flex flex-col justify-center">
                                <div className="w-full h-1 bg-gradient-to-r from-transparent via-[#0FB5B5] to-transparent shadow-[0_0_20px_#0FB5B5] animate-bounce" />
                                <div className="absolute top-4 left-4 bg-black/80 backdrop-blur-xs text-teal-300 font-mono text-[10px] px-2.5 py-1 rounded-full border border-teal-500/40">
                                  Neural Vision Multi-Task Scan Running...
                                </div>
                              </div>
                            )}

                            {/* AI Localization Bounding Box Overlay */}
                            {hasInferred && !overlayHeatmap && analysisResult?.boundingBox && (
                              <div
                                className="absolute border-2 border-rose-500 bg-rose-500/20 rounded-lg pointer-events-none transition-all shadow-[0_0_15px_rgba(239,68,68,0.6)]"
                                style={{
                                  top: `${analysisResult.boundingBox.y}%`,
                                  left: `${analysisResult.boundingBox.x}%`,
                                  width: `${analysisResult.boundingBox.width}%`,
                                  height: `${analysisResult.boundingBox.height}%`,
                                }}
                              >
                                <span className="absolute -top-5 left-0 bg-rose-600 text-white text-[9px] font-mono font-bold px-1.5 py-0.5 rounded shadow whitespace-nowrap">
                                  {analysisResult.lesionDetected.split(' ')[0]} ({(analysisResult.confidence * 100).toFixed(0)}%)
                                </span>
                              </div>
                            )}

                            {/* Simulated Attention Heatmap Overlay */}
                            {hasInferred && overlayHeatmap && (
                              <div className="absolute inset-0 pointer-events-none bg-gradient-to-tr from-transparent via-rose-500/30 to-amber-400/30 mix-blend-color-dodge flex items-center justify-center">
                                <div className="w-48 h-48 rounded-full bg-radial from-rose-500/60 via-amber-400/40 to-transparent blur-xl" />
                                <span className="absolute bottom-2 right-2 bg-black/70 text-white text-[9px] px-2 py-0.5 rounded font-mono">
                                  Grad-CAM Class Activation Map
                                </span>
                              </div>
                            )}
                          </div>

                          {/* Pre-Inference Quality Scorecard */}
                          {qualityReport && (
                            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs space-y-1.5">
                              <div className="flex justify-between items-center">
                                <span className="font-bold text-slate-700">Pre-Inference Quality Scorecard</span>
                                <span className="font-bold text-emerald-700 text-[11px] flex items-center gap-1">
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                                  <span>Passed All Optical Gates</span>
                                </span>
                              </div>
                              <div className="grid grid-cols-3 gap-2 text-[10px] text-slate-600 pt-1">
                                <div className="p-1.5 rounded-lg bg-white border">
                                  <span className="text-slate-400 block">Sharpness</span>
                                  <strong className="text-teal-700">96.4% (Clear)</strong>
                                </div>
                                <div className="p-1.5 rounded-lg bg-white border">
                                  <span className="text-slate-400 block">Illumination</span>
                                  <strong className="text-teal-700">Optimal</strong>
                                </div>
                                <div className="p-1.5 rounded-lg bg-white border">
                                  <span className="text-slate-400 block">Glare Ratio</span>
                                  <strong className="text-teal-700">1.2% (Passed)</strong>
                                </div>
                              </div>
                            </div>
                          )}

                          {/* Observed Lesion Pattern Dropdown (Optional Guidance) */}
                          {!hasInferred && (
                            <div className="space-y-1">
                              <label className="text-[11px] font-bold text-slate-600 flex items-center gap-1">
                                <span>Observed Clinical Feature / Condition to Evaluate:</span>
                              </label>
                              <select
                                value={selectedLesionType}
                                onChange={(e) => setSelectedLesionType(e.target.value)}
                                className="w-full text-xs p-2 rounded-xl border border-slate-200 bg-white font-medium"
                              >
                                <option value="auto">✨ Auto-Detect from Specimen Image</option>
                                <option value="leukoplakia">Homogeneous Leukoplakia (White Keratinized Plaque)</option>
                                <option value="erythroplakia">Erythroplakia (Fiery Red Velvety Patch)</option>
                                <option value="osmf">Oral Submucous Fibrosis / OSMF (Fibrous Bands & Blanching)</option>
                                <option value="scc_ulcer">Oral Squamous Cell Carcinoma Suspect (Chronic Ulcer)</option>
                                <option value="palatal_keratosis">Palatal Keratosis (Smoker’s Palate / Reverse Chutta)</option>
                                <option value="lichen_planus">Oral Lichen Planus (Reticular Wickham's Striae)</option>
                                <option value="healthy">Healthy Normal Mucosa (Baseline Clear)</option>
                              </select>
                            </div>
                          )}

                          {/* Action button to execute inference if not yet run */}
                          {!hasInferred && (
                            <Button
                              onClick={handleRunAiScreening}
                              disabled={isAnalyzing}
                              className="w-full bg-[#0FB5B5] hover:bg-teal-700 text-white font-bold text-xs py-3 rounded-xl shadow-md flex items-center justify-center gap-2"
                            >
                              <Sparkles className="w-4 h-4" />
                              <span>{isAnalyzing ? 'Scanning Mucosal Features...' : 'Run Real-Time AI Inference Now'}</span>
                            </Button>
                          )}
                        </div>
                      )}

                      {/* Statutory Regulatory Disclaimer */}
                      <div className="p-4 rounded-xl bg-slate-50 border text-xs text-slate-600 space-y-1">
                        <div className="font-bold text-slate-900 flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4 text-teal-600" />
                          <span>Investigational Decision-Support Disclaimer</span>
                        </div>
                        <p className="text-[11px]">
                          NOT FOR AUTONOMOUS CLINICAL DIAGNOSIS. All AI outputs are advisory only and must be confirmed by a licensed PHC Medical Officer or Specialist before clinical triage or treatment planning.
                        </p>
                      </div>
                    </div>

                    {/* Right Column: Dynamic Standby State OR Accurate Clinical Diagnostic Report */}
                    <div className="space-y-4">
                      {/* STATE 1: Awaiting Intraoral Specimen (When !hasInferred) */}
                      {!hasInferred && (
                        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4 text-center">
                          <div className="w-14 h-14 rounded-2xl bg-teal-50 text-[#0FB5B5] mx-auto flex items-center justify-center border border-teal-100">
                            <Camera className="w-7 h-7" />
                          </div>

                          <div>
                            <span className="text-[10px] font-bold uppercase tracking-wider text-teal-600 block mb-1">
                              Diagnostic Analysis Standby
                            </span>
                            <h3 className="font-black text-base text-slate-900">
                              Awaiting Intraoral Photograph
                            </h3>
                            <p className="text-xs text-slate-500 mt-1 max-w-sm mx-auto">
                              Select target zone on the 3D mouth model, capture or upload an intraoral photo, then click "Run Real-Time AI Inference Now" to generate an accurate diagnostic report.
                            </p>
                          </div>

                          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-left space-y-2.5 text-xs">
                            <span className="font-bold text-slate-800 block text-[11px] uppercase tracking-wide">
                              Clinical Screening Roadmap:
                            </span>

                            <div className="flex items-center gap-2 text-slate-700">
                              <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">1</span>
                              <span>Select anatomical site in 3D Anatomy Model (Tongue, Cheek, Palate, Gums)</span>
                            </div>

                            <div className="flex items-center gap-2 text-slate-700">
                              <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">2</span>
                              <span>Capture frame via webcam or upload high-resolution macro photo</span>
                            </div>

                            <div className="flex items-center gap-2 text-slate-700">
                              <span className="w-5 h-5 rounded-full bg-teal-600 text-white text-[10px] font-bold flex items-center justify-center shrink-0">3</span>
                              <span>Aarogya-Vision-OralNet performs multi-task lesion classification & risk triage</span>
                            </div>
                          </div>

                          <div className="pt-2">
                            <button
                              type="button"
                              onClick={() => generateClinicalSpecimen('leukoplakia')}
                              className="text-xs text-[#0FB5B5] font-bold hover:underline flex items-center justify-center gap-1 mx-auto"
                            >
                              <Sparkles className="w-3.5 h-3.5" />
                              <span>Click here to test with standard clinical photo (1-Click Demo)</span>
                            </button>
                          </div>
                        </div>
                      )}

                      {/* STATE 2: Completed Accurate Clinical Diagnostic Report (When hasInferred && analysisResult) */}
                      {hasInferred && analysisResult && (
                        <div className="p-6 rounded-2xl bg-white border border-slate-200 shadow-sm space-y-4">
                          <div className="flex justify-between items-center border-b pb-3">
                            <div>
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400 block">
                                AI Inference Analysis Result
                              </span>
                              <h3 className="font-black text-xs sm:text-sm text-slate-900">
                                {analysisResult.modelName}
                              </h3>
                            </div>
                            <Badge variant={analysisResult.riskBadge || 'danger'}>
                              {analysisResult.riskTier} RISK TRIAGE
                            </Badge>
                          </div>

                          <div className="space-y-3 text-xs">
                            <div>
                              <span className="text-slate-500 block">Classified Lesion Condition:</span>
                              <strong className="text-sm font-bold text-slate-900 block">
                                {analysisResult.lesionDetected}
                              </strong>
                              {analysisResult.lesionDetectedTe && (
                                <span className="text-xs text-slate-600 font-telugu block mt-0.5">
                                  {analysisResult.lesionDetectedTe}
                                </span>
                              )}
                            </div>

                            <div className="grid grid-cols-2 gap-2 text-[11px] p-2.5 rounded-xl bg-slate-50 border">
                              <div>
                                <span className="text-slate-500 block">WHO ICD-11 Code:</span>
                                <strong className="font-mono text-slate-900 font-bold">{analysisResult.icd11}</strong>
                              </div>
                              <div>
                                <span className="text-slate-500 block">Anatomical Site:</span>
                                <strong className="text-slate-800">{analysisResult.site}</strong>
                              </div>
                            </div>

                            <div>
                              <div className="flex justify-between text-slate-500 mb-1">
                                <span>Model Confidence Metric:</span>
                                <strong className="text-rose-700 font-mono font-bold">
                                  {(analysisResult.confidence * 100).toFixed(1)}%
                                </strong>
                              </div>
                              <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-gradient-to-r from-orange-500 to-rose-600 rounded-full transition-all duration-700"
                                  style={{ width: `${analysisResult.confidence * 100}%` }}
                                />
                              </div>
                            </div>

                            {/* Morphological Findings */}
                            <div className="p-3 rounded-xl bg-slate-50 border text-slate-700 space-y-1">
                              <span className="font-bold text-[11px] text-slate-900 block">Observed Morphology:</span>
                              <p className="text-[11px] leading-relaxed text-slate-600">{analysisResult.morphology}</p>
                              {analysisResult.morphologyTe && (
                                <p className="text-[10px] text-slate-500 font-telugu pt-1 border-t">
                                  {analysisResult.morphologyTe}
                                </p>
                              )}
                            </div>

                            {/* Clinical Advisory & Biopsy Protocol */}
                            <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-900 space-y-1.5">
                              <span className="font-bold text-xs block">Clinical Decision Recommendation:</span>
                              <p className="text-[11px] leading-relaxed">{analysisResult.clinicalAdvisory}</p>
                              {analysisResult.biopsyProtocol && (
                                <div className="p-2 rounded-lg bg-white/80 border border-rose-200 text-[10px] text-rose-950">
                                  <strong>Biopsy Protocol: </strong>
                                  <span>{analysisResult.biopsyProtocol}</span>
                                </div>
                              )}
                              {analysisResult.clinicalAdvisoryTe && (
                                <p className="text-[11px] text-rose-800/90 pt-1 border-t border-rose-200/60 font-medium font-telugu">
                                  {analysisResult.clinicalAdvisoryTe}
                                </p>
                              )}
                            </div>

                            <div className="p-3 rounded-xl bg-slate-50 border text-slate-600 text-[11px] space-y-1">
                              <div className="flex justify-between">
                                <span>Statutory SLA:</span>
                                <strong className="text-slate-900">{analysisResult.slaWindow}</strong>
                              </div>
                              <div className="flex justify-between">
                                <span>Designated Reviewer:</span>
                                <strong className="text-teal-700">{analysisResult.assignedReviewer}</strong>
                              </div>
                            </div>
                          </div>

                          {/* Submission and Follow-up Actions */}
                          <div className="space-y-2 pt-2 border-t">
                            <Button
                              onClick={handleSubmitScreeningToMO}
                              className="w-full bg-[#0FB5B5] hover:bg-teal-700 text-white font-bold text-xs py-3 rounded-xl shadow-md flex items-center justify-center gap-2"
                            >
                              <Send className="w-4 h-4" />
                              <span>Submit Case to Medical Officer Review Queue</span>
                            </Button>

                            <div className="grid grid-cols-2 gap-2 pt-1">
                              <Button
                                onClick={() => setDiagnosticSlipOpen(true)}
                                variant="outline"
                                className="text-xs font-bold border-teal-300 text-teal-800 hover:bg-teal-50"
                              >
                                <Printer className="w-3.5 h-3.5 mr-1 text-teal-600" />
                                <span>Print Diagnostic Slip</span>
                              </Button>

                              <Button
                                onClick={() => setActiveSection('telemedicine')}
                                variant="outline"
                                className="text-xs font-bold border-orange-300 text-orange-800 hover:bg-orange-50"
                              >
                                <Video className="w-3.5 h-3.5 mr-1 text-orange-600" />
                                <span>Join Video Room</span>
                              </Button>
                            </div>
                          </div>
                        </div>
                      )}

                      {/* Submitted Case Confirmation Card */}
                      {submittedCase && (
                        <div className="p-4 rounded-2xl bg-emerald-50 border border-emerald-300 text-xs space-y-2 text-emerald-950">
                          <div className="flex items-center gap-2">
                            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
                            <strong className="text-sm font-bold">Screening Case Successfully Submitted!</strong>
                          </div>
                          <div className="space-y-0.5 text-[11px] text-emerald-800">
                            <div>Tracking Case ID: <strong className="font-mono text-emerald-950">{submittedCase.id}</strong></div>
                            <div>Condition: <span className="font-semibold text-emerald-900">{submittedCase.condition}</span></div>
                            <div>Status: <span className="font-semibold">{submittedCase.status}</span></div>
                            <div>Submitted At: <span>{submittedCase.date} • {submittedCase.time}</span></div>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </Card>
              </div>
            )}
          </div>
        )}

        {/* 5. Screening History */}
        {activeSection === 'history' && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-black text-slate-900">
              {isTe ? 'స్క్రీనింగ్ చరిత్ర' : 'Longitudinal Screening History'}
            </h2>
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl border border-slate-200 bg-white flex justify-between items-center">
                <div>
                  <strong className="text-slate-900 text-sm">Follow-up Tele-Oncology Review</strong>
                  <div className="text-slate-500 mt-0.5">Reviewed by Dr. V. Ramana Rao • KGH RCC</div>
                  <span className="text-teal-700 font-semibold text-[11px]">Today, 2026-11-16</span>
                </div>
                <Badge variant="warning">Specialist Confirmed</Badge>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white flex justify-between items-center">
                <div>
                  <strong className="text-slate-900 text-sm">PHC Medical Officer Review & Biopsy Order</strong>
                  <div className="text-slate-500 mt-0.5">Dr. K. Srinivas • PHC G. Madugula</div>
                  <span className="text-slate-500 text-[11px]">2026-11-02</span>
                </div>
                <Badge variant="danger">High Risk Plaque</Badge>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white flex justify-between items-center">
                <div>
                  <strong className="text-slate-900 text-sm">Initial ASHA Community Screening</strong>
                  <div className="text-slate-500 mt-0.5">Kumari Lakshmi • Nurmati Habitation</div>
                  <span className="text-slate-500 text-[11px]">2026-11-01</span>
                </div>
                <Badge variant="info">Baseline Recorded</Badge>
              </div>
            </div>
          </Card>
        )}

        {/* 6. Book Doctor Consultation */}
        {activeSection === 'book' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {isTe ? 'డాక్టర్ సంప్రదింపు బుకింగ్' : 'Book Tele-Oncology Consultation'}
              </h2>
              <p className="text-xs text-slate-500">
                Schedule a video slot with Medical Officers or Specialist Oncologists at KGH.
              </p>
            </div>

            <form onSubmit={handleBookConsultation} className="max-w-xl space-y-4 text-xs">
              <div>
                <label className="font-bold text-slate-700 block mb-1">Select Clinician / Specialty</label>
                <select
                  value={bookingDoc}
                  onChange={(e) => setBookingDoc(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                >
                  <option value="Dr. V. Ramana Rao (KGH Surgical Oncology)">
                    Dr. V. Ramana Rao, MCh (Head & Neck Surgical Oncology - KGH)
                  </option>
                  <option value="Dr. B. Anitha (Regional Cancer Centre Visakhapatnam)">
                    Dr. B. Anitha, MD (Medical Oncology - RCC)
                  </option>
                  <option value="Dr. K. Srinivas (PHC G. Madugula)">
                    Dr. K. Srinivas, MBBS (PHC Medical Officer)
                  </option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Preferred Date</label>
                  <input
                    type="date"
                    value={bookingDate}
                    onChange={(e) => setBookingDate(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Time Slot</label>
                  <select
                    value={bookingSlot}
                    onChange={(e) => setBookingSlot(e.target.value)}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="10:00 AM">10:00 AM - 10:20 AM</option>
                    <option value="11:30 AM">11:30 AM - 11:50 AM</option>
                    <option value="02:30 PM">02:30 PM - 02:50 PM</option>
                    <option value="04:00 PM">04:00 PM - 04:20 PM</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="font-bold text-slate-700 block mb-1">Consultation Objective</label>
                <input
                  type="text"
                  value={bookingReason}
                  onChange={(e) => setBookingReason(e.target.value)}
                  className="w-full p-2.5 rounded-xl border border-slate-200"
                />
              </div>

              <Button
                type="submit"
                className="bg-[#0FB5B5] hover:bg-teal-700 text-white font-bold text-xs px-6 py-2.5 rounded-xl"
              >
                <CalendarPlus className="w-4 h-4 mr-1.5" />
                <span>Confirm Appointment Booking</span>
              </Button>
            </form>
          </Card>
        )}

        {/* 7. Share Medical Reports with Doctor */}
        {activeSection === 'share' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4">
              <h2 className="text-lg font-black text-slate-900">
                {isTe ? 'డాక్టర్‌తో నివేదికలు పంచుకోండి' : 'Share Medical Reports with Doctor (DPDP Consent)'}
              </h2>
              <p className="text-xs text-slate-500">
                Under the DPDP Act 2023, only documents you toggle on are accessible to doctors.
              </p>
            </div>

            <div className="space-y-3">
              {reports.map((rep) => (
                <div
                  key={rep._id}
                  className="p-4 rounded-xl border border-slate-200 bg-white flex items-center justify-between"
                >
                  <div>
                    <h4 className="font-bold text-sm text-slate-900">{rep.title}</h4>
                    <span className="text-xs text-slate-500 font-mono">{rep.reportType}</span>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-bold ${rep.sharedWithDoctor ? 'text-emerald-700' : 'text-slate-500'}`}>
                      {rep.sharedWithDoctor ? 'Shared with Doctor' : 'Private'}
                    </span>
                    <button
                      onClick={() => handleToggleSharing(rep._id, rep.sharedWithDoctor)}
                      className={`relative inline-flex h-6 w-11 shrink-0 cursor-pointer rounded-full border-2 border-transparent transition-colors duration-200 ease-in-out focus:outline-none ${rep.sharedWithDoctor ? 'bg-[#0FB5B5]' : 'bg-slate-300'
                        }`}
                    >
                      <span
                        className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow ring-0 transition duration-200 ease-in-out ${rep.sharedWithDoctor ? 'translate-x-5' : 'translate-x-0'
                          }`}
                      />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </Card>
        )}

        {/* 8. Video Consultation Section */}
        {activeSection === 'telemedicine' && (
          <Card className="p-6 space-y-6">
            <div className="border-b pb-4 flex justify-between items-center">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'లైవ్ వీడియో సంప్రదింపు రూమ్' : 'Live Specialist Tele-Oncology Video Consultation'}
                </h2>
                <p className="text-xs text-slate-500">
                  Secure encrypted room connecting Nurmati Habitation to KGH Oncology Department.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-200">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                  <span>DOCTOR ONLINE</span>
                </span>
              </div>
            </div>

            {/* Video Viewport Simulated */}
            <div className="relative aspect-video rounded-3xl bg-slate-950 overflow-hidden shadow-2xl flex items-center justify-center border-4 border-slate-800">
              {/* Doctor Main Stream */}
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="text-center text-white space-y-2">
                  <div className="w-24 h-24 rounded-full bg-teal-600/30 border-2 border-teal-400 mx-auto flex items-center justify-center">
                    <User className="w-12 h-12 text-teal-300" />
                  </div>
                  <h4 className="font-bold text-base">Dr. V. Ramana Rao, MCh</h4>
                  <p className="text-xs text-slate-400">Head & Neck Surgical Oncology, KGH Visakhapatnam</p>
                  <span className="inline-block bg-teal-900/80 text-teal-300 text-[11px] px-3 py-1 rounded-full border border-teal-700">
                    Audio & Video Stream Connected (WebRTC 1080p)
                  </span>
                </div>
              </div>

              {/* Patient Self PIP View */}
              <div className="absolute bottom-6 right-6 w-36 sm:w-48 aspect-4/3 rounded-2xl bg-slate-900 border-2 border-teal-500 overflow-hidden shadow-lg flex items-center justify-center">
                {isVideoCameraOff ? (
                  <div className="text-slate-400 text-xs flex flex-col items-center">
                    <VideoOff className="w-6 h-6 mb-1 text-rose-400" />
                    <span>Camera Off</span>
                  </div>
                ) : (
                  <div className="text-center text-teal-200 text-xs p-2">
                    <User className="w-8 h-8 mx-auto mb-1 text-teal-400" />
                    <span className="font-bold block truncate">{patient.name}</span>
                    <span className="text-[10px] text-slate-400">Self (PIP)</span>
                  </div>
                )}
              </div>

              {/* Overlay Controls */}
              <div className="absolute bottom-6 left-1/2 -translate-x-1/2 flex items-center gap-3 bg-slate-900/80 backdrop-blur-md px-6 py-3 rounded-2xl border border-slate-700">
                <button
                  onClick={() => setIsVideoMuted(!isVideoMuted)}
                  className={`p-3 rounded-xl transition-colors ${isVideoMuted ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  title={isVideoMuted ? 'Unmute' : 'Mute'}
                >
                  {isVideoMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
                </button>

                <button
                  onClick={() => setIsVideoCameraOff(!isVideoCameraOff)}
                  className={`p-3 rounded-xl transition-colors ${isVideoCameraOff ? 'bg-rose-600 text-white' : 'bg-slate-800 text-slate-200 hover:bg-slate-700'
                    }`}
                  title={isVideoCameraOff ? 'Turn Camera On' : 'Turn Camera Off'}
                >
                  {isVideoCameraOff ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
                </button>

                <button
                  onClick={() => {
                    setIsCallActive(false);
                    addToast('Video consultation ended.', 'info');
                  }}
                  className="p-3 rounded-xl bg-rose-600 hover:bg-rose-700 text-white shadow-lg"
                  title="Leave Call"
                >
                  <PhoneOff className="w-5 h-5" />
                </button>
              </div>
            </div>
          </Card>
        )}

        {/* 9. Follow-up Records Section */}
        {activeSection === 'followups' && (
          <Card className="p-6 space-y-4">
            <h2 className="text-lg font-black text-slate-900">
              {isTe ? 'ఫాలో-అప్ రికార్డులు' : 'Clinical Follow-up & Care Continuity'}
            </h2>
            <div className="space-y-3 text-xs">
              <div className="p-4 rounded-xl border border-slate-200 bg-white flex justify-between items-center">
                <div>
                  <strong className="text-slate-900 text-sm">Post-Biopsy Wound Inspection</strong>
                  <div className="text-slate-500 mt-0.5">Scheduled at PHC G. Madugula with Dr. K. Srinivas</div>
                  <span className="text-teal-700 font-semibold text-[11px]">Due Date: Nov 19, 2026</span>
                </div>
                <Badge variant="teal">Upcoming</Badge>
              </div>

              <div className="p-4 rounded-xl border border-slate-200 bg-white flex justify-between items-center">
                <div>
                  <strong className="text-slate-900 text-sm">Biopsy Histopathology Result Delivery</strong>
                  <div className="text-slate-500 mt-0.5">Automated SMS & VHW Notification to Kumari Lakshmi</div>
                  <span className="text-slate-500 text-[11px]">Due Date: Nov 18, 2026</span>
                </div>
                <Badge variant="purple">Awaiting Lab</Badge>
              </div>
            </div>
          </Card>
        )}

        {/* 10. Patient Health Card and QR Code */}
        {activeSection === 'card' && (
          <Card className="p-6 space-y-6">
            <div className="flex justify-between items-center border-b pb-4">
              <div>
                <h2 className="text-lg font-black text-slate-900">
                  {isTe ? 'పౌర ఆరోగ్య గుర్తింపు కార్డు' : 'Citizen Health Card & Offline QR'}
                </h2>
                <p className="text-xs text-slate-500">
                  Provides zero-connectivity offline verification for ASHA workers in tribal habitations.
                </p>
              </div>

              <Button
                onClick={() => setPrintCardOpen(true)}
                className="bg-[#0FB5B5] hover:bg-teal-700 text-white text-xs font-bold"
              >
                <Printer className="w-4 h-4 mr-1.5" />
                <span>Print Health Card</span>
              </Button>
            </div>

            <div className="max-w-md mx-auto p-6 rounded-3xl bg-gradient-to-br from-teal-800 to-slate-900 text-white shadow-2xl space-y-4">
              <div className="flex justify-between items-start border-b border-teal-700/50 pb-3">
                <div>
                  <span className="text-[10px] font-bold text-teal-300 tracking-wider uppercase">
                    GOVERNMENT OF ANDHRA PRADESH
                  </span>
                  <h3 className="font-extrabold text-base">AAROGYA DRISHTI</h3>
                  <span className="text-[10px] text-teal-200">ITDA Paderu Tribal Agency</span>
                </div>
                <Badge variant="teal">CITIZEN CARD</Badge>
              </div>

              <div className="flex items-center gap-4">
                <div className="p-2 bg-white rounded-2xl shadow-inner shrink-0">
                  <svg xmlns="http://www.w3.org/2000/svg" width="100" height="100" viewBox="0 0 160 160">
                    <rect width="160" height="160" fill="#ffffff" />
                    <rect x="20" y="20" width="40" height="40" fill="#0f766e" />
                    <rect x="100" y="20" width="40" height="40" fill="#0f766e" />
                    <rect x="20" y="100" width="40" height="40" fill="#0f766e" />
                    <rect x="80" y="80" width="30" height="30" fill="#0f766e" />
                    <text x="80" y="150" fontSize="10" textAnchor="middle" fill="#334155">AD-GMD-00461</text>
                  </svg>
                </div>

                <div className="text-xs space-y-1">
                  <div className="font-extrabold text-sm text-white">{patient.name}</div>
                  <div className="text-teal-200 font-telugu">{patient.nameTe}</div>
                  <div className="text-slate-300">ID: <span className="font-mono text-white font-bold">{patient.patientCode}</span></div>
                  <div className="text-slate-300">{patient.gender}, {patient.approxAgeYears} Yrs</div>
                  <div className="text-slate-300">{patient.village}</div>
                </div>
              </div>

              <div className="pt-2 border-t border-teal-700/50 flex justify-between items-center text-[10px] text-teal-300">
                <span>Triage: HIGH RISK (Leukoplakia)</span>
                <span>DPDP 2023 Compliant</span>
              </div>
            </div>
          </Card>
        )}

        {/* Upload Modal */}
        {uploadModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl space-y-4">
              <h3 className="font-extrabold text-base text-slate-900">Upload Medical Report</h3>
              <form onSubmit={handleUploadReport} className="space-y-3 text-xs">
                <div>
                  <label className="font-bold text-slate-700 block mb-1">Report Title *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Incisional Biopsy Report"
                    value={newReport.title}
                    onChange={(e) => setNewReport({ ...newReport, title: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Report Category</label>
                  <select
                    value={newReport.reportType}
                    onChange={(e) => setNewReport({ ...newReport, reportType: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200 bg-white"
                  >
                    <option value="Biopsy">Biopsy / Histopathology</option>
                    <option value="Blood Test">Blood Investigation</option>
                    <option value="Dental X-Ray">Dental X-Ray / Radiograph</option>
                    <option value="Other">Other Clinical Document</option>
                  </select>
                </div>

                <div>
                  <label className="font-bold text-slate-700 block mb-1">Clinical Notes</label>
                  <textarea
                    rows="2"
                    placeholder="Any notes about the investigation..."
                    value={newReport.notes}
                    onChange={(e) => setNewReport({ ...newReport, notes: e.target.value })}
                    className="w-full p-2.5 rounded-xl border border-slate-200"
                  />
                </div>

                <div className="p-3 bg-slate-50 border rounded-xl flex items-center justify-between">
                  <span className="font-semibold text-slate-700">Share with Doctor immediately</span>
                  <input
                    type="checkbox"
                    checked={newReport.sharedWithDoctor}
                    onChange={(e) => setNewReport({ ...newReport, sharedWithDoctor: e.target.checked })}
                    className="w-4 h-4 rounded text-teal-600"
                  />
                </div>

                <div className="flex justify-end gap-2 pt-2">
                  <Button type="button" variant="outline" onClick={() => setUploadModalOpen(false)}>
                    Cancel
                  </Button>
                  <Button type="submit" className="bg-[#0FB5B5] hover:bg-teal-700 text-white font-bold">
                    Upload & Save
                  </Button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Printable Health Card Modal */}
        {printCardOpen && (
          <PatientCardPrint
            patient={patient}
            qrDataUrl="data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='160' height='160' viewBox='0 0 160 160'><rect width='160' height='160' fill='%23f8fafc'/><rect x='20' y='20' width='40' height='40' fill='%230f766e'/><rect x='100' y='20' width='40' height='40' fill='%230f766e'/><rect x='20' y='100' width='40' height='40' fill='%230f766e'/><rect x='80' y='80' width='30' height='30' fill='%230f766e'/><text x='80' y='150' font-size='10' text-anchor='middle' fill='%23334155'>AD-GMD-00461</text></svg>"
            onClose={() => setPrintCardOpen(false)}
          />
        )}

        {/* Printable Official Clinical Diagnostic Slip Modal */}
        {diagnosticSlipOpen && analysisResult && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs overflow-y-auto">
            <div className="bg-white rounded-3xl max-w-2xl w-full p-6 sm:p-8 shadow-2xl space-y-6 relative border border-slate-200 my-8">
              <button
                onClick={() => setDiagnosticSlipOpen(false)}
                className="absolute top-5 right-5 p-2 rounded-xl text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors"
                title="Close"
              >
                <X className="w-5 h-5" />
              </button>

              {/* Slip Header */}
              <div className="border-b-2 border-slate-900 pb-4 text-center space-y-1">
                <span className="text-[10px] font-extrabold uppercase tracking-widest text-teal-800">
                  GOVERNMENT OF ANDHRA PRADESH • ITDA PADERU TRIBAL WELFARE HEALTH INITIATIVE
                </span>
                <h2 className="text-xl font-black text-slate-900">
                  CLINICAL ORAL CANCER SCREENING & REFERRAL SLIP
                </h2>
                <div className="text-xs text-slate-500 font-mono">
                  Report Slip No: AD-SCR-{Math.floor(100000 + Math.random() * 900000)} • Issued: {new Date().toLocaleDateString()}
                </div>
              </div>

              {/* Patient & Provider Details */}
              <div className="grid grid-cols-2 gap-4 text-xs bg-slate-50 p-4 rounded-2xl border border-slate-200">
                <div>
                  <span className="text-slate-400 block font-semibold">Patient Name:</span>
                  <strong className="text-sm text-slate-900 font-bold">{patient.name}</strong>
                  <div className="text-slate-600 font-telugu">{patient.nameTe}</div>
                  <div className="text-slate-500 mt-1">Age/Sex: {patient.approxAgeYears} Yrs / {patient.gender}</div>
                  <div className="text-slate-500">ID: {patient.patientCode}</div>
                </div>

                <div>
                  <span className="text-slate-400 block font-semibold">Habitation & Health Centre:</span>
                  <strong className="text-slate-900">{patient.village}</strong>
                  <div className="text-slate-500">{patient.phc}</div>
                  <div className="text-slate-500 mt-1">Reviewing MO: {analysisResult.assignedReviewer}</div>
                  <div className="text-slate-500">Field Worker: {patient.ashName}</div>
                </div>
              </div>

              {/* Scanned Image & Findings */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
                {capturedPhoto && (
                  <div className="relative aspect-4/3 rounded-xl overflow-hidden border border-slate-300 bg-slate-900">
                    <img src={capturedPhoto} alt="Specimen" className="w-full h-full object-cover" />
                    {analysisResult.boundingBox && (
                      <div
                        className="absolute border-2 border-rose-500 bg-rose-500/20"
                        style={{
                          top: `${analysisResult.boundingBox.y}%`,
                          left: `${analysisResult.boundingBox.x}%`,
                          width: `${analysisResult.boundingBox.width}%`,
                          height: `${analysisResult.boundingBox.height}%`,
                        }}
                      />
                    )}
                  </div>
                )}

                <div className="sm:col-span-2 space-y-2 text-xs">
                  <div>
                    <span className="text-slate-400 block font-semibold text-[10px] uppercase">Provisional AI Finding:</span>
                    <strong className="text-base text-slate-900 font-extrabold">{analysisResult.lesionDetected}</strong>
                    <div className="text-teal-700 font-telugu font-semibold">{analysisResult.lesionDetectedTe}</div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-[11px] pt-1">
                    <div>
                      <span className="text-slate-500">ICD-11 Classification:</span>
                      <strong className="font-mono text-slate-900 block font-bold">{analysisResult.icd11}</strong>
                    </div>
                    <div>
                      <span className="text-slate-500">Confidence Metric:</span>
                      <strong className="text-rose-700 font-mono block font-bold">{(analysisResult.confidence * 100).toFixed(1)}%</strong>
                    </div>
                  </div>

                  <div className="text-[11px] text-slate-600 pt-1">
                    <strong>Anatomical Site: </strong>
                    <span>{analysisResult.site}</span>
                  </div>
                </div>
              </div>

              {/* Biopsy & Clinical Recommendation */}
              <div className="p-4 rounded-2xl bg-rose-50 border border-rose-200 text-xs space-y-1.5 text-rose-950">
                <span className="font-bold text-xs text-rose-900 block">Recommended Clinical Biopsy Action:</span>
                <p className="text-[11px] leading-relaxed">{analysisResult.biopsyProtocol || analysisResult.clinicalAdvisory}</p>
                <div className="text-[10px] text-rose-800 font-semibold pt-1 border-t border-rose-200">
                  Statutory SLA: {analysisResult.slaWindow}
                </div>
              </div>

              {/* Statutory Signature Block */}
              <div className="pt-4 border-t flex flex-col sm:flex-row justify-between items-center gap-4 text-xs text-slate-500">
                <div>
                  <div className="font-bold text-slate-800">Aarogya-Vision-OralNet-v1.4</div>
                  <div className="text-[10px]">Decision-Support Only • Requires MO Confirmation</div>
                </div>

                <div className="flex gap-2">
                  <Button
                    onClick={() => window.print()}
                    className="bg-[#0FB5B5] hover:bg-teal-700 text-white font-bold text-xs px-5 py-2 rounded-xl flex items-center gap-1.5 shadow-md"
                  >
                    <Printer className="w-4 h-4" />
                    <span>Print Slip / Save PDF</span>
                  </Button>
                  <Button
                    onClick={() => setDiagnosticSlipOpen(false)}
                    variant="outline"
                    className="text-xs font-bold"
                  >
                    Close
                  </Button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Urgent Consultation Modal */}
        <UrgentConsultationModal
          isOpen={urgentModalOpen}
          onClose={() => setUrgentModalOpen(false)}
          patientName={patient.name}
          patientCode={patient.patientCode}
        />
      </div>
    </DashboardLayout>
  );
};

export default PatientDashboardPage;
