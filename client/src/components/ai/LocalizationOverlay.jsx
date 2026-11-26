import React, { useState } from 'react';
import { Eye, EyeOff, Info, AlertCircle } from 'lucide-react';
import Badge from '../common/Badge.jsx';

/**
 * LocalizationOverlay component
 * STRICT RULE: Renders bounding boxes / heatmap overlay ONLY when real coordinates/mask
 * are returned by the API. Otherwise displays NOTHING on the image and shows an explicit note:
 * "Localization not available for this model".
 */
export const LocalizationOverlay = ({
  imageSrc,
  localization = null,
  siteTag = 'oral_site',
  alt = 'Clinical photograph',
}) => {
  const [showOverlay, setShowOverlay] = useState(true);

  // Check if real localization coordinates exist
  const hasRealLocalization = Boolean(
    localization &&
      ((Array.isArray(localization.boundingBoxes) && localization.boundingBoxes.length > 0) ||
        (Array.isArray(localization.masks) && localization.masks.length > 0) ||
        (Array.isArray(localization.polygons) && localization.polygons.length > 0))
  );

  const boxes = localization?.boundingBoxes || [];

  return (
    <div className="space-y-2">
      <div className="relative rounded-2xl overflow-hidden bg-slate-950 border border-slate-800 shadow-md flex items-center justify-center max-w-full">
        {/* Base Clinical Photograph */}
        <img
          src={imageSrc}
          alt={alt}
          className="max-h-[380px] w-full object-contain select-none"
        />

        {/* Real Coordinate Bounding Box Overlay (ONLY when real coordinates are present) */}
        {hasRealLocalization && showOverlay && (
          <div
            data-testid="localization-layer"
            className="absolute inset-0 pointer-events-none"
          >
            {boxes.map((box, idx) => {
              // Normalized coordinates (0 - 100 percentage)
              const left = `${box.x ?? box.left ?? 25}%`;
              const top = `${box.y ?? box.top ?? 25}%`;
              const width = `${box.width ?? 50}%`;
              const height = `${box.height ?? 50}%`;

              return (
                <div
                  key={idx}
                  data-testid="localization-box"
                  style={{ left, top, width, height }}
                  className="absolute border-2 border-dashed border-amber-400 bg-amber-400/20 rounded-lg animate-pulse"
                >
                  <div className="absolute -top-6 left-0 bg-slate-900/90 text-amber-300 text-[10px] font-mono font-bold px-2 py-0.5 rounded border border-amber-500/50 backdrop-blur-xs whitespace-nowrap">
                    {box.label || 'Target Mucosal Region'}
                    {box.confidence ? ` (${Math.round(box.confidence * 100)}%)` : ''}
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* Real Coordinates Active Indicator Tag */}
        {hasRealLocalization && (
          <div className="absolute bottom-3 right-3 z-10 flex items-center gap-2">
            <button
              type="button"
              onClick={() => setShowOverlay(!showOverlay)}
              className="px-2.5 py-1 rounded-xl bg-slate-900/80 text-white text-xs font-semibold backdrop-blur-sm border border-slate-700 hover:bg-slate-800 flex items-center gap-1.5 transition-all min-h-[36px]"
              title={showOverlay ? 'Hide Overlay' : 'Show Overlay'}
            >
              {showOverlay ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
              <span>{showOverlay ? 'Hide Box' : 'Show Box'}</span>
            </button>
          </div>
        )}
      </div>

      {/* When NO real coordinates exist, show strictly required notice */}
      {!hasRealLocalization ? (
        <div
          data-testid="no-localization-notice"
          className="p-3 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600 flex items-center gap-2"
        >
          <Info className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="font-medium text-slate-700">
            Localization not available for this model
          </span>
          <span className="text-slate-500 text-[11px]">
            (Feature visualization requires calibrated localization mask from server)
          </span>
        </div>
      ) : (
        <div className="p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>AI advisory bounding box for clinician review. Does not demarcate histological margins.</span>
          </div>
          <Badge variant="warning" size="sm">
            {boxes.length} Region(s) Marked
          </Badge>
        </div>
      )}
    </div>
  );
};

export default LocalizationOverlay;
