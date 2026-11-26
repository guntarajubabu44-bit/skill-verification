import React, { useState, useRef, useEffect } from 'react';
import {
  Camera,
  RotateCcw,
  Check,
  AlertTriangle,
  X,
  Upload,
  Sparkles,
  Info,
  MapPin,
  Tag,
} from 'lucide-react';
import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';
import { analyzeCanvasQuality, imageQualityConfig } from '../../utils/imageQuality.js';

export const CameraCaptureModal = ({
  isOpen,
  onClose,
  siteTag = 'tongue',
  onCaptureComplete,
}) => {
  const [stream, setStream] = useState(null);
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [capturedDataUrl, setCapturedDataUrl] = useState(null);
  const [cameraError, setCameraError] = useState(null);
  const [qualityReport, setQualityReport] = useState(null);
  const [annotations, setAnnotations] = useState([]); // [{ x, y, label }]
  const [selectedChip, setSelectedChip] = useState('White Plaque (Leukoplakia)');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const fileInputRef = useRef(null);

  const siteGuides = {
    tongue: {
      name: 'Tongue (Lateral Border & Ventral)',
      nameTe: 'నాలుక ప్రక్క అంచులు మరియు క్రింది భాగం',
      instruction: 'Ask patient to stick tongue out. Hold lateral borders with dry gauze and capture left and right margins.',
      instructionTe: 'నాలుకను బయటకు చాచమనండి. గాజ్ గుడ్డతో పట్టుకుని ప్రక్క అంచులను ఫోటో తీయండి.',
    },
    cheek: {
      name: 'Buccal Mucosa (Cheeks)',
      nameTe: 'బుగ్గ లోపలి పొర (బుక్కల్ మ్యూకోసా)',
      instruction: 'Retract cheek with wooden spatula. Inspect retro-molar trigone and tobacco pouch groove.',
      instructionTe: 'చెక్క చెంచాతో బుగ్గను వెనక్కి లాగి ఖైనీ పెట్టుకునే లోపలి పొరను పరిశీలించండి.',
    },
    palate: {
      name: 'Hard & Soft Palate',
      nameTe: 'కఠిన & మృదువైన అంగిలి (పైకప్పు)',
      instruction: 'Tilt head backward. Direct flashlight at palate to inspect for reverse chutta lesions.',
      instructionTe: 'తల కొద్దిగా పైకెత్తించి టార్చ్ లైట్‌తో అంగిలిపై నల్లటి లేదా ఎర్రటి మచ్చలను చూడండి.',
    },
    gums: {
      name: 'Gingiva & Alveolar Ridge',
      nameTe: 'చిగుళ్ళు మరియు దంతాల అంచులు',
      instruction: 'Inspect upper and lower gums, tooth sockets, and sulcus for firm non-healing ulcers.',
      instructionTe: 'పై మరియు క్రింది చిగుళ్ళపై గడ్డలు లేదా రక్తస్రావం ఉందేమో పరిశీలించండి.',
    },
    floor_of_mouth: {
      name: 'Floor of Mouth',
      nameTe: 'నాలుక క్రింది భాగం (ఫ్లోర్ ఆఫ్ మౌత్)',
      instruction: 'Instruct patient to lift tongue tip to palate. Inspect salivary pool area.',
      instructionTe: 'నాలుక కొనను పై అంగిలికి తాకించమనండి. నాలుక క్రింది భాగాన్ని స్పష్టంగా ఫోటో తీయండి.',
    },
  };

  const activeGuide = siteGuides[siteTag] || siteGuides.tongue;

  // Initialize Camera Stream on Open
  useEffect(() => {
    let activeStream = null;
    if (isOpen && !capturedDataUrl) {
      if (navigator.mediaDevices && typeof navigator.mediaDevices.getUserMedia === 'function') {
        try {
          const streamPromise = navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: 'environment' },
              width: { ideal: 1280 },
              height: { ideal: 720 },
            },
          });
          if (streamPromise && typeof streamPromise.then === 'function') {
            streamPromise
              .then((s) => {
                activeStream = s;
                setStream(s);
                if (videoRef.current) {
                  videoRef.current.srcObject = s;
                }
              })
              .catch(() => {
                setCameraError('Webcam unavailable. You may upload a photo directly.');
              });
          }
        } catch {
          setCameraError('Webcam unavailable. You may upload a photo directly.');
        }
      } else {
        setCameraError('Camera API not supported in this browser.');
      }
    }

    return () => {
      if (activeStream) {
        activeStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, [isOpen, capturedDataUrl]);

  if (!isOpen) return null;

  // Capture Image from Video Stream
  const handleSnap = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Run client-side quality evaluation
    const quality = analyzeCanvasQuality(canvas);
    setQualityReport(quality);

    canvas.toBlob(
      (blob) => {
        setCapturedBlob(blob);
        setCapturedDataUrl(canvas.toDataURL('image/jpeg', 0.9));
      },
      'image/jpeg',
      0.9
    );

    // Stop video tracks
    if (stream) {
      stream.getTracks().forEach((t) => t.stop());
      setStream(null);
    }
  };

  // File Upload Fallback
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth;
        canvas.height = img.naturalHeight;
        const ctx = canvas.getContext('2d');
        ctx.drawImage(img, 0, 0);

        const quality = analyzeCanvasQuality(canvas);
        setQualityReport(quality);

        setCapturedBlob(file);
        setCapturedDataUrl(reader.result);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  };

  // Tap-to-Place Annotation Marker on Preview Image
  const handleCanvasClick = (e) => {
    if (!canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const width = rect.width || 320;
    const height = rect.height || 240;
    const clientX = e.clientX ?? 100;
    const clientY = e.clientY ?? 100;
    const xCalc = Math.round(((clientX - (rect.left || 0)) / width) * 100);
    const yCalc = Math.round(((clientY - (rect.top || 0)) / height) * 100);

    const xPercent = isNaN(xCalc) ? 50 : Math.max(0, Math.min(100, xCalc));
    const yPercent = isNaN(yCalc) ? 50 : Math.max(0, Math.min(100, yCalc));

    const newMarker = {
      id: Date.now() + Math.random(),
      x: xPercent,
      y: yPercent,
      label: selectedChip,
    };

    setAnnotations((prev) => [...prev, newMarker]);
  };

  const handleRemoveAnnotation = (id) => {
    setAnnotations((prev) => prev.filter((a) => a.id !== id));
  };

  const handleRetake = () => {
    setCapturedBlob(null);
    setCapturedDataUrl(null);
    setQualityReport(null);
    setAnnotations([]);
  };

  const handleConfirm = () => {
    if (!capturedBlob) return;
    onCaptureComplete({
      blob: capturedBlob,
      dataUrl: capturedDataUrl,
      siteTag,
      annotations,
      qualityReport,
    });
    onClose();
  };

  const annotationChips = [
    'White Plaque (Leukoplakia)',
    'Erythroplakia (Red Patch)',
    'Indurated Ulcer',
    'Palpable Lump',
    'Fibrous Band / Trismus',
  ];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="camera-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-950/80 backdrop-blur-md animate-in fade-in duration-200"
    >
      <div className="bg-slate-900 text-white rounded-3xl max-w-2xl w-full p-5 sm:p-7 shadow-2xl border border-slate-800 space-y-5 max-h-[92vh] overflow-y-auto">
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-brand-teal">
                Guided Oral Photo Capture
              </span>
              <span className="text-slate-500">•</span>
              <span className="text-xs text-amber-400 font-telugu">
                {activeGuide.nameTe}
              </span>
            </div>
            <h2 id="camera-modal-title" className="text-xl font-extrabold text-white mt-0.5">
              {activeGuide.name}
            </h2>
          </div>

          <button
            onClick={onClose}
            className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-800 min-h-[44px] min-w-[44px] flex items-center justify-center"
            aria-label="Close camera modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Clinical Instruction Banner */}
        <div className="p-3.5 rounded-2xl bg-slate-800/80 border border-slate-700/80 space-y-1">
          <div className="flex items-center gap-2 text-xs font-bold text-slate-300">
            <Info className="w-4 h-4 text-brand-teal shrink-0" />
            <span>Clinical Examination Protocol:</span>
          </div>
          <p className="text-xs text-slate-300 pl-6 leading-relaxed">
            {activeGuide.instruction}
          </p>
          <p className="text-xs text-amber-300 pl-6 font-telugu">
            {activeGuide.instructionTe}
          </p>
        </div>

        {/* Viewport: Live Camera Feed or Static Preview */}
        <div className="relative rounded-2xl overflow-hidden bg-black flex items-center justify-center min-h-[300px] max-h-[400px] border border-slate-800">
          {!capturedDataUrl ? (
            <>
              {cameraError ? (
                <div className="text-center p-6 space-y-3">
                  <AlertTriangle className="w-10 h-10 text-amber-400 mx-auto" />
                  <p className="text-xs text-slate-300 max-w-sm">{cameraError}</p>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => fileInputRef.current?.click()}
                    leftIcon={<Upload className="w-4 h-4" />}
                  >
                    Upload Clinical Photo
                  </Button>
                </div>
              ) : (
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  muted
                  className="w-full h-full object-cover"
                />
              )}
            </>
          ) : (
            /* Captured Frame with Tap-to-Place Annotation Markers */
            <div
              ref={canvasRef}
              role="button"
              tabIndex={0}
              aria-label="Tap image to place lesion marker"
              onClick={handleCanvasClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleCanvasClick(e);
              }}
              className="relative w-full h-full flex items-center justify-center cursor-crosshair select-none"
            >
              <img
                src={capturedDataUrl}
                alt="Captured oral site preview"
                className="max-h-[360px] w-auto object-contain rounded-xl"
              />

              {/* Render User Annotation Pins */}
              {annotations.map((ann) => (
                <div
                  key={ann.id}
                  style={{ left: `${ann.x}%`, top: `${ann.y}%` }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleRemoveAnnotation(ann.id);
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 group z-20 cursor-pointer"
                  title="Click to remove marker"
                >
                  <div className="w-6 h-6 rounded-full bg-red-600 border-2 border-white text-white flex items-center justify-center shadow-lg text-[10px] font-bold animate-bounce">
                    !
                  </div>
                  <span className="hidden group-hover:block absolute left-full ml-1 top-0 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded whitespace-nowrap border border-slate-700 shadow-md">
                    {ann.label} (Tap to delete)
                  </span>
                </div>
              ))}
            </div>
          )}

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>

        {/* Quality Assessment & Annotation Toolbar (When Captured) */}
        {capturedDataUrl && qualityReport && (
          <div className="space-y-4 pt-1">
            {/* Quality Report Badges */}
            <div className="p-3.5 rounded-2xl bg-slate-800/90 border border-slate-700 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase tracking-wider text-slate-300">
                  Client Image Quality Evaluation:
                </span>
                {qualityReport.passed ? (
                  <Badge variant="success" size="sm">
                    Quality Passed ✓
                  </Badge>
                ) : (
                  <Badge variant="warning" size="sm">
                    Quality Warning (Retake Advised)
                  </Badge>
                )}
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs text-center font-mono">
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Blur Var</span>
                  <span className={qualityReport.isBlurry ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                    {qualityReport.blurScore} {qualityReport.isBlurry ? '(Blurry)' : '(Sharp)'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Luminance</span>
                  <span className={qualityReport.isDark ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                    {qualityReport.darknessScore} {qualityReport.isDark ? '(Dark)' : '(Good)'}
                  </span>
                </div>
                <div className="p-2 rounded-xl bg-slate-900 border border-slate-800">
                  <span className="text-slate-400 block text-[10px]">Glare %</span>
                  <span className={qualityReport.hasGlare ? 'text-amber-400 font-bold' : 'text-emerald-400 font-bold'}>
                    {(qualityReport.glareRatio * 100).toFixed(1)}% {qualityReport.hasGlare ? '(Glare)' : '(Clear)'}
                  </span>
                </div>
              </div>

              {qualityReport.warnings.length > 0 && (
                <div className="text-xs text-amber-300 space-y-0.5 pt-1">
                  {qualityReport.warnings.map((w, i) => (
                    <div key={i} className="flex items-start gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0 mt-0.5 text-amber-400" />
                      <span>{w}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Tap-to-Place Annotation Chip Selector */}
            <div className="space-y-1.5">
              <span className="text-xs text-slate-400 flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-brand-teal" />
                <span>Tap on photograph to place lesion pin:</span>
              </span>
              <div className="flex flex-wrap gap-1.5">
                {annotationChips.map((chip) => (
                  <button
                    key={chip}
                    type="button"
                    onClick={() => setSelectedChip(chip)}
                    className={`text-[11px] px-2.5 py-1 rounded-lg transition-all min-h-[36px] ${
                      selectedChip === chip
                        ? 'bg-brand-teal text-white ring-2 ring-white/30 font-bold'
                        : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                    }`}
                  >
                    {chip}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Action Controls */}
        <div className="flex items-center justify-between pt-2 border-t border-slate-800">
          {!capturedDataUrl ? (
            <div className="flex items-center justify-between w-full">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={() => fileInputRef.current?.click()}
                leftIcon={<Upload className="w-4 h-4" />}
                className="min-h-[44px]"
              >
                Upload File
              </Button>

              <Button
                type="button"
                variant="accent"
                size="lg"
                onClick={handleSnap}
                leftIcon={<Camera className="w-5 h-5" />}
                className="min-h-[44px]"
              >
                Snap Photo / ఫోటో తీయండి
              </Button>
            </div>
          ) : (
            <div className="flex items-center justify-between w-full gap-3">
              <Button
                type="button"
                variant="outline"
                size="md"
                onClick={handleRetake}
                leftIcon={<RotateCcw className="w-4 h-4" />}
                className="min-h-[44px]"
              >
                Retake Photo
              </Button>

              <Button
                type="button"
                variant="primary"
                size="md"
                onClick={handleConfirm}
                leftIcon={<Check className="w-4 h-4" />}
                className="min-h-[44px]"
              >
                Save & Attach Photo ({annotations.length} pins)
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default CameraCaptureModal;
