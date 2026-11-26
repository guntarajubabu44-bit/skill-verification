import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2,
  Users,
  Stethoscope,
  Calendar,
  Clock,
  CheckCircle2,
  AlertTriangle,
  Plus,
  ShieldCheck,
  FileCheck2,
  FileText,
  Key,
  Phone,
  Mail,
  MapPin,
  Search,
  Filter,
  UserCheck,
  Activity,
  ArrowRight,
  ExternalLink,
  Upload,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';

export const HospitalManagerDashboardPage = () => {
  const { t } = useTranslation();
  const { user } = useAuth();
  const { addToast } = useToast();
  const navigate = useNavigate();

  // Hospital Profile State
  const [hospital, setHospital] = useState({
    id: 'HOSP-KGH-001',
    name: 'King George Hospital (KGH) Regional Cancer Centre',
    type: 'Tertiary Regional Cancer Centre',
    address: 'Maharanipeta, Visakhapatnam, Andhra Pradesh - 530002',
    phone: '+91 891 2564891',
    emergencyPhone: '108 / 104',
    workingHours: '24/7 Emergency & Inpatient • OPD: Mon-Sat 08:30 AM - 04:30 PM',
    status: 'Active',
    facilities: [
      'Histopathology Lab',
      'Incisional Punch Biopsy',
      'Head & Neck Surgical Oncology',
      'Linear Accelerator Radiotherapy',
      'Telemedicine Tele-Suite',
      'ITDA Cold-Chain Specimen Receiving',
    ],
  });

  // Empaneled Doctors State
  const [doctors, setDoctors] = useState([
    {
      id: 'DOC-KGH-001',
      name: 'Dr. V. Ramana Rao',
      qualifications: 'MBBS, MS (ENT), MCh (Surgical Oncology)',
      regNumber: 'APMC/2006/28914',
      specialization: 'Head & Neck Surgical Oncology',
      experienceYears: 18,
      consultationFee: '₹0 (Free Govt Tribal Scheme)',
      availability: 'Mon, Wed, Fri (09:00 - 14:00)',
      phone: '+91 94401 23456',
      email: 'dr.ramanarao@kgh.org',
      verificationStatus: 'Verified',
      activeAppointments: 4,
    },
    {
      id: 'DOC-KGH-002',
      name: 'Dr. A. K. Rao',
      qualifications: 'MS, MCh (Head & Neck Oncology)',
      regNumber: 'APMC/2012/31904',
      specialization: 'Head & Neck Oncology & Reconstruction',
      experienceYears: 14,
      consultationFee: '₹0 (Free Govt Tribal Scheme)',
      availability: 'Tue, Thu, Sat (10:00 - 15:00)',
      phone: '+91 98480 34567',
      email: 'dr.akrao@kgh.org',
      verificationStatus: 'Verified',
      activeAppointments: 6,
    },
    {
      id: 'DOC-KGH-003',
      name: 'Dr. P. Arundhati',
      qualifications: 'BDS, MDS (Oral & Maxillofacial Pathology)',
      regNumber: 'APDC/2015/09421',
      specialization: 'Oral Pathology & Biopsy Diagnosis',
      experienceYears: 11,
      consultationFee: '₹0 (Free Govt Tribal Scheme)',
      availability: 'Mon-Sat (09:00 - 16:00)',
      phone: '+91 97012 45678',
      email: 'dr.arundhati@kgh.org',
      verificationStatus: 'Verified',
      activeAppointments: 2,
    },
  ]);

  // Urgent / Emergency Consultations Queue
  const [urgentRequests, setUrgentRequests] = useState([
    {
      id: 'URG-2026-081',
      patientName: 'Korra Devudu (46M)',
      patientCode: 'AD-GMD-00461',
      village: 'Nurmati, G. Madugula',
      reason: 'Rapidly spreading leukoplakic lesion with bleeding and acute chewing pain',
      requestedAt: '30 mins ago',
      status: 'Action Required',
      assignedDoctor: 'Dr. A. K. Rao',
    },
    {
      id: 'URG-2026-082',
      patientName: 'Pangi Somamma (52F)',
      patientCode: 'AD-GMD-00462',
      village: 'Solabham, Paderu',
      reason: 'Deep buccal ulcer (>4 weeks) with trismus (restricted mouth opening 18mm)',
      requestedAt: '2 hours ago',
      status: 'Scheduled',
      assignedDoctor: 'Dr. V. Ramana Rao',
    },
  ]);

  // Modal States
  const [isAddDoctorOpen, setIsAddDoctorOpen] = useState(false);
  const [newDoctorForm, setNewDoctorForm] = useState({
    name: '',
    qualifications: '',
    regNumber: '',
    specialization: 'Head & Neck Surgical Oncology',
    experienceYears: '',
    phone: '',
    email: '',
    availability: 'Mon-Fri (09:00 - 13:00)',
    consultationFee: '₹0 (Free Govt Tribal Scheme)',
  });
  const [newCredentialsModal, setNewCredentialsModal] = useState(null);

  const handleAddDoctor = (e) => {
    e.preventDefault();
    const generatedId = `DOC-KGH-00${doctors.length + 1}`;
    const initialPassword = 'Pass@' + Math.floor(10000 + Math.random() * 90000);

    const createdDoctor = {
      id: generatedId,
      name: newDoctorForm.name,
      qualifications: newDoctorForm.qualifications,
      regNumber: newDoctorForm.regNumber,
      specialization: newDoctorForm.specialization,
      experienceYears: Number(newDoctorForm.experienceYears) || 5,
      consultationFee: newDoctorForm.consultationFee,
      availability: newDoctorForm.availability,
      phone: newDoctorForm.phone,
      email: newDoctorForm.email,
      verificationStatus: 'Verified',
      activeAppointments: 0,
    };

    setDoctors([...doctors, createdDoctor]);
    setIsAddDoctorOpen(false);

    // Show credential generation card
    setNewCredentialsModal({
      id: generatedId,
      name: createdDoctor.name,
      email: createdDoctor.email,
      initialPassword,
    });

    addToast(`Doctor ${createdDoctor.name} successfully empaneled!`, 'success');
  };

  const handleAcceptUrgent = (id) => {
    setUrgentRequests((prev) =>
      prev.map((r) => (r.id === id ? { ...r, status: 'Confirmed & Video Room Opened' } : r))
    );
    addToast('Urgent consultation accepted. Priority video slot allocated.', 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Disclaimer */}
      <DisclaimerBanner variant="demo" />

      {/* Top Hospital Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-teal-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/20 text-teal-300 text-xs font-bold border border-teal-500/30">
            <Building2 className="w-4 h-4 text-teal-400" />
            <span>HOSPITAL OPERATIONS MANAGEMENT • ఆసుపత్రి నిర్వహణ</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">
            {hospital.name}
          </h1>

          <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-xs sm:text-sm text-slate-300">
            <span className="flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-teal-400" />
              {hospital.address}
            </span>
            <span>•</span>
            <span className="font-mono bg-slate-800 px-2 py-0.5 rounded text-teal-300 text-xs font-bold">
              ID: {hospital.id}
            </span>
            <span>•</span>
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Operational Status: {hospital.status}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            size="md"
            onClick={() => setIsAddDoctorOpen(true)}
            className="bg-brand-teal hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-2"
          >
            <Plus className="w-4 h-4" />
            <span>Empanel New Doctor</span>
          </Button>

          <Link to="/doctors">
            <Button
              variant="outline"
              size="md"
              className="bg-white/10 hover:bg-white/20 text-white border-white/20 text-xs flex items-center gap-2"
            >
              <ExternalLink className="w-4 h-4" />
              <span>Public Directory</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Hospital Metrics Cockpit */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-teal-50 text-brand-teal flex items-center justify-center">
              <Stethoscope className="w-5 h-5" />
            </div>
            <Badge variant="teal">Active</Badge>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900">{doctors.length}</div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">Empaneled Specialists</div>
          </div>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Users className="w-5 h-5" />
            </div>
            <Badge variant="blue">Weekly</Badge>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900">142</div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">Tribal Patient Footfall</div>
          </div>
        </Card>

        <Card className="p-5 border-slate-200">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Calendar className="w-5 h-5" />
            </div>
            <Badge variant="success">Confirmed</Badge>
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-slate-900">14</div>
            <div className="text-xs font-semibold text-slate-500 mt-0.5">Scheduled Consultations</div>
          </div>
        </Card>

        <Card className="p-5 border-amber-300 bg-amber-50/50">
          <div className="flex items-center justify-between">
            <div className="w-10 h-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center">
              <AlertTriangle className="w-5 h-5" />
            </div>
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500 animate-ping" />
          </div>
          <div className="mt-4">
            <div className="text-2xl font-black text-amber-900">{urgentRequests.length}</div>
            <div className="text-xs font-semibold text-amber-800 mt-0.5">Urgent Triage Cases</div>
          </div>
        </Card>
      </div>

      {/* SECTION 1: URGENT & EMERGENCY CONSULTATION TRIAGE */}
      <Card className="p-6 space-y-4 border-amber-200 bg-gradient-to-r from-amber-50/70 via-white to-amber-50/30">
        <div className="flex items-center justify-between pb-3 border-b border-amber-200">
          <div className="flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-600" />
            <h2 className="text-base font-extrabold text-slate-900">
              Urgent & Emergency Consultation Requests (Section 5.2 Protocol)
            </h2>
          </div>
          <span className="text-xs font-bold text-amber-800 bg-amber-100 px-2.5 py-0.5 rounded-full">
            Prompt Evaluation Priority
          </span>
        </div>

        <div className="space-y-3">
          {urgentRequests.map((req) => (
            <div
              key={req.id}
              className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="font-bold text-sm text-slate-900">{req.patientName}</span>
                  <span className="font-mono text-xs text-slate-500 bg-slate-100 px-2 py-0.5 rounded">
                    {req.patientCode}
                  </span>
                  <span className="text-xs text-slate-500">• {req.village}</span>
                </div>
                <p className="text-xs text-amber-900 font-medium">
                  <strong>Clinical Reason:</strong> {req.reason}
                </p>
                <div className="text-[11px] text-slate-500 flex items-center gap-3">
                  <span>Requested: {req.requestedAt}</span>
                  <span>•</span>
                  <span>Assigned: {req.assignedDoctor}</span>
                </div>
              </div>

              <div className="flex items-center gap-2">
                {req.status === 'Action Required' ? (
                  <Button
                    variant="primary"
                    size="sm"
                    onClick={() => handleAcceptUrgent(req.id)}
                    className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs"
                  >
                    Accept & Allocate Slot
                  </Button>
                ) : (
                  <Link to="/telemedicine/consultations/apt-001">
                    <Button
                      variant="outline"
                      size="sm"
                      className="border-emerald-500 text-emerald-700 hover:bg-emerald-50 text-xs font-bold flex items-center gap-1.5"
                    >
                      <span>Launch Video Room</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Button>
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* SECTION 2: DOCTOR MANAGEMENT & VERIFICATION */}
      <Card className="p-6 space-y-5 border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <div>
            <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
              <Stethoscope className="w-5 h-5 text-brand-teal" />
              <span>Hospital Medical Staff & Doctor Verification (Section 2.2)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Manage doctor qualifications, APMC medical council registration, credential delivery, and schedule availability.
            </p>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={() => setIsAddDoctorOpen(true)}
            leftIcon={<Plus className="w-4 h-4" />}
            className="text-xs font-bold"
          >
            Add Doctor
          </Button>
        </div>

        {/* Doctor Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-y border-slate-200">
              <tr>
                <th className="py-3 px-3">Doctor Name & ID</th>
                <th className="py-3 px-3">Qualifications & APMC Reg</th>
                <th className="py-3 px-3">Specialization & Exp</th>
                <th className="py-3 px-3">Weekly Schedule</th>
                <th className="py-3 px-3">Verification</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
              {doctors.map((doc) => (
                <tr key={doc.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-slate-900 text-xs">{doc.name}</div>
                    <div className="font-mono text-[11px] text-teal-700">{doc.id}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div>{doc.qualifications}</div>
                    <div className="text-[11px] text-slate-500 font-mono">Reg: {doc.regNumber}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="font-semibold text-slate-800">{doc.specialization}</div>
                    <div className="text-[11px] text-slate-500">{doc.experienceYears} Years Exp</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="text-slate-800">{doc.availability}</div>
                    <div className="text-[11px] text-emerald-600 font-semibold">{doc.consultationFee}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 border border-emerald-300">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      <span>{doc.verificationStatus}</span>
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right">
                    <Link
                      to={`/doctors/${doc.id}`}
                      className="text-brand-teal hover:underline font-bold text-xs inline-flex items-center gap-1"
                    >
                      <span>Profile</span>
                      <ArrowRight className="w-3 h-3" />
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* SECTION 3: HOSPITAL PROFILE & OPERATIONAL FACILITIES */}
      <Card className="p-6 space-y-4 border-slate-200">
        <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
          <Building2 className="w-5 h-5 text-brand-teal" />
          <span>Operational Facilities & Clinical Services</span>
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
          <div className="bg-slate-50 p-4 rounded-xl space-y-2 border border-slate-100">
            <span className="font-bold text-slate-800 block text-sm">Emergency & Inpatient Coverage</span>
            <p className="text-slate-600">{hospital.workingHours}</p>
            <p className="text-slate-500">Contact Desk: {hospital.phone} • Emergency Helpline: {hospital.emergencyPhone}</p>
          </div>

          <div className="bg-slate-50 p-4 rounded-xl space-y-2 border border-slate-100">
            <span className="font-bold text-slate-800 block text-sm">Active Specialized Facilities</span>
            <div className="flex flex-wrap gap-1.5">
              {hospital.facilities.map((fac, idx) => (
                <span
                  key={idx}
                  className="px-2.5 py-1 rounded-lg bg-teal-50 text-brand-teal border border-teal-200 font-semibold text-[11px]"
                >
                  ✓ {fac}
                </span>
              ))}
            </div>
          </div>
        </div>
      </Card>

      {/* MODAL 1: ADD NEW DOCTOR */}
      {isAddDoctorOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-5 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-lg text-slate-900 flex items-center gap-2">
                <Stethoscope className="w-5 h-5 text-brand-teal" />
                <span>Empanel New Specialist Doctor</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsAddDoctorOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleAddDoctor} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Doctor Full Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Dr. K. Srinivas"
                  value={newDoctorForm.name}
                  onChange={(e) => setNewDoctorForm({ ...newDoctorForm, name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Qualifications</label>
                  <input
                    type="text"
                    required
                    placeholder="MBBS, MS, MCh"
                    value={newDoctorForm.qualifications}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, qualifications: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">APMC Registration No.</label>
                  <input
                    type="text"
                    required
                    placeholder="APMC/2018/48901"
                    value={newDoctorForm.regNumber}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, regNumber: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Specialization</label>
                  <select
                    value={newDoctorForm.specialization}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, specialization: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
                  >
                    <option value="Head & Neck Surgical Oncology">Head & Neck Surgical Oncology</option>
                    <option value="Oral & Maxillofacial Pathology">Oral & Maxillofacial Pathology</option>
                    <option value="Radiation Oncology">Radiation Oncology</option>
                    <option value="General Dentistry & Oral Medicine">General Dentistry & Oral Medicine</option>
                    <option value="PHC Medical Officer">PHC Medical Officer</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Experience (Years)</label>
                  <input
                    type="number"
                    min="1"
                    max="50"
                    required
                    placeholder="10"
                    value={newDoctorForm.experienceYears}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, experienceYears: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Official Email Address</label>
                  <input
                    type="email"
                    required
                    placeholder="doctor.name@kgh.org"
                    value={newDoctorForm.email}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, email: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mobile Contact</label>
                  <input
                    type="tel"
                    required
                    placeholder="+91 98480 12345"
                    value={newDoctorForm.phone}
                    onChange={(e) => setNewDoctorForm({ ...newDoctorForm, phone: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Weekly Consultation Timetable</label>
                <input
                  type="text"
                  required
                  placeholder="Mon, Wed, Fri (09:00 - 13:00)"
                  value={newDoctorForm.availability}
                  onChange={(e) => setNewDoctorForm({ ...newDoctorForm, availability: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-brand-teal focus:outline-none"
                />
              </div>

              {/* Document verification file upload simulation */}
              <div className="p-3 bg-slate-50 border border-dashed border-slate-300 rounded-xl space-y-1">
                <span className="font-bold text-slate-700 block flex items-center gap-1.5">
                  <Upload className="w-3.5 h-3.5 text-brand-teal" />
                  <span>Medical Degree & APMC Registration Certificate Proof</span>
                </span>
                <p className="text-[11px] text-slate-500">
                  Upload PDF or scanned copy for verification before account activation.
                </p>
                <div className="text-[11px] text-emerald-700 font-bold">
                  ✓ Document verified: APMC_Council_Certificate_2026.pdf (Simulated)
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsAddDoctorOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="bg-brand-teal hover:bg-teal-700 text-white font-bold"
                >
                  Confirm & Generate Credentials
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: CREDENTIAL GENERATION SLIP */}
      {newCredentialsModal && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-teal-300 animate-in zoom-in-95 text-center">
            <div className="w-12 h-12 rounded-2xl bg-teal-100 text-brand-teal flex items-center justify-center mx-auto">
              <Key className="w-6 h-6" />
            </div>

            <h3 className="font-black text-lg text-slate-900">
              Doctor Account & Credentials Created
            </h3>

            <p className="text-xs text-slate-600">
              Securely provide these initial credentials to the doctor. They will be required to change the password upon first clinical sign-in.
            </p>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-2 font-mono text-xs">
              <div>
                <span className="text-slate-500 block">Doctor ID:</span>
                <span className="font-bold text-slate-900 text-sm">{newCredentialsModal.id}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Login Email:</span>
                <span className="font-bold text-slate-900">{newCredentialsModal.email}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Initial Temporary Password:</span>
                <span className="font-bold text-brand-teal text-sm bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                  {newCredentialsModal.initialPassword}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="md"
              className="w-full bg-brand-teal hover:bg-teal-700 text-white font-bold text-xs"
              onClick={() => setNewCredentialsModal(null)}
            >
              Done / Close Credential Slip
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HospitalManagerDashboardPage;
