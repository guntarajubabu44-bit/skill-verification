import React, { useState } from 'react';
import {
  ZoomIn,
  ZoomOut,
  RotateCw,
  Maximize2,
  RefreshCcw,
  Columns2,
  Check,
  ChevronLeft,
  ChevronRight,
  Info,
} from 'lucide-react';

import Button from '../common/Button.jsx';
import Badge from '../common/Badge.jsx';

export const ImageGalleryCompare = ({
  images = [],
  className = '',
}) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const [compareMode, setCompareMode] = useState(false);
  const [compareIndex, setCompareIndex] = useState(1);

  // Zoom & Pan state for primary viewer
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);

  // Fallback demo images if none provided
  const activeImages = images.length > 0 ? images : [
    {
      id: 'img-1',
      siteTag: 'cheek',
      siteName: 'Right Buccal Mucosa',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Right+Buccal+Mucosa+(Leukoplakia)',
      caption: 'Homogeneous white plaque on buccal mucosa with erythematous periphery',
    },
    {
      id: 'img-2',
      siteTag: 'tongue',
      siteName: 'Lateral Border of Tongue',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Lateral+Tongue+(Normal+Variant)',
      caption: 'Right lateral border of tongue, normal foliate papillae',
    },
    {
      id: 'img-3',
      siteTag: 'palate',
      siteName: 'Hard & Soft Palate',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Hard+Palate+(Smoker%27s+Palate)',
      caption: 'Cobblestone appearance with punctate red orifices',
    },
    {
      id: 'img-4',
      siteTag: 'gums',
      siteName: 'Lower Gingival Sulcus',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Lower+Gingiva+(Khaini+Pouch)',
      caption: 'Mucosal wrinkling in lower labial groove',
    },
    {
      id: 'img-5',
      siteTag: 'floor_of_mouth',
      siteName: 'Floor of Mouth',
      url: 'https://placehold.co/600x450/1e293b/f8fafc?text=Floor+of+Mouth',
      caption: 'Sublingual folds and salivary caruncles clear',
    },
  ];

  const currentImg = activeImages[activeIndex] || activeImages[0];
  const compareImg = activeImages[compareIndex] || activeImages[1] || activeImages[0];

  const handleZoomIn = () => setZoom((prev) => Math.min(3, prev + 0.25));
  const handleZoomOut = () => setZoom((prev) => Math.max(1, prev - 0.25));
  const handleRotate = () => setRotation((prev) => (prev + 90) % 360);
  const handleReset = () => {
    setZoom(1);
    setRotation(0);
  };

  return (
    <div className={`space-y-4 ${className}`}>
      {/* Top Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-3 bg-slate-900 text-white p-3.5 rounded-2xl border border-slate-800">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wider text-brand-teal">
            Clinical Image Viewer
          </span>
          <span className="text-slate-500">•</span>
          <span className="text-xs text-slate-300 font-mono">
            {currentImg.siteName}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {/* Zoom Controls */}
          <div className="flex items-center bg-slate-800 rounded-xl p-1 border border-slate-700">
            <button
              type="button"
              onClick={handleZoomIn}
              disabled={zoom >= 3}
              aria-label="Zoom in"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-40 min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <span className="px-2 font-mono text-xs text-slate-300 min-w-[42px] text-center">
              {Math.round(zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={handleZoomOut}
              disabled={zoom <= 1}
              aria-label="Zoom out"
              className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-slate-700 disabled:opacity-40 min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
          </div>

          {/* Rotate & Reset */}
          <button
            type="button"
            onClick={handleRotate}
            aria-label="Rotate image"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
            title="Rotate 90°"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={handleReset}
            aria-label="Reset zoom and rotation"
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 min-h-[36px] min-w-[36px] flex items-center justify-center transition-colors"
            title="Reset Zoom & Pan"
          >
            <RefreshCcw className="w-4 h-4" />
          </button>

          {/* Side-by-Side Compare Toggle */}
          <button
            type="button"
            onClick={() => setCompareMode(!compareMode)}
            aria-label="Toggle side-by-side compare"
            className={`px-3 py-1.5 rounded-xl text-xs font-bold flex items-center gap-1.5 border transition-all min-h-[36px] ${
              compareMode
                ? 'bg-brand-teal text-white border-brand-teal'
                : 'bg-slate-800 hover:bg-slate-700 text-slate-300 border-slate-700'
            }`}
          >
            <Columns2 className="w-4 h-4" />
            <span>{compareMode ? 'Exit Compare' : 'Compare Side-by-Side'}</span>
          </button>
        </div>
      </div>

      {/* Main Image Stage */}
      {!compareMode ? (
        /* Single View Mode with Zoom & Pan */
        <div
          data-testid="single-image-stage"
          className="relative bg-slate-950 rounded-3xl overflow-hidden border border-slate-800 flex items-center justify-center min-h-[380px] max-h-[500px]"
        >
          <div
            style={{
              transform: `scale(${zoom}) rotate(${rotation}deg)`,
              transition: 'transform 0.15s ease-out',
            }}
            className="cursor-grab active:cursor-grabbing max-w-full max-h-full flex items-center justify-center"
          >
            <img
              src={currentImg.url}
              alt={currentImg.siteName}
              className="max-h-[460px] w-auto object-contain rounded-xl select-none"
            />
          </div>

          {/* Image Tag Badge */}
          <div className="absolute top-4 left-4 z-10">
            <span className="px-3 py-1 rounded-xl bg-slate-900/90 text-white text-xs font-bold backdrop-blur-md border border-slate-700">
              Site: {currentImg.siteName}
            </span>
          </div>

          {/* Caption footer */}
          <div className="absolute bottom-3 inset-x-4 bg-slate-900/80 backdrop-blur-md p-2 rounded-xl border border-slate-800 text-center text-xs text-slate-300">
            {currentImg.caption}
          </div>
        </div>
      ) : (
        /* Side-by-Side Compare Mode */
        <div
          data-testid="side-by-side-stage"
          className="grid grid-cols-1 md:grid-cols-2 gap-4"
        >
          {/* Left Image View */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-700 font-bold">
              <span>Image A (Primary Inspection)</span>
              <select
                aria-label="Select Image A for comparison"
                value={activeIndex}
                onChange={(e) => setActiveIndex(Number(e.target.value))}
                className="px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 min-h-[36px]"
              >
                {activeImages.map((img, i) => (
                  <option key={img.id} value={i}>
                    {img.siteName}
                  </option>
                ))}
              </select>
            </div>
            <div className="bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 min-h-[300px] flex items-center justify-center relative">
              <img
                src={currentImg.url}
                alt={currentImg.siteName}
                className="max-h-[300px] w-auto object-contain select-none"
              />
              <span className="absolute top-3 left-3 bg-slate-900/90 text-white text-[11px] font-bold px-2 py-0.5 rounded border border-slate-700">
                {currentImg.siteName}
              </span>
            </div>
          </div>

          {/* Right Image View */}
          <div className="space-y-2">
            <div className="flex items-center justify-between text-xs text-slate-700 font-bold">
              <span>Image B (Comparative Reference)</span>
              <select
                aria-label="Select Image B for comparison"
                value={compareIndex}
                onChange={(e) => setCompareIndex(Number(e.target.value))}
                className="px-2 py-1 rounded-lg border border-slate-300 text-xs bg-white text-slate-800 min-h-[36px]"
              >
                {activeImages.map((img, i) => (
                  <option key={img.id} value={i}>
                    {img.siteName}
                  </option>
                ))}
              </select>
            </div>
            <div className="bg-slate-950 rounded-2xl overflow-hidden border border-slate-800 min-h-[300px] flex items-center justify-center relative">
              <img
                src={compareImg.url}
                alt={compareImg.siteName}
                className="max-h-[300px] w-auto object-contain select-none"
              />
              <span className="absolute top-3 left-3 bg-slate-900/90 text-amber-300 text-[11px] font-bold px-2 py-0.5 rounded border border-amber-500/50">
                {compareImg.siteName}
              </span>
            </div>
          </div>
        </div>
      )}

      {/* Thumbnail Navigation Strip */}
      <div className="space-y-1.5">
        <span className="text-xs font-bold text-slate-500 uppercase tracking-wider block">
          Oral Cavity Examination Sites ({activeImages.length}):
        </span>

        <div className="flex items-center gap-3 overflow-x-auto pb-2 scrollbar-thin">
          {activeImages.map((img, idx) => {
            const isSelected = activeIndex === idx;
            return (
              <button
                key={img.id}
                type="button"
                onClick={() => {
                  setActiveIndex(idx);
                  handleReset();
                }}
                className={`relative rounded-xl overflow-hidden border-2 transition-all shrink-0 p-0.5 ${
                  isSelected
                    ? 'border-brand-teal shadow-md ring-2 ring-brand-teal/30 scale-105'
                    : 'border-slate-200 hover:border-slate-300 opacity-80 hover:opacity-100'
                }`}
              >
                <img
                  src={img.url}
                  alt={img.siteName}
                  className="w-20 h-16 object-cover rounded-lg"
                />
                <span className="absolute bottom-0 inset-x-0 bg-slate-950/80 text-white text-[10px] truncate px-1 py-0.5 text-center">
                  {img.siteTag}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};

export default ImageGalleryCompare;
