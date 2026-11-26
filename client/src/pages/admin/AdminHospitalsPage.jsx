import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Building2,
  Users,
  Shield,
  Plus,
  CheckCircle2,
  AlertTriangle,
  Key,
  MapPin,
  Phone,
  Power,
  ExternalLink,
  ArrowRight,
  Search,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import Badge from '../../components/common/Badge.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import { useToast } from '../../components/common/Toast.jsx';

export const AdminHospitalsPage = () => {
  const { addToast } = useToast();
  const navigate = useNavigate();

  const [hospitals, setHospitals] = useState([
    {
      id: 'HOSP-KGH-001',
      name: 'King George Hospital (KGH) Regional Cancer Centre',
      type: 'Tertiary Regional Cancer Centre',
      mandal: 'Maharanipeta, Visakhapatnam',
      managerName: 'Sri K. Narayana Murthy',
      managerEmail: 'manager.kgh@aarogya.gov.in',
      phone: '+91 891 2564891',
      doctorsCount: 4,
      status: 'Active',
    },
    {
      id: 'HOSP-AH-002',
      name: 'District Area Hospital Paderu',
      type: 'Secondary Area Hospital',
      mandal: 'Paderu Agency Hub',
      managerName: 'Smt. M. Sridevi',
      managerEmail: 'manager.paderu@aarogya.gov.in',
      phone: '+91 8935 250122',
      doctorsCount: 3,
      status: 'Active',
    },
    {
      id: 'HOSP-PHC-003',
      name: 'Primary Health Centre G. Madugula',
      type: 'Primary Health Centre (PHC)',
      mandal: 'G. Madugula Mandal',
      managerName: 'Dr. K. Srinivas (Officer-in-charge)',
      managerEmail: 'mo.gmadugula@aarogya.gov.in',
      phone: '+91 8935 274100',
      doctorsCount: 2,
      status: 'Active',
    },
    {
      id: 'HOSP-CHC-004',
      name: 'Community Health Centre Chintapalli',
      type: 'Community Health Centre (CHC)',
      mandal: 'Chintapalli Mandal',
      managerName: 'Dr. B. Dharma Rao',
      managerEmail: 'manager.chintapalli@aarogya.gov.in',
      phone: '+91 8935 244200',
      doctorsCount: 2,
      status: 'Active',
    },
    {
      id: 'HOSP-PHC-005',
      name: 'Primary Health Centre Araku Valley',
      type: 'Primary Health Centre (PHC)',
      mandal: 'Araku Valley Mandal',
      managerName: 'Sri P. Somaraju',
      managerEmail: 'manager.araku@aarogya.gov.in',
      phone: '+91 8936 249300',
      doctorsCount: 2,
      status: 'Active',
    },
  ]);

  const [isRegisterModalOpen, setIsRegisterModalOpen] = useState(false);
  const [newHospitalForm, setNewHospitalForm] = useState({
    name: '',
    type: 'Community Health Centre (CHC)',
    mandal: '',
    phone: '',
    managerName: '',
    managerEmail: '',
  });

  const [newHospitalSlip, setNewHospitalSlip] = useState(null);

  const handleToggleStatus = (id) => {
    setHospitals((prev) =>
      prev.map((h) =>
        h.id === id ? { ...h, status: h.status === 'Active' ? 'Deactivated' : 'Active' } : h
      )
    );
    addToast('Hospital operational status updated.', 'info');
  };

  const handleRegisterHospital = (e) => {
    e.preventDefault();
    const newId = `HOSP-2026-00${hospitals.length + 1}`;
    const initialPassword = 'Pass@' + Math.floor(10000 + Math.random() * 90000);

    const newHosp = {
      id: newId,
      name: newHospitalForm.name,
      type: newHospitalForm.type,
      mandal: newHospitalForm.mandal,
      managerName: newHospitalForm.managerName,
      managerEmail: newHospitalForm.managerEmail,
      phone: newHospitalForm.phone,
      doctorsCount: 0,
      status: 'Active',
    };

    setHospitals([...hospitals, newHosp]);
    setIsRegisterModalOpen(false);

    setNewHospitalSlip({
      hospitalId: newId,
      hospitalName: newHosp.name,
      managerName: newHosp.managerName,
      managerEmail: newHosp.managerEmail,
      initialPassword,
    });

    addToast(`Hospital ${newHosp.name} registered and Manager account provisioned!`, 'success');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <DisclaimerBanner variant="demo" />

      {/* Admin Hospital Header */}
      <div className="bg-gradient-to-r from-slate-900 to-indigo-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-3">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 text-xs font-bold border border-indigo-500/30">
            <Shield className="w-4 h-4 text-indigo-400" />
            <span>PLATFORM ADMINISTRATOR CONSOLE • ఆసుపత్రుల నిర్వహణ (Section 2.1)</span>
          </div>

          <h1 className="text-2xl sm:text-3xl font-black tracking-tight">
            Hospital Registration & Manager Provisioning
          </h1>

          <p className="text-xs sm:text-sm text-slate-300 max-w-2xl">
            Only the Platform Administrator can create hospitals, issue initial Hospital Manager credentials, and toggle institutional activation status across ITDA Paderu and regional tertiary centers.
          </p>
        </div>

        <Button
          variant="primary"
          size="md"
          onClick={() => setIsRegisterModalOpen(true)}
          className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs flex items-center gap-2"
        >
          <Plus className="w-4 h-4" />
          <span>Register New Hospital</span>
        </Button>
      </div>

      {/* Platform Totals */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        <Card className="p-5 border-slate-200">
          <div className="text-2xl font-black text-slate-900">{hospitals.length}</div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5">Empaneled Hospitals</div>
        </Card>
        <Card className="p-5 border-slate-200">
          <div className="text-2xl font-black text-slate-900">{hospitals.length}</div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5">Hospital Managers</div>
        </Card>
        <Card className="p-5 border-slate-200">
          <div className="text-2xl font-black text-slate-900">18</div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5">Empaneled Specialists</div>
        </Card>
        <Card className="p-5 border-slate-200">
          <div className="text-2xl font-black text-slate-900">462</div>
          <div className="text-xs font-semibold text-slate-500 mt-0.5">Total Oral Screenings</div>
        </Card>
      </div>

      {/* Hospitals Table */}
      <Card className="p-6 space-y-4 border-slate-200">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-slate-100">
          <h2 className="text-base font-extrabold text-slate-900 flex items-center gap-2">
            <Building2 className="w-5 h-5 text-indigo-600" />
            <span>Registered Institutional Network</span>
          </h2>
          <span className="text-xs text-slate-500">
            {hospitals.filter((h) => h.status === 'Active').length} of {hospitals.length} Active
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase font-bold text-[10px] tracking-wider border-y border-slate-200">
              <tr>
                <th className="py-3 px-3">Hospital & ID</th>
                <th className="py-3 px-3">Type & Location</th>
                <th className="py-3 px-3">Assigned Hospital Manager</th>
                <th className="py-3 px-3">Doctors</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Admin Controls</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700 font-medium">
              {hospitals.map((hosp) => (
                <tr key={hosp.id} className="hover:bg-slate-50 transition-colors">
                  <td className="py-3.5 px-3">
                    <div className="font-bold text-slate-900 text-xs">{hosp.name}</div>
                    <div className="font-mono text-[11px] text-indigo-600">{hosp.id}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="font-semibold text-slate-800">{hosp.type}</div>
                    <div className="text-[11px] text-slate-500">{hosp.mandal}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <div className="text-slate-900 font-semibold">{hosp.managerName}</div>
                    <div className="text-[11px] text-slate-500 font-mono">{hosp.managerEmail}</div>
                  </td>
                  <td className="py-3.5 px-3">
                    <span className="font-bold text-slate-800">{hosp.doctorsCount} Specialists</span>
                  </td>
                  <td className="py-3.5 px-3">
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        hosp.status === 'Active'
                          ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                          : 'bg-slate-200 text-slate-700 border border-slate-300'
                      }`}
                    >
                      ● {hosp.status}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-right space-x-2">
                    <Link
                      to="/hospital-manager"
                      className="text-indigo-600 hover:underline font-bold text-xs"
                    >
                      Manage
                    </Link>
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(hosp.id)}
                      className="text-[11px] text-slate-500 hover:text-red-600 underline font-semibold ml-2"
                    >
                      {hosp.status === 'Active' ? 'Deactivate' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {/* REGISTER HOSPITAL MODAL */}
      {isRegisterModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-4 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100">
              <h3 className="font-black text-lg text-slate-900 flex items-center gap-2">
                <Building2 className="w-5 h-5 text-indigo-600" />
                <span>Register New Hospital Record</span>
              </h3>
              <button
                type="button"
                onClick={() => setIsRegisterModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleRegisterHospital} className="space-y-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Hospital / Facility Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Sub-District Hospital Munchingput"
                  value={newHospitalForm.name}
                  onChange={(e) => setNewHospitalForm({ ...newHospitalForm, name: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Facility Level / Type</label>
                  <select
                    value={newHospitalForm.type}
                    onChange={(e) => setNewHospitalForm({ ...newHospitalForm, type: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                  >
                    <option value="Primary Health Centre (PHC)">Primary Health Centre (PHC)</option>
                    <option value="Community Health Centre (CHC)">Community Health Centre (CHC)</option>
                    <option value="Area Hospital">Area Hospital</option>
                    <option value="District Hospital">District Hospital</option>
                    <option value="Tertiary Regional Cancer Centre">Tertiary Regional Cancer Centre</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Mandal / Region</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Munchingput Mandal"
                    value={newHospitalForm.mandal}
                    onChange={(e) => setNewHospitalForm({ ...newHospitalForm, mandal: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Manager Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Sri V. Prakash"
                    value={newHospitalForm.managerName}
                    onChange={(e) => setNewHospitalForm({ ...newHospitalForm, managerName: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Manager Official Email</label>
                  <input
                    type="email"
                    required
                    placeholder="manager.munchingput@aarogya.gov.in"
                    value={newHospitalForm.managerEmail}
                    onChange={(e) => setNewHospitalForm({ ...newHospitalForm, managerEmail: e.target.value })}
                    className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block font-bold text-slate-700 mb-1">Hospital Contact Phone</label>
                <input
                  type="tel"
                  required
                  placeholder="+91 8935 290123"
                  value={newHospitalForm.phone}
                  onChange={(e) => setNewHospitalForm({ ...newHospitalForm, phone: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl border border-slate-300 text-xs focus:ring-2 focus:ring-indigo-600 focus:outline-none"
                />
              </div>

              <div className="pt-2 flex items-center justify-end gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsRegisterModalOpen(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  variant="primary"
                  size="sm"
                  className="bg-indigo-600 hover:bg-indigo-700 text-white font-bold"
                >
                  Create Hospital & Issue Credentials
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CREDENTIAL SLIP MODAL */}
      {newHospitalSlip && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl max-w-md w-full p-6 space-y-4 shadow-2xl border border-indigo-300 animate-in zoom-in-95 text-center">
            <div className="w-12 h-12 rounded-2xl bg-indigo-100 text-indigo-700 flex items-center justify-center mx-auto">
              <Key className="w-6 h-6" />
            </div>

            <h3 className="font-black text-lg text-slate-900">
              Hospital Registered & Manager Account Provisioned
            </h3>

            <p className="text-xs text-slate-600">
              Per Section 2.1 protocol, provide this Hospital ID and initial password securely to the hospital manager.
            </p>

            <div className="bg-slate-50 p-4 rounded-2xl border border-slate-200 text-left space-y-2 font-mono text-xs">
              <div>
                <span className="text-slate-500 block">Hospital ID:</span>
                <span className="font-bold text-slate-900 text-sm">{newHospitalSlip.hospitalId}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Hospital Name:</span>
                <span className="font-bold text-slate-800">{newHospitalSlip.hospitalName}</span>
              </div>
              <div>
                <span className="text-slate-500 block">Hospital Manager:</span>
                <span className="font-bold text-slate-900">{newHospitalSlip.managerName} ({newHospitalSlip.managerEmail})</span>
              </div>
              <div>
                <span className="text-slate-500 block">Initial Password:</span>
                <span className="font-bold text-indigo-700 text-sm bg-indigo-50 px-2 py-0.5 rounded border border-indigo-200">
                  {newHospitalSlip.initialPassword}
                </span>
              </div>
            </div>

            <Button
              type="button"
              variant="primary"
              size="md"
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-xs"
              onClick={() => setNewHospitalSlip(null)}
            >
              Close / Completed
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminHospitalsPage;
