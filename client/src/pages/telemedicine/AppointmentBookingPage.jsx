import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Calendar,
  Stethoscope,
  Building2,
  Clock,
  Shield,
  ArrowRight,
  User,
  CheckCircle2,
} from 'lucide-react';

import Card from '../../components/common/Card.jsx';
import Button from '../../components/common/Button.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import AppointmentBookingModal from '../../components/specialist/AppointmentBookingModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { MOCK_SPECIALIST, MOCK_SLOTS } from '../../api/telemedicineApi.js';

export const AppointmentBookingPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [isModalOpen, setIsModalOpen] = useState(true);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <DisclaimerBanner variant="clinical" />

      <div className="text-center space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-100 text-teal-800 text-xs font-bold uppercase tracking-wider">
          <Calendar className="w-3.5 h-3.5 text-teal-600" />
          <span>Tele-Oncology Appointment Service</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black text-slate-900">
          Book Specialist Consultation
        </h1>
        <p className="text-xs text-slate-500 max-w-md mx-auto">
          Schedule a direct video teleconsultation with King George Hospital (KGH) head & neck oncologists for secondary clinical evaluation.
        </p>
      </div>

      <AppointmentBookingModal
        isOpen={isModalOpen}
        onClose={() => navigate('/services')}
        onBookingSuccess={() => navigate('/services')}
        patient={{
          patientId: user?.id || 'pat-001',
          patientCode: 'AD-GMAD-2026-0042',
          name: user?.fullName || 'Korra Devudu',
        }}
        specialist={MOCK_SPECIALIST}
        initialSlots={MOCK_SLOTS}
      />
    </div>
  );
};

export default AppointmentBookingPage;
