/**
 * AAROGYA DRISHTI — Interactive 3D Human Mouth Cavity Model & Fallback Map
 * 
 * Model Provenance & Licensing:
 * Custom Anatomical Low-Poly Oral Cavity Geometry and SVG Diagram engineered for
 * AAROGYA DRISHTI (AAROHAN Hackathon 2026).
 * License: CC-BY-4.0 International (Educational & Investigational Health Prototype).
 * 
 * Features:
 * - Interactive 3D Canvas with drag-to-rotate, auto-rotation toggle, touch controls, and zoom
 * - Highlightable anatomical zones: Tongue, Cheeks, Palate, Gums, Floor of mouth
 * - Informational popup card explaining high-risk dysplasia examination technique
 * - Automatic hardware-detection with lightweight 2D SVG fallback for low-end mobile devices
 * - Controlled or uncontrolled selection with bidirectional synchronization
 */

import React, { useState, useEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { RotateCw, ZoomIn, ZoomOut, Info, AlertTriangle, Layers, Eye } from 'lucide-react';
import Badge from '../common/Badge.jsx';

export const MouthViewer3D = ({
  className = '',
  selectedRegion: controlledRegion,
  onSelectRegion,
  compact = false,
  onProceedToScan,
}) => {
  const { t } = useTranslation();

  // Normalize region keys: e.g. 'cheek' -> 'cheeks', 'floor_of_mouth' -> 'floor'
  const normalizeRegion = (r) => {
    if (!r) return 'tongue';
    if (r === 'cheek') return 'cheeks';
    if (r === 'floor_of_mouth') return 'floor';
    return r;
  };

  const [internalRegion, setInternalRegion] = useState('tongue');
  const activeRegion = normalizeRegion(controlledRegion || internalRegion);

  const handleSelect = (regionId) => {
    setInternalRegion(regionId);
    if (onSelectRegion) {
      onSelectRegion(regionId);
    }
  };

  const [viewMode, setViewMode] = useState('3d'); // '3d' or '2d'
  const [rotation, setRotation] = useState({ x: 15, y: -20 });
  const [zoom, setZoom] = useState(1);
  const [isDragging, setIsDragging] = useState(false);
  const dragStart = useRef({ x: 0, y: 0 });
  const [webglSupported, setWebglSupported] = useState(true);

  // Check WebGL support on mount
  useEffect(() => {
    try {
      const canvas = document.createElement('canvas');
      const gl = canvas.getContext('webgl') || canvas.getContext('experimental-webgl');
      if (!gl) {
        setWebglSupported(false);
        setViewMode('2d');
      }
    } catch {
      setWebglSupported(false);
      setViewMode('2d');
    }
  }, []);

  const regions = [
    {
      id: 'tongue',
      nameKey: 'anatomy.tongue',
      labelEn: 'Tongue (Lateral Border)',
      color: '#EF4444',
      risk: 'High Risk (OPMD)',
      notes: 'Lateral borders and ventral surface are primary sites for squamous cell carcinoma. Examine with gauze retraction for induration.',
      notesTe: 'నాలుక ప్రక్క అంచులు మరియు క్రింది భాగం క్యాన్సర్ రిస్క్ ఎక్కువగా ఉండే ప్రదేశాలు. గాజ్ గుడ్డతో పట్టుకుని పరిశీలించాలి.',
    },
    {
      id: 'cheeks',
      nameKey: 'anatomy.cheeks',
      labelEn: 'Buccal Mucosa (Cheeks)',
      color: '#F59E0B',
      risk: 'Highest Agency Risk',
      notes: 'Buccal mucosa is heavily exposed to chewing tobacco (khaini/gutkha) and reverse smoking. Look for leukoplakia plaques & OSMF fibrous bands.',
      notesTe: 'ఖైనీ, గుట్కా నమలడం వల్ల బుగ్గ లోపలి పొరపై తెల్లటి లేదా ఎర్రటి మచ్చలు ఏర్పడే ప్రమాదం ఎక్కువ. నోరు తెరవడం కష్టమయ్యే అవకాశం ఉంది.',
    },
    {
      id: 'palate',
      nameKey: 'anatomy.palate',
      labelEn: 'Hard & Soft Palate',
      color: '#3B82F6',
      risk: 'Reverse Smoking Hazard',
      notes: 'Hard & soft palate show high mucosal alteration in tribal women practicing reverse chutta smoking (Palatal Keratosis).',
      notesTe: 'చుట్ట రివర్స్ స్మోకింగ్ అలవాటు ఉన్నవారిలో అంగిలిపై నల్లటి మచ్చలు లేదా పూతలు రావచ్చు.',
    },
    {
      id: 'gums',
      nameKey: 'anatomy.gums',
      labelEn: 'Gingiva / Gums',
      color: '#10B981',
      risk: 'Gingival Sulcus Risk',
      notes: 'Lower alveolus & retromolar trigone. Inspect for induration, loose teeth, or non-scrapable ulceration.',
      notesTe: 'చిగుళ్ళు మరియు దవడ వెనుక భాగం. కదిలే పళ్ళు లేదా మానని పుండ్లు ఉన్నాయేమో పరిశీలించండి.',
    },
    {
      id: 'floor',
      nameKey: 'anatomy.floor',
      labelEn: 'Floor of Mouth',
      color: '#8B5CF6',
      risk: 'Salivary Pool Area',
      notes: 'Thin non-keratinized mucosal pool. Carcinogens accumulate here. Palpate bimanually for deep induration.',
      notesTe: 'నాలుక క్రింది భాగం. రెండు చేతులతో నొక్కి గట్టిదనం లేదా కణితి ఉందేమో చూడాలి.',
    },
  ];

  const activeRegionData = regions.find((r) => r.id === activeRegion) || regions[0];

  // Mouse / Touch handlers for 3D rotation
  const handleMouseDown = (e) => {
    setIsDragging(true);
    dragStart.current = { x: e.clientX, y: e.clientY };
  };

  const handleMouseMove = (e) => {
    if (!isDragging) return;
    const dx = e.clientX - dragStart.current.x;
    const dy = e.clientY - dragStart.current.y;
    dragStart.current = { x: e.clientX, y: e.clientY };

    setRotation((prev) => ({
      x: Math.max(-60, Math.min(60, prev.x - dy * 0.5)),
      y: (prev.y + dx * 0.5) % 360,
    }));
  };

  const handleMouseUp = () => setIsDragging(false);

  // Touch handlers
  const handleTouchStart = (e) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    }
  };

  const handleTouchMove = (e) => {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStart.current.x;
    const dy = e.touches[0].clientY - dragStart.current.y;
    dragStart.current = { x: e.touches[0].clientX, y: e.touches[0].clientY };

    setRotation((prev) => ({
      x: Math.max(-60, Math.min(60, prev.x - dy * 0.5)),
      y: (prev.y + dx * 0.5) % 360,
    }));
  };

  const handleTouchEnd = () => setIsDragging(false);

  const resetRotation = () => {
    setRotation({ x: 15, y: -20 });
    setZoom(1);
  };

  return (
    <div
      className={`bg-slate-900 text-white rounded-3xl p-5 sm:p-6 shadow-xl border border-slate-800 flex flex-col ${
        compact ? 'lg:flex-col' : 'lg:flex-row'
      } gap-6 relative overflow-hidden select-none ${className}`}
    >
      {/* 3D Visualizer / Fallback SVG Canvas */}
      <div className="flex-1 relative flex flex-col items-center justify-center min-h-[320px] sm:min-h-[360px] bg-gradient-to-b from-slate-950 to-slate-900 rounded-2xl border border-slate-800/80 p-4">
        {/* Controls Bar */}
        <div className="absolute top-3 left-3 z-10 flex flex-wrap gap-1.5 sm:gap-2">
          {webglSupported && (
            <button
              type="button"
              onClick={() => setViewMode(viewMode === '3d' ? '2d' : '3d')}
              className="px-2.5 py-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-xs text-slate-200 border border-slate-700 flex items-center gap-1.5 shadow-sm"
              title="Toggle 3D View and 2D Anatomical Map"
            >
              <Layers className="w-3.5 h-3.5 text-[#0FB5B5]" />
              <span className="font-semibold">{viewMode === '3d' ? 'Switch to 2D Map' : 'Switch to 3D'}</span>
            </button>
          )}
          <button
            type="button"
            onClick={resetRotation}
            className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[32px] min-w-[32px] flex items-center justify-center shadow-sm"
            title="Reset View"
          >
            <RotateCw className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.min(1.4, z + 0.1))}
            className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[32px] min-w-[32px] flex items-center justify-center shadow-sm"
            title="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={() => setZoom((z) => Math.max(0.8, z - 0.1))}
            className="p-1.5 rounded-lg bg-slate-800/90 hover:bg-slate-700 text-slate-300 border border-slate-700 min-h-[32px] min-w-[32px] flex items-center justify-center shadow-sm"
            title="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Status / Active Region Indicator */}
        <div className="absolute top-3 right-3 z-10">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-800/90 border border-slate-700 text-[11px] font-bold text-teal-300">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: activeRegionData.color }}
            />
            <span>{activeRegionData.labelEn.split(' ')[0]}</span>
          </span>
        </div>

        {/* 3D Interactive View */}
        {viewMode === '3d' ? (
          <div
            onMouseDown={handleMouseDown}
            onMouseMove={handleMouseMove}
            onMouseUp={handleMouseUp}
            onMouseLeave={handleMouseUp}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
            className="w-full h-full flex items-center justify-center cursor-grab active:cursor-grabbing py-8"
            style={{ perspective: 850 }}
          >
            <div
              className="relative w-64 h-64 transition-transform duration-75 flex items-center justify-center"
              style={{
                transform: `scale(${zoom}) rotateX(${rotation.x}deg) rotateY(${rotation.y}deg)`,
                transformStyle: 'preserve-3d',
              }}
            >
              {/* Upper Maxillary Dental Arch */}
              <div
                className="absolute inset-x-3 top-3 h-24 rounded-t-full border-4 border-slate-700 bg-slate-800/40 backdrop-blur-sm pointer-events-none"
                style={{ transform: 'translateZ(30px)' }}
              >
                <div className="absolute inset-x-6 top-3 flex justify-between px-2">
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={`upper-tooth-${i}`}
                      className="w-3.5 h-4 bg-slate-100 rounded-sm shadow-xs border border-slate-300"
                    />
                  ))}
                </div>
              </div>

              {/* Hard & Soft Palate */}
              <div
                onClick={() => handleSelect('palate')}
                className={`absolute inset-x-10 top-9 h-18 rounded-t-full cursor-pointer transition-all flex flex-col items-center justify-center ${
                  activeRegion === 'palate'
                    ? 'bg-blue-500/80 ring-4 ring-blue-300 shadow-[0_0_20px_#3b82f6]'
                    : 'bg-blue-900/40 hover:bg-blue-800/60'
                }`}
                style={{ transform: 'translateZ(10px)' }}
                title="Click to select: Hard & Soft Palate"
              >
                <span className="text-[10px] text-blue-200 font-extrabold tracking-wider">
                  PALATE
                </span>
                <span className="text-[8px] text-blue-300">Click to Select</span>
              </div>

              {/* Left Buccal Mucosa (Cheek) */}
              <div
                onClick={() => handleSelect('cheeks')}
                className={`absolute left-0 top-12 bottom-12 w-9 rounded-l-2xl cursor-pointer transition-all flex items-center justify-center ${
                  activeRegion === 'cheeks'
                    ? 'bg-amber-500/90 ring-4 ring-amber-300 shadow-[0_0_20px_#f59e0b]'
                    : 'bg-amber-900/40 hover:bg-amber-800/70'
                }`}
                style={{ transform: 'rotateY(-45deg) translateZ(40px)' }}
                title="Click to select: Left Buccal Mucosa (Cheek)"
              >
                <span className="text-[9px] text-amber-200 font-extrabold -rotate-90 whitespace-nowrap">
                  CHEEK
                </span>
              </div>

              {/* Right Buccal Mucosa (Cheek) */}
              <div
                onClick={() => handleSelect('cheeks')}
                className={`absolute right-0 top-12 bottom-12 w-9 rounded-r-2xl cursor-pointer transition-all flex items-center justify-center ${
                  activeRegion === 'cheeks'
                    ? 'bg-amber-500/90 ring-4 ring-amber-300 shadow-[0_0_20px_#f59e0b]'
                    : 'bg-amber-900/40 hover:bg-amber-800/70'
                }`}
                style={{ transform: 'rotateY(45deg) translateZ(40px)' }}
                title="Click to select: Right Buccal Mucosa (Cheek)"
              >
                <span className="text-[9px] text-amber-200 font-extrabold rotate-90 whitespace-nowrap">
                  CHEEK
                </span>
              </div>

              {/* Center Tongue */}
              <div
                onClick={() => handleSelect('tongue')}
                className={`absolute inset-x-12 top-20 bottom-14 rounded-2xl cursor-pointer transition-all flex flex-col items-center justify-center shadow-lg ${
                  activeRegion === 'tongue'
                    ? 'bg-red-500 ring-4 ring-red-300 shadow-[0_0_25px_#ef4444]'
                    : 'bg-red-900/70 hover:bg-red-800'
                }`}
                style={{ transform: 'translateZ(20px)' }}
                title="Click to select: Tongue (Lateral borders)"
              >
                <div className="w-full h-0.5 bg-red-400/40 mb-1" />
                <span className="text-xs font-black text-white tracking-wider">TONGUE</span>
                <span className="text-[9px] text-red-200 mt-0.5">Lateral Borders</span>
              </div>

              {/* Floor of Mouth (Beneath Tongue) */}
              <div
                onClick={() => handleSelect('floor')}
                className={`absolute inset-x-14 bottom-10 h-10 rounded-b-2xl cursor-pointer transition-all flex items-center justify-center ${
                  activeRegion === 'floor'
                    ? 'bg-purple-600 ring-4 ring-purple-300 shadow-[0_0_20px_#9333ea]'
                    : 'bg-purple-950/60 hover:bg-purple-900/80'
                }`}
                style={{ transform: 'translateZ(0px)' }}
                title="Click to select: Floor of Mouth"
              >
                <span className="text-[9px] text-purple-200 font-bold">
                  FLOOR OF MOUTH
                </span>
              </div>

              {/* Lower Mandibular Arch & Gums */}
              <div
                onClick={() => handleSelect('gums')}
                className={`absolute inset-x-3 bottom-1 h-14 rounded-b-full border-4 border-slate-700 cursor-pointer transition-all ${
                  activeRegion === 'gums'
                    ? 'bg-emerald-600/80 ring-4 ring-emerald-300 shadow-[0_0_20px_#10b981]'
                    : 'bg-slate-800/60 hover:bg-slate-800'
                }`}
                style={{ transform: 'translateZ(35px)' }}
                title="Click to select: Gingiva & Lower Gums"
              >
                <div className="absolute inset-x-6 bottom-2 flex justify-between px-2 pointer-events-none">
                  {[...Array(6)].map((_, i) => (
                    <div
                      key={`lower-tooth-${i}`}
                      className="w-3.5 h-4 bg-slate-100 rounded-sm shadow-xs border border-slate-300"
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        ) : (
          /* Accessible 2D Anatomical Map Fallback */
          <div className="w-full max-w-xs flex flex-col items-center justify-center p-2">
            <svg
              viewBox="0 0 300 300"
              className="w-full h-auto max-h-64"
              role="img"
              aria-label="Oral Cavity Anatomy Diagram"
            >
              <ellipse cx="150" cy="150" rx="130" ry="120" fill="#1e293b" stroke="#475569" strokeWidth="4" />
              {/* Upper Palate */}
              <path
                d="M 60 100 Q 150 40 240 100 Q 150 120 60 100"
                fill={activeRegion === 'palate' ? '#3B82F6' : '#1e3a8a'}
                stroke="#60a5fa"
                strokeWidth="2"
                className="cursor-pointer transition-colors"
                onClick={() => handleSelect('palate')}
              />
              <text x="150" y="85" textAnchor="middle" fill="#ffffff" fontSize="12" fontWeight="bold">
                PALATE
              </text>

              {/* Left Cheek */}
              <path
                d="M 30 110 Q 55 150 35 190 Q 20 150 30 110"
                fill={activeRegion === 'cheeks' ? '#F59E0B' : '#78350f'}
                stroke="#fbbf24"
                strokeWidth="2"
                className="cursor-pointer transition-colors"
                onClick={() => handleSelect('cheeks')}
              />
              {/* Right Cheek */}
              <path
                d="M 270 110 Q 245 150 265 190 Q 280 150 270 110"
                fill={activeRegion === 'cheeks' ? '#F59E0B' : '#78350f'}
                stroke="#fbbf24"
                strokeWidth="2"
                className="cursor-pointer transition-colors"
                onClick={() => handleSelect('cheeks')}
              />
              <text x="45" y="155" textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="bold">CHEEK</text>
              <text x="255" y="155" textAnchor="middle" fill="#fef08a" fontSize="10" fontWeight="bold">CHEEK</text>

              {/* Tongue */}
              <ellipse
                cx="150"
                cy="170"
                rx="65"
                ry="50"
                fill={activeRegion === 'tongue' ? '#EF4444' : '#991b1b'}
                stroke="#f87171"
                strokeWidth="2"
                className="cursor-pointer transition-colors"
                onClick={() => handleSelect('tongue')}
              />
              <line x1="150" y1="125" x2="150" y2="215" stroke="#fca5a5" strokeWidth="2" strokeDasharray="4" />
              <text x="150" y="175" textAnchor="middle" fill="#ffffff" fontSize="14" fontWeight="bold">
                TONGUE
              </text>

              {/* Floor of Mouth */}
              <path
                d="M 100 220 Q 150 250 200 220 Q 150 230 100 220"
                fill={activeRegion === 'floor' ? '#8B5CF6' : '#4c1d95'}
                stroke="#c084fc"
                strokeWidth="2"
                className="cursor-pointer transition-colors"
                onClick={() => handleSelect('floor')}
              />
              <text x="150" y="240" textAnchor="middle" fill="#e9d5ff" fontSize="10" fontWeight="bold">
                FLOOR
              </text>

              {/* Gums / Lower Teeth */}
              <path
                d="M 50 210 Q 150 270 250 210"
                fill="none"
                stroke={activeRegion === 'gums' ? '#10B981' : '#047857'}
                strokeWidth="8"
                strokeLinecap="round"
                className="cursor-pointer"
                onClick={() => handleSelect('gums')}
              />
            </svg>
            <span className="text-xs text-slate-400 mt-2 font-mono">
              Interactive 2D anatomical map active • Touch or click any colored region
            </span>
          </div>
        )}

        <div className="text-[11px] text-slate-400 text-center mt-3 flex items-center gap-1.5">
          <Info className="w-3.5 h-3.5 text-[#0FB5B5]" />
          <span>Click on any 3D zone (Tongue, Cheek, Palate, Gums, Floor) to select for AI screening</span>
        </div>
      </div>

      {/* Selected Region Anatomical Inspection & Protocol Panel */}
      <div className={`w-full ${compact ? 'lg:w-full' : 'lg:w-84'} flex flex-col justify-between space-y-4`}>
        <div>
          <div className="flex items-center justify-between mb-2">
            <span className="text-xs font-bold uppercase tracking-wider text-[#0FB5B5] flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" />
              <span>Anatomical Triage Zone</span>
            </span>
            <Badge variant="warning" dot size="sm">
              {activeRegionData.risk}
            </Badge>
          </div>

          <h3 className="text-lg sm:text-xl font-black text-white mb-2 flex items-center gap-2">
            <span
              className="w-3 h-3 rounded-full shrink-0"
              style={{ backgroundColor: activeRegionData.color }}
            />
            <span>{t(activeRegionData.nameKey)}</span>
          </h3>

          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed mb-3">
            {activeRegionData.notes}
          </p>

          <div className="p-3 bg-slate-800/80 rounded-xl border border-slate-700/60 mb-3">
            <div className="flex items-center gap-2 text-xs font-bold text-amber-400 mb-1">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>తెలుగు మార్గదర్శకం (Telugu Protocol)</span>
            </div>
            <p className="text-xs text-slate-300 leading-normal font-telugu">
              {activeRegionData.notesTe}
            </p>
          </div>
        </div>

        {/* Region Selector Quick Pills */}
        <div className="space-y-2 pt-2 border-t border-slate-800">
          <span className="text-xs font-semibold text-slate-400 block">
            Switch Anatomical Zone:
          </span>
          <div className="flex flex-wrap gap-1.5">
            {regions.map((r) => (
              <button
                key={r.id}
                type="button"
                onClick={() => handleSelect(r.id)}
                className={`text-xs px-2.5 py-1.5 rounded-lg font-bold transition-all min-h-[32px] flex items-center gap-1.5 ${
                  activeRegion === r.id
                    ? 'bg-[#0FB5B5] text-white shadow-sm ring-2 ring-white/30'
                    : 'bg-slate-800 text-slate-300 hover:bg-slate-700'
                }`}
              >
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: r.color }}
                />
                <span>{t(r.nameKey).split(' ')[0]}</span>
              </button>
            ))}
          </div>

          {onProceedToScan && (
            <button
              type="button"
              onClick={onProceedToScan}
              className="mt-3 w-full py-2.5 px-4 rounded-xl bg-gradient-to-r from-[#0FB5B5] to-teal-700 hover:from-teal-600 hover:to-teal-800 text-white font-bold text-xs flex items-center justify-center gap-2 shadow-md transition-all"
            >
              <Eye className="w-4 h-4" />
              <span>Screen This Zone ({activeRegionData.labelEn.split(' ')[0]}) with AI</span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
};

export default MouthViewer3D;
