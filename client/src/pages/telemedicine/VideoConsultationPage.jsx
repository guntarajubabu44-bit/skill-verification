import React, { useState, useEffect } from 'react';
import { useParams, useNavigate, useLocation } from 'react-router-dom';
import {
  ArrowLeft,
  Shield,
  Video,
  FileCheck2,
  Calendar,
  AlertTriangle,
  Lock,
} from 'lucide-react';

import Button from '../../components/common/Button.jsx';
import DisclaimerBanner from '../../components/common/DisclaimerBanner.jsx';
import DevicePreCheck from '../../components/telemedicine/DevicePreCheck.jsx';
import JitsiVideoRoom from '../../components/telemedicine/JitsiVideoRoom.jsx';
import PostCallOutcomeModal from '../../components/specialist/PostCallOutcomeModal.jsx';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../components/common/Toast.jsx';
import { telemedicineApi, MOCK_ASSIGNED_CASES } from '../../api/telemedicineApi.js';

export const VideoConsultationPage = ({
  // Test props to force specific states in tests
  initialStage = 'precheck', // 'precheck', 'in_call', 'outcome'
  mockError = null, // null | 'ROOM_EXPIRED' | 'VIDEO_ACCESS_DENIED'
}) => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const { addToast } = useToast();

  const appointmentId = id || 'apt-tele-001';

  // State Management
  const [stage, setStage] = useState(initialStage); // 'precheck' | 'in_call' | 'outcome'
  const [errorState, setErrorState] = useState(mockError);
  const [videoToken, setVideoToken] = useState(null);
  const [roomConfig, setRoomConfig] = useState({
    roomName: 'ad-tele-korra-0042',
    domain: 'meet.jit.si',
    recordingEnabled: false,
  });
  const [isLowBandwidthMode, setIsLowBandwidthMode] = useState(false);
  const [isOutcomeModalOpen, setIsOutcomeModalOpen] = useState(false);

  // Associated case data
  const caseData = MOCK_ASSIGNED_CASES.find((c) => c.appointmentId === appointmentId) || MOCK_ASSIGNED_CASES[0];

  // 1. Participant Authorization Guard
  const isAuthorizedParticipant = () => {
    if (!user) return true; // demo unauth
    if (user.role === 'admin' || user.role === 'specialist') return true;
    if (user.role === 'vhw' || user.role === 'mo' || user.role === 'patient') return true;
    return false;
  };

  // 2. Security Check: Never expose meeting tokens in shareable plain URLs
  useEffect(() => {
    // If URL has any token parameter, purge it immediately
    if (location.search.includes('token') || window.location.search.includes('token')) {
      navigate(`/specialist/consultation/${appointmentId}`, { replace: true });
    }
  }, [location, appointmentId, navigate]);

  // 3. Fetch backend-issued short-lived token on mount
  useEffect(() => {
    if (mockError) {
      setErrorState(mockError);
      return;
    }

    // Role check
    if (user && user.role === 'unauthorized_guest') {
      setErrorState('VIDEO_ACCESS_DENIED');
      return;
    }

    let isMounted = true;
    async function fetchToken() {
      try {
        const tokenRes = await telemedicineApi.getVideoToken(appointmentId);
        if (isMounted) {
          setVideoToken(tokenRes.roomToken);
          setRoomConfig({
            roomName: tokenRes.roomName || 'ad-tele-korra-0042',
            domain: tokenRes.domain || 'meet.jit.si',
            recordingEnabled: false,
          });
        }
      } catch (err) {
        if (!isMounted) return;
        if (err.response?.status === 403 || err.message?.includes('ROOM_EXPIRED')) {
          setErrorState('ROOM_EXPIRED');
        } else if (err.response?.status === 401 || err.message?.includes('VIDEO_ACCESS_DENIED')) {
          setErrorState('VIDEO_ACCESS_DENIED');
        } else {
          // Local fallback token for demo
          setVideoToken('jwt-short-lived-clinical-token-xyz');
        }
      }
    }

    fetchToken();
    return () => {
      isMounted = false;
    };
  }, [appointmentId, user, mockError]);

  // Handle proceed from PreCheck to Live Call
  const handleProceedToCall = ({ lowBandwidthMode }) => {
    setIsLowBandwidthMode(lowBandwidthMode);
    setStage('in_call');
  };

  // Handle End Call: Open Post-Call Outcome Modal
  const handleEndCall = () => {
    setStage('outcome');
    setIsOutcomeModalOpen(true);
  };

  const handleOutcomeSaved = async (outcomePayload) => {
    try {
      await telemedicineApi.recordOutcome(appointmentId, outcomePayload);
      addToast('Teleconsultation completed and clinical recommendation saved.', 'success');
      navigate('/specialist');
    } catch (e) {
      navigate('/specialist');
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pb-28">
      {/* Top Clinical Prototype Banner */}
      <DisclaimerBanner variant="clinical" />

      {/* Header Bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-slate-200 pb-4">
        <div className="flex items-center gap-3">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => {
              if (user?.role === 'patient') navigate('/patient/dashboard');
              else if (user?.role === 'mo' || user?.role === 'doctor') navigate('/doctor/dashboard');
              else if (user?.role === 'vhw') navigate('/vhw');
              else navigate('/specialist');
            }}
            leftIcon={<ArrowLeft className="w-4 h-4" />}
            className="min-h-[40px]"
          >
            {user?.role === 'patient'
              ? 'Patient Portal'
              : user?.role === 'mo' || user?.role === 'doctor'
              ? 'Doctor Dashboard'
              : 'Specialist Dashboard'}
          </Button>

          <div>
            <div className="flex items-center gap-2">
              <span className="font-mono text-xs font-bold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
                {caseData.patient?.patientCode}
              </span>
              <span className="text-xs text-slate-500 font-telugu">
                వీడియో టెలిమెడిసిన్ కన్సల్టేషన్
              </span>
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 mt-0.5">
              Tele-Oncology Consultation: {caseData.patient?.name}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-xl bg-slate-100 text-slate-700 text-xs font-mono font-bold">
            Appt: {caseData.appointmentCode}
          </span>
        </div>
      </div>

      {/* STAGE 1: DEVICE PRE-CHECK */}
      {stage === 'precheck' && (
        <DevicePreCheck
          onProceedToCall={handleProceedToCall}
          isDoctor={user?.role === 'specialist'}
          patientName={caseData.patient?.name}
        />
      )}

      {/* STAGE 2: LIVE JITSI VIDEO ROOM */}
      {(stage === 'in_call' || errorState) && (
        <JitsiVideoRoom
          roomToken={videoToken}
          roomName={roomConfig.roomName}
          domain={roomConfig.domain}
          isLowBandwidthDefault={isLowBandwidthMode}
          currentUser={user || { role: 'specialist', fullName: 'Dr. A. K. Rao' }}
          onEndCall={handleEndCall}
          errorState={errorState}
        />
      )}

      {/* STAGE 3: POST-CALL OUTCOME MODAL */}
      <PostCallOutcomeModal
        isOpen={isOutcomeModalOpen}
        onClose={() => {
          setIsOutcomeModalOpen(false);
          navigate('/specialist');
        }}
        onSubmitOutcome={handleOutcomeSaved}
        appointmentId={appointmentId}
        patientName={caseData.patient?.name}
        patientCode={caseData.patient?.patientCode}
        specialistName={user?.fullName || 'Dr. A. K. Rao, MS, MCh (Surgical Oncology)'}
      />
    </div>
  );
};

export default VideoConsultationPage;
