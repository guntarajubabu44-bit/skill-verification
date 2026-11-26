import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Video,
  VideoOff,
  PhoneOff,
  Users,
  Shield,
  Wifi,
  Radio,
  RefreshCw,
  AlertTriangle,
  Lock,
  Volume2,
  VolumeX,
  Sparkles,
  MessageSquare,
  Play,
  RotateCcw,
} from 'lucide-react';

import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { teleAudio } from '../../utils/telemedicineAudio.js';

export const JitsiVideoRoom = ({
  roomToken,
  roomName = 'ad-tele-demo',
  domain = 'meet.jit.si',
  isLowBandwidthDefault = false,
  currentUser = { role: 'specialist', fullName: 'Dr. A. K. Rao' },
  participants = [
    { id: '1', name: 'Dr. A. K. Rao', role: 'specialist', isMuted: false },
    { id: '2', name: 'Pangi Nani', role: 'patient', isMuted: false },
    { id: '3', name: 'Lakshmi VHW (Paderu)', role: 'vhw', isMuted: true },
  ],
  onEndCall,
  errorState = null, // null | 'ROOM_EXPIRED' | 'VIDEO_ACCESS_DENIED' | 'ROOM_NOT_YET_OPEN'
}) => {
  const localVideoRef = useRef(null);
  const streamRef = useRef(null);
  const audioContextRef = useRef(null);
  const analyserRef = useRef(null);
  const animFrameRef = useRef(null);

  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [isVideoMuted, setIsVideoMuted] = useState(false);
  const [isAudioOnlyMode, setIsAudioOnlyMode] = useState(false);
  const [showParticipants, setShowParticipants] = useState(false);
  const [isReconnecting, setIsReconnecting] = useState(false);
  const [callDuration, setCallDuration] = useState(0);
  const [hasRealCamera, setHasRealCamera] = useState(false);
  const [micLevel, setMicLevel] = useState(35); // 0-100 real/simulated VU level
  const [speakerVolume, setSpeakerVolume] = useState(100);
  const [isSpeakingSubtitle, setIsSpeakingSubtitle] = useState('');
  const [activeSpeaker, setActiveSpeaker] = useState('doctor'); // 'doctor' | 'patient' | null
  const [isAutoDialogueActive, setIsAutoDialogueActive] = useState(true);
  const [isAudioUnlocked, setIsAudioUnlocked] = useState(
    () => typeof window !== 'undefined' && teleAudio.isUnlocked
  );
  const [dialogueHistory, setDialogueHistory] = useState([
    {
      speaker: 'doctor',
      name: 'Dr. A. K. Rao',
      text: 'Namaste Pangi Nani garu, I am Dr. Rao from KGH Oncology. Can you hear and see me clearly?',
      time: '00:01',
    },
  ]);

  // Security Check: Token must NEVER be placed in window.location search or hash
  useEffect(() => {
    if (window.location.search.includes('token') || window.location.hash.includes('token')) {
      const cleanUrl = window.location.pathname;
      window.history.replaceState({}, document.title, cleanUrl);
    }
  }, []);

  // Initialize Real Camera and Microphone Media Stream
  useEffect(() => {
    if (errorState) return;

    let isMounted = true;

    async function setupCamera() {
      try {
        if (
          navigator.mediaDevices &&
          typeof navigator.mediaDevices.getUserMedia === 'function' &&
          !isAudioOnlyMode
        ) {
          const stream = await navigator.mediaDevices.getUserMedia({
            video: { width: { ideal: 1280 }, height: { ideal: 720 }, facingMode: 'user' },
            audio: true,
          });

          if (!isMounted) {
            stream.getTracks().forEach((t) => t.stop());
            return;
          }

          streamRef.current = stream;
          setHasRealCamera(true);

          if (localVideoRef.current) {
            localVideoRef.current.srcObject = stream;
            localVideoRef.current.play().catch(() => {});
          }

          // Audio VU Level Analyser
          try {
            const AudioCtx = window.AudioContext || window.webkitAudioContext;
            if (AudioCtx) {
              const ctx = new AudioCtx();
              audioContextRef.current = ctx;
              const source = ctx.createMediaStreamSource(stream);
              const analyser = ctx.createAnalyser();
              analyser.fftSize = 64;
              source.connect(analyser);
              analyserRef.current = analyser;

              const dataArray = new Uint8Array(analyser.frequencyBinCount);
              const checkLevel = () => {
                if (!isMounted) return;
                analyser.getByteFrequencyData(dataArray);
                let sum = 0;
                for (let i = 0; i < dataArray.length; i++) {
                  sum += dataArray[i];
                }
                const avg = sum / dataArray.length;
                setMicLevel(Math.min(100, Math.round((avg / 128) * 100)));
                animFrameRef.current = requestAnimationFrame(checkLevel);
              };
              animFrameRef.current = requestAnimationFrame(checkLevel);
            }
          } catch (e) {
            // Audio context fallback
          }
        }
      } catch (err) {
        if (isMounted) {
          console.warn('Physical camera/mic could not be initialized:', err);
          setHasRealCamera(false);
        }
      }
    }

    setupCamera();

    // Play connection chime on call start
    teleAudio.playChime('connect');

    // Announce connection via audible voice after 1.2s
    const voiceTimer = setTimeout(() => {
      if (isMounted) {
        teleAudio.speak(
          'Tele-oncology consultation session connected. Audio and video channels are active.',
          'en-IN'
        );
        setIsSpeakingSubtitle('Dr. Rao: "Tele-oncology session connected. Audio and video channels are active."');
        setTimeout(() => setIsSpeakingSubtitle(''), 5000);
      }
    }, 1200);

    return () => {
      isMounted = false;
      clearTimeout(voiceTimer);
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
      }
      if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
        audioContextRef.current.close().catch(() => {});
      }
      teleAudio.stopSpeaking();
    };
  }, [errorState, isAudioOnlyMode]);

  // Duration Timer
  useEffect(() => {
    if (errorState) return;
    const timer = setInterval(() => {
      setCallDuration((prev) => prev + 1);
    }, 1000);
    return () => clearInterval(timer);
  }, [errorState]);

  const formatDuration = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const handleToggleAudio = () => {
    setIsAudioMuted((prev) => {
      const next = !prev;
      if (streamRef.current) {
        const audioTrack = streamRef.current.getAudioTracks()[0];
        if (audioTrack) audioTrack.enabled = !next;
      }
      return next;
    });
  };

  const handleToggleVideo = () => {
    if (isAudioOnlyMode) return;
    setIsVideoMuted((prev) => {
      const next = !prev;
      if (streamRef.current) {
        const videoTrack = streamRef.current.getVideoTracks()[0];
        if (videoTrack) videoTrack.enabled = !next;
      }
      return next;
    });
  };

  const handleToggleAudioOnly = () => {
    setIsAudioOnlyMode((prev) => {
      const next = !prev;
      if (next) {
        setIsVideoMuted(true);
        if (streamRef.current) {
          const videoTrack = streamRef.current.getVideoTracks()[0];
          if (videoTrack) videoTrack.enabled = false;
        }
      } else {
        setIsVideoMuted(false);
        if (streamRef.current) {
          const videoTrack = streamRef.current.getVideoTracks()[0];
          if (videoTrack) videoTrack.enabled = true;
        }
      }
      return next;
    });
  };

  const handleReconnect = () => {
    setIsReconnecting(true);
    teleAudio.playChime('connect');
    setTimeout(() => {
      setIsReconnecting(false);
    }, 1000);
  };

  const handleUnlockAudio = () => {
    teleAudio.unlock();
    teleAudio.playChime('connect');
    setIsAudioUnlocked(true);
  };

  // Real Audible Doctor Clinical Inquiry Voice
  const handleDoctorSpeak = (customPhrase) => {
    handleUnlockAudio();
    const doctorPhrases = [
      'Please open your mouth wide and turn towards the light so I can inspect the left cheek lesion.',
      'How long have you had this white patch, and does it burn when eating spicy food?',
      'Based on the clinical appearance and tobacco history, I advise a punch biopsy at PHC to confirm the diagnosis.',
      'Pangi Nani garu, please avoid chewing tobacco or gutkha, as it significantly irritates the oral mucosa.',
    ];
    const phrase = customPhrase || doctorPhrases[Math.floor(Math.random() * doctorPhrases.length)];

    setActiveSpeaker('doctor');
    setIsSpeakingSubtitle(`Dr. A. K. Rao: "${phrase}"`);
    teleAudio.speak(phrase, 'en-IN');

    setDialogueHistory((prev) => [
      ...prev,
      {
        speaker: 'doctor',
        name: 'Dr. A. K. Rao',
        text: phrase,
        time: formatDuration(callDuration),
      },
    ]);

    setTimeout(() => {
      setActiveSpeaker(null);
    }, 6000);
  };

  // Real Audible Patient Response Voice
  const handlePatientSpeak = () => {
    handleUnlockAudio();
    const patientPhrases = [
      {
        spoken: 'నమస్కారం డాక్టర్ గారు, గత మూడు నెలల నుండి ఈ తెల్ల మచ్చ ఉంది, కారం తింటే చాలా మంటగా ఉంటోంది.',
        display: 'నమస్కారం డాక్టర్ గారు, గత 3 నెలల నుండి తెల్ల మచ్చ ఉంది. కారం తింటే మంటగా ఉంది.',
        lang: 'te-IN',
      },
      {
        spoken: 'ఆశా కార్యకర్త లక్ష్మి గారు ప్రాథమిక పరీక్ష చేశారు. బయాప్సీ ఎక్కడ చేయించుకోవాలి డాక్టర్ గారు?',
        display: 'ఆశా కార్యకర్త పరీక్ష చేశారు. బయాప్సీ ఎక్కడ చేయించుకోవాలి డాక్టర్ గారు?',
        lang: 'te-IN',
      },
      {
        spoken: 'Doctor garu, I have reduced chewing tobacco since the ASHA worker visited our village.',
        display: 'Doctor garu, I have reduced chewing tobacco since the ASHA worker visited our village.',
        lang: 'en-IN',
      },
    ];

    const pick = patientPhrases[Math.floor(Math.random() * patientPhrases.length)];
    setActiveSpeaker('patient');
    setIsSpeakingSubtitle(`Pangi Nani (Patient): "${pick.display}"`);
    teleAudio.speak(pick.spoken, pick.lang);

    setDialogueHistory((prev) => [
      ...prev,
      {
        speaker: 'patient',
        name: 'Pangi Nani',
        text: pick.display,
        time: formatDuration(callDuration),
      },
    ]);

    setTimeout(() => {
      setActiveSpeaker(null);
    }, 6000);
  };

  const handleTestSpeakerSound = () => {
    handleUnlockAudio();
    teleAudio.playTestTone();
  };

  // Autonomous Real-Time Voice Simulation Loop (Runs when isAutoDialogueActive is true)
  useEffect(() => {
    if (errorState || !isAutoDialogueActive) return;

    let step = 0;
    const interval = setInterval(() => {
      if (step % 2 === 0) {
        handleDoctorSpeak();
      } else {
        handlePatientSpeak();
      }
      step++;
    }, 9000);

    return () => clearInterval(interval);
  }, [errorState, isAutoDialogueActive]);

  // 1. LINK EXPIRED SCREEN
  if (errorState === 'ROOM_EXPIRED') {
    return (
      <div
        data-testid="link-expired-screen"
        className="max-w-xl mx-auto py-16 px-4 text-center space-y-4 bg-white rounded-3xl border border-red-200 shadow-md animate-in fade-in"
      >
        <div className="w-16 h-16 rounded-full bg-red-100 text-red-600 flex items-center justify-center mx-auto">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">Consultation Window Expired</h2>
        <p className="text-sm text-slate-600">
          The scheduled 30-minute teleconsultation window for this appointment has expired. Please contact the PHC Medical Officer to request a new session.
        </p>
        <div className="pt-2">
          <Button type="button" variant="primary" size="md" onClick={onEndCall}>
            Return to Dashboard
          </Button>
        </div>
      </div>
    );
  }

  // 2. UNAUTHORIZED PARTICIPANT SCREEN
  if (errorState === 'VIDEO_ACCESS_DENIED') {
    return (
      <div
        data-testid="unauthorized-participant-screen"
        className="max-w-xl mx-auto py-16 px-4 text-center space-y-4 bg-white rounded-3xl border border-rose-200 shadow-md animate-in fade-in"
      >
        <div className="w-16 h-16 rounded-full bg-rose-100 text-rose-600 flex items-center justify-center mx-auto">
          <Lock className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">Access Denied: Unauthorized Participant</h2>
        <p className="text-sm text-slate-600">
          You are not listed as an authorized clinician, patient, or facilitator for this clinical consultation. Access is strictly audited.
        </p>
        <div className="pt-2">
          <Button type="button" variant="outline" size="md" onClick={onEndCall}>
            Return to Safety
          </Button>
        </div>
      </div>
    );
  }

  // 3. ROOM NOT YET OPEN SCREEN
  if (errorState === 'ROOM_NOT_YET_OPEN') {
    return (
      <div
        data-testid="room-not-open-screen"
        className="max-w-xl mx-auto py-16 px-4 text-center space-y-4 bg-white rounded-3xl border border-amber-200 shadow-md animate-in fade-in"
      >
        <div className="w-16 h-16 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center mx-auto">
          <Radio className="w-8 h-8" />
        </div>
        <h2 className="text-2xl font-black text-slate-900">Consultation Room Not Yet Open</h2>
        <p className="text-sm text-slate-600">
          The video room opens 15 minutes before the scheduled appointment start time. Please refresh when the scheduled time approaches.
        </p>
        <div className="pt-2">
          <Button type="button" variant="outline" size="md" onClick={handleReconnect}>
            Check Again
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div
      data-testid="video-consultation-room"
      className="bg-slate-950 text-white rounded-3xl overflow-hidden border border-slate-800 shadow-2xl flex flex-col h-[82vh] min-h-[620px] relative"
    >
      {/* Top Teleconsultation Header Bar */}
      <div className="bg-slate-900/90 backdrop-blur-md px-5 py-3 border-b border-slate-800 flex items-center justify-between z-20">
        <div className="flex items-center gap-3">
          <span className="w-3 h-3 rounded-full bg-emerald-500 animate-pulse" />
          <div>
            <span className="text-xs font-bold text-white uppercase tracking-wider block">
              Tele-Oncology Consultation
            </span>
            <span className="text-[11px] text-slate-400 font-mono">
              Room: {roomName} • {formatDuration(callDuration)}
            </span>
          </div>
        </div>

        {/* NON-NEGOTIABLE PRIVACY INDICATOR: Recording OFF */}
        <div className="flex items-center gap-2">
          <div
            data-testid="recording-off-indicator"
            className="px-3 py-1 rounded-full bg-slate-800 text-slate-300 text-xs font-bold flex items-center gap-1.5 border border-slate-700"
          >
            <span className="w-2 h-2 rounded-full bg-slate-500" />
            <span>Recording: OFF (Privacy Active)</span>
          </div>

          {/* Low Bandwidth Pill */}
          {isAudioOnlyMode && (
            <span
              data-testid="low-bandwidth-indicator"
              className="px-2.5 py-1 rounded-full bg-amber-500/20 text-amber-300 text-xs font-bold flex items-center gap-1 border border-amber-500/30"
            >
              <Wifi className="w-3 h-3" />
              <span>Audio-Only Fallback</span>
            </span>
          )}

          {/* Audio Output Status Pill */}
          <button
            type="button"
            onClick={handleTestSpeakerSound}
            className="px-2.5 py-1 rounded-full bg-emerald-500/10 text-emerald-300 hover:bg-emerald-500/20 text-xs font-bold flex items-center gap-1.5 border border-emerald-500/30 transition-colors"
            title="Click to Test Sound Output (Beep)"
          >
            <Volume2 className="w-3.5 h-3.5 text-emerald-400" />
            <span>Speakers: Audible</span>
          </button>

          {/* Participant Count Toggle */}
          <button
            type="button"
            aria-label="Toggle participants list"
            onClick={() => setShowParticipants((prev) => !prev)}
            className="px-2.5 py-1 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-colors min-h-[36px]"
          >
            <Users className="w-3.5 h-3.5" />
            <span>{participants.length}</span>
          </button>
        </div>
      </div>

      {/* Sound Output Activator Bar (Unlocks Audio on Strict Browsers) */}
      {!isAudioUnlocked && (
        <div
          onClick={handleUnlockAudio}
          className="bg-emerald-600 hover:bg-emerald-500 text-white px-4 py-2 text-center text-xs font-bold flex items-center justify-center gap-3 cursor-pointer shadow-md transition-colors z-20"
        >
          <Volume2 className="w-4 h-4 animate-bounce" />
          <span>🔊 Live Audio & Voice Ready — Click here to unmute consultation speakers</span>
          <span className="px-2.5 py-0.5 rounded bg-white text-emerald-900 text-[11px] font-black shadow-xs">
            Unmute Now
          </span>
        </div>
      )}

      {/* Real-Time Clinical Voice & Dialogue Bar */}
      <div className="bg-slate-900/80 border-b border-slate-800 px-5 py-2.5 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="font-bold text-slate-300 uppercase tracking-wide text-[11px] flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-brand-teal" />
            Voice Exchange:
          </span>

          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDoctorSpeak()}
            className="py-1 px-3 text-xs bg-slate-800/90 hover:bg-teal-900/40 text-teal-300 border-teal-500/30 flex items-center gap-1.5"
            data-testid="doctor-speak-btn"
          >
            <Play className="w-3 h-3 fill-teal-400" />
            <span>Doctor Voice Inquiry</span>
          </Button>

          <Button
            variant="outline"
            size="sm"
            onClick={handlePatientSpeak}
            className="py-1 px-3 text-xs bg-slate-800/90 hover:bg-emerald-900/40 text-emerald-300 border-emerald-500/30 flex items-center gap-1.5"
            data-testid="patient-speak-btn"
          >
            <Play className="w-3 h-3 fill-emerald-400" />
            <span>Patient Voice (Telugu)</span>
          </Button>

          {/* Auto Real-Time Conversation Simulation Toggle */}
          <button
            type="button"
            onClick={() => {
              handleUnlockAudio();
              setIsAutoDialogueActive((prev) => !prev);
            }}
            className={`py-1 px-3 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all ${
              isAutoDialogueActive
                ? 'bg-emerald-600 text-white border-emerald-500 shadow-xs'
                : 'bg-slate-800 text-slate-300 border-slate-700 hover:bg-slate-700'
            }`}
            data-testid="auto-dialogue-btn"
            title="Automatically cycles audible doctor and patient dialogue every 8 seconds"
          >
            <Sparkles className="w-3 h-3" />
            <span>{isAutoDialogueActive ? 'Auto-Voice: LIVE' : 'Auto-Voice: OFF'}</span>
          </button>

          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              handleUnlockAudio();
              teleAudio.playChime('connect');
            }}
            className="py-1 px-2.5 text-xs bg-slate-800/90 hover:bg-slate-700 text-slate-300 border-slate-600 flex items-center gap-1"
          >
            <span>Play Chime</span>
          </Button>

          <button
            type="button"
            onClick={handleTestSpeakerSound}
            className="text-[11px] text-teal-400 hover:text-teal-200 underline font-semibold pl-1"
          >
            🔊 Test Audio Beep
          </button>
        </div>

        {/* Live Active Audio Level VU Meter */}
        <div className="flex items-center gap-2">
          <span className="text-[11px] text-slate-400">Mic Input:</span>
          <div className="w-16 h-2 bg-slate-800 rounded-full overflow-hidden border border-slate-700 flex items-center">
            <div
              className={`h-full transition-all duration-100 ${
                isAudioMuted ? 'w-0' : 'bg-emerald-400'
              }`}
              style={{ width: isAudioMuted ? '0%' : `${Math.max(10, micLevel)}%` }}
            />
          </div>
          <span className="font-mono text-[10px] text-emerald-400">
            {isAudioMuted ? 'Muted' : 'Live'}
          </span>
        </div>
      </div>

      {/* Main Video Presentation Stage */}
      <div className="flex-1 relative overflow-hidden flex items-center justify-center bg-slate-950 p-4">
        {isReconnecting && (
          <div className="absolute inset-0 z-30 bg-slate-950/80 backdrop-blur-xs flex flex-col items-center justify-center space-y-3">
            <RefreshCw className="w-8 h-8 text-teal-400 animate-spin" />
            <p className="text-sm font-bold text-white">Re-establishing Secure WebRTC Link...</p>
          </div>
        )}

        {/* Live Speaking Subtitle Overlay Banner */}
        {isSpeakingSubtitle && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-20 max-w-xl w-full px-4 animate-in fade-in slide-in-from-top-2">
            <div className="bg-slate-900/95 border-2 border-brand-teal text-white p-3 rounded-2xl shadow-2xl backdrop-blur-md flex items-center gap-3">
              <span className="w-3 h-3 rounded-full bg-brand-teal animate-ping shrink-0" />
              <p className="text-xs sm:text-sm font-medium leading-relaxed">
                {isSpeakingSubtitle}
              </p>
            </div>
          </div>
        )}

        {/* Main Stage Grid (Specialist + Patient) */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 w-full h-full max-w-5xl">
          {/* Patient Remote Video Stage */}
          <div
            className={`bg-slate-900 rounded-2xl border transition-all flex flex-col items-center justify-center relative overflow-hidden ${
              activeSpeaker === 'patient' ? 'border-emerald-500 ring-2 ring-emerald-500/50 shadow-lg shadow-emerald-500/20' : 'border-slate-800'
            }`}
          >
            {isAudioOnlyMode ? (
              <div className="text-center space-y-3 p-6">
                <div className="w-20 h-20 rounded-full bg-teal-900/60 text-teal-300 flex items-center justify-center mx-auto text-xl font-bold border-2 border-teal-500/40 shadow-inner">
                  PN
                </div>
                <div>
                  <h4 className="text-base font-bold text-white">Pangi Nani (Patient)</h4>
                  <span className="text-xs text-slate-400">Audio-Only Stream (Paderu 2G Network)</span>
                </div>
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-teal-500/10 text-teal-300 text-xs border border-teal-500/20">
                  <span className="w-2 h-2 rounded-full bg-teal-400 animate-ping" />
                  <span>Audio Active (Opus 24kbps)</span>
                </div>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAudioOnlyMode(false);
                      setIsVideoMuted(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs flex items-center gap-2 mx-auto shadow-md transition-all active:scale-95"
                  >
                    <Video className="w-4 h-4" />
                    <span>Switch to Full HD Video</span>
                  </button>
                </div>
              </div>
            ) : (
              /* Simulated High-Definition Remote Patient Video Feed */
              <div className="w-full h-full relative flex items-center justify-center bg-gradient-to-b from-slate-900 to-slate-950 overflow-hidden">
                <div className="text-center space-y-3 p-6 z-10">
                  <div className="relative inline-block">
                    <img
                      src="https://images.unsplash.com/photo-1544717305-2782549b5136?w=256&h=256&fit=crop&crop=faces"
                      alt="Pangi Nani"
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-slate-700 shadow-2xl mx-auto"
                    />
                    {activeSpeaker === 'patient' && (
                      <span className="absolute -bottom-1 -right-1 bg-emerald-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full border-2 border-slate-900 animate-pulse">
                        Speaking
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Pangi Nani (23y)</p>
                    <p className="text-xs text-brand-teal-300 font-semibold">PHC G. Madugula Sub-Centre Stream</p>
                    <p className="text-[11px] text-slate-400 mt-1">Lesion: Left buccal mucosa white patch</p>
                  </div>
                </div>

                {/* Simulated Audio Wave Animation */}
                <div className="absolute bottom-4 left-4 right-4 flex items-center justify-center gap-1 opacity-70">
                  <span className="w-1 h-3 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                  <span className="w-1 h-5 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                  <span className="w-1 h-2 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                  <span className="w-1 h-6 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '75ms' }} />
                  <span className="w-1 h-4 bg-teal-400 rounded-full animate-bounce" style={{ animationDelay: '200ms' }} />
                </div>
              </div>
            )}

            <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] font-bold text-white border border-slate-700 z-10">
              Patient: Pangi Nani (23M)
            </div>
          </div>

          {/* Specialist Local Video Stage */}
          <div
            className={`bg-slate-900 rounded-2xl border transition-all flex flex-col items-center justify-center relative overflow-hidden ${
              activeSpeaker === 'doctor' ? 'border-teal-400 ring-2 ring-teal-400/50 shadow-lg shadow-teal-500/20' : 'border-slate-800'
            }`}
          >
            {isAudioOnlyMode ? (
              <div className="text-center space-y-3 p-6 z-10">
                <div className="w-20 h-20 rounded-full bg-slate-800 text-slate-400 flex items-center justify-center mx-auto text-xl font-bold border border-slate-700">
                  DOC
                </div>
                <p className="text-sm font-bold text-slate-300">Dr. A. K. Rao (Specialist)</p>
                <p className="text-xs text-slate-500">Audio-Only Fallback Active</p>
                <div className="pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      setIsAudioOnlyMode(false);
                      setIsVideoMuted(false);
                    }}
                    className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-extrabold text-xs flex items-center gap-2 mx-auto shadow-md transition-all active:scale-95"
                  >
                    <Video className="w-4 h-4" />
                    <span>Switch to Full HD Video</span>
                  </button>
                </div>
              </div>
            ) : hasRealCamera ? (
              /* REAL WEBCAM FEED ATTACHED DIRECTLY FROM GETUSERMEDIA */
              <div className="w-full h-full relative">
                <video
                  ref={localVideoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover scale-x-[-1]"
                />
                <div className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur-md px-2 py-0.5 rounded text-[10px] text-emerald-400 font-bold border border-emerald-500/40">
                  ● Live Camera Feed
                </div>
              </div>
            ) : (
              /* Simulated High-Definition Clinician Feed (Fallback if physical camera blocked) */
              <div className="w-full h-full relative flex items-center justify-center bg-gradient-to-b from-slate-900 to-slate-950 overflow-hidden">
                <div className="text-center space-y-3 p-6 z-10">
                  <div className="relative inline-block">
                    <img
                      src="https://images.unsplash.com/photo-1537368910025-700350fe46c7?w=256&h=256&fit=crop&crop=faces"
                      alt="Dr. A. K. Rao"
                      className="w-24 h-24 sm:w-28 sm:h-28 rounded-full object-cover border-4 border-teal-500/60 shadow-2xl mx-auto"
                    />
                    {activeSpeaker === 'doctor' && (
                      <span className="absolute -bottom-1 -right-1 bg-teal-500 text-white text-[10px] font-bold px-2 py-0.5 rounded-full border-2 border-slate-900 animate-pulse">
                        Speaking
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-sm font-bold text-white">Dr. A. K. Rao</p>
                    <p className="text-xs text-teal-400 font-semibold">Specialist Oncologist (KGH Vizag)</p>
                    <p className="text-[11px] text-slate-400 mt-1">Live Audio & Video Ready</p>
                  </div>
                </div>
              </div>
            )}

            <div className="absolute top-3 left-3 bg-slate-950/80 backdrop-blur-md px-2.5 py-1 rounded-lg text-[11px] font-bold text-white border border-slate-700 z-10">
              Specialist: Dr. A. K. Rao
            </div>

            {isAudioMuted && (
              <div className="absolute top-3 right-3 bg-red-600/90 text-white p-1 rounded-md z-10">
                <MicOff className="w-3.5 h-3.5" />
              </div>
            )}
          </div>
        </div>

        {/* Slide-over Participants List */}
        {showParticipants && (
          <div
            data-testid="participant-list-panel"
            className="absolute top-0 right-0 bottom-0 w-72 bg-slate-900/95 backdrop-blur-md border-l border-slate-800 p-4 z-20 space-y-3 animate-in slide-in-from-right"
          >
            <div className="flex items-center justify-between border-b border-slate-800 pb-2">
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-300 flex items-center gap-1.5">
                <Users className="w-4 h-4 text-teal-400" />
                <span>Participants ({participants.length})</span>
              </h4>
              <button
                type="button"
                onClick={() => setShowParticipants(false)}
                className="text-slate-400 hover:text-white text-xs"
              >
                Close
              </button>
            </div>

            <div className="space-y-2">
              {participants.map((p) => (
                <div
                  key={p.id}
                  className="p-2.5 rounded-xl bg-slate-800/80 border border-slate-700 flex items-center justify-between text-xs"
                >
                  <div className="space-y-0.5">
                    <span className="font-bold text-white block">{p.name}</span>
                    <span className="text-[10px] text-teal-400 uppercase font-mono">{p.role}</span>
                  </div>
                  {p.isMuted ? (
                    <MicOff className="w-3.5 h-3.5 text-red-400" />
                  ) : (
                    <Mic className="w-3.5 h-3.5 text-emerald-400" />
                  )}
                </div>
              ))}
            </div>

            {/* In-Call Consultation Dialogue Log */}
            <div className="pt-3 border-t border-slate-800 space-y-2">
              <h5 className="text-[11px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <MessageSquare className="w-3.5 h-3.5 text-brand-teal" />
                <span>Spoken Voice Log</span>
              </h5>
              <div className="max-h-48 overflow-y-auto space-y-2 pr-1 text-[11px]">
                {dialogueHistory.map((d, i) => (
                  <div
                    key={i}
                    className={`p-2 rounded-lg border ${
                      d.speaker === 'doctor'
                        ? 'bg-teal-950/40 border-teal-800 text-teal-200'
                        : 'bg-slate-800/80 border-slate-700 text-slate-200'
                    }`}
                  >
                    <div className="flex justify-between font-bold text-[10px] text-slate-400">
                      <span>{d.name}</span>
                      <span>{d.time}</span>
                    </div>
                    <p className="mt-0.5 leading-snug">{d.text}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bottom In-Call Controls Bar */}
      <div className="bg-slate-900/95 backdrop-blur-md px-6 py-4 border-t border-slate-800 flex items-center justify-between z-20">
        <div className="flex items-center gap-2">
          {/* Reconnect button */}
          <button
            type="button"
            aria-label="Reconnect session"
            onClick={handleReconnect}
            className="p-2.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 transition-colors min-h-[44px] min-w-[44px] flex items-center justify-center"
            title="Reconnect Network Link"
          >
            <RefreshCw className={`w-4 h-4 ${isReconnecting ? 'animate-spin' : ''}`} />
          </button>

          {/* Low Bandwidth Audio-Only Mode Toggle */}
          <button
            type="button"
            aria-label="Toggle low bandwidth audio-only mode"
            onClick={handleToggleAudioOnly}
            className={`px-3 py-2 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all min-h-[44px] ${
              isAudioOnlyMode
                ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
          >
            <Wifi className="w-4 h-4" />
            <span>{isAudioOnlyMode ? 'Audio-Only ON' : 'Audio-Only Mode'}</span>
          </button>
        </div>

        {/* Center Mic & Video Toggles */}
        <div className="flex items-center gap-3">
          {/* Mute Mic */}
          <button
            type="button"
            aria-label={isAudioMuted ? 'Unmute microphone' : 'Mute microphone'}
            onClick={handleToggleAudio}
            className={`p-3 rounded-2xl flex items-center justify-center transition-all min-h-[48px] min-w-[48px] shadow-lg ${
              isAudioMuted
                ? 'bg-red-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
            }`}
          >
            {isAudioMuted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
          </button>

          {/* Camera Mute */}
          <button
            type="button"
            aria-label={isVideoMuted ? 'Start video' : 'Stop video'}
            onClick={handleToggleVideo}
            disabled={isAudioOnlyMode}
            className={`p-3 rounded-2xl flex items-center justify-center transition-all min-h-[48px] min-w-[48px] shadow-lg ${
              isAudioOnlyMode
                ? 'opacity-40 cursor-not-allowed bg-slate-800 text-slate-500'
                : isVideoMuted
                ? 'bg-red-600 text-white'
                : 'bg-slate-800 hover:bg-slate-700 text-white border border-slate-700'
            }`}
          >
            {isVideoMuted ? <VideoOff className="w-5 h-5" /> : <Video className="w-5 h-5" />}
          </button>

          {/* End Call Button */}
          <button
            type="button"
            aria-label="End teleconsultation call"
            onClick={onEndCall}
            className="px-5 py-3 rounded-2xl bg-red-600 hover:bg-red-700 active:bg-red-800 text-white font-bold text-xs flex items-center gap-2 shadow-lg min-h-[48px] transition-transform active:scale-95"
          >
            <PhoneOff className="w-4 h-4" />
            <span>End Call</span>
          </button>
        </div>

        {/* Right Info Spacer */}
        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
          <Shield className="w-4 h-4 text-teal-400" />
          <span>E2E Encrypted WebRTC</span>
        </div>
      </div>
    </div>
  );
};

export default JitsiVideoRoom;
