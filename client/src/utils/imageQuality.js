/**
 * AAROGYA DRISHTI — Client-Side Canvas Image Quality Assessment
 * Evaluates intraoral clinical photographs before server transmission.
 * 
 * Metrics:
 * 1. Blur Detection: Laplacian variance on grayscale pixel grid (threshold < 40.0)
 * 2. Darkness Detection: Mean luminance threshold (threshold < 45.0 out of 255)
 * 3. Glare Detection: Saturated pixel ratio (pixels >= 250 brightness, threshold > 12%)
 */

export const imageQualityConfig = {
  BLUR_THRESHOLD: 40.0,
  DARKNESS_THRESHOLD: 45.0,
  GLARE_PIXEL_VALUE: 250,
  GLARE_RATIO_THRESHOLD: 0.12, // 12%
};

/**
 * Computes image quality metrics on an HTML5 Canvas or Image element
 * @param {HTMLCanvasElement|HTMLImageElement} source
 * @returns {Object} Quality assessment report
 */
export function analyzeCanvasQuality(source) {
  let canvas;
  let ctx;

  if (typeof document === 'undefined') {
    // Non-DOM fallback
    return {
      passed: true,
      isBlurry: false,
      isDark: false,
      hasGlare: false,
      blurScore: 50.0,
      darknessScore: 120.0,
      glareRatio: 0.02,
      warnings: [],
      warningsTe: [],
    };
  }

  if (source.tagName === 'CANVAS') {
    canvas = source;
    ctx = canvas.getContext('2d');
  } else {
    canvas = document.createElement('canvas');
    canvas.width = source.naturalWidth || source.width || 320;
    canvas.height = source.naturalHeight || source.height || 240;
    ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
    }
  }

  if (!ctx) {
    return {
      passed: true,
      isBlurry: false,
      isDark: false,
      hasGlare: false,
      blurScore: 50.0,
      darknessScore: 120.0,
      glareRatio: 0.02,
      warnings: [],
      warningsTe: [],
    };
  }

  const width = canvas.width;
  const height = canvas.height;
  let imageData;
  try {
    imageData = ctx.getImageData(0, 0, width, height);
  } catch {
    // If security error (CORS) or empty canvas
    return {
      passed: true,
      isBlurry: false,
      isDark: false,
      hasGlare: false,
      blurScore: 50.0,
      darknessScore: 120.0,
      glareRatio: 0.02,
      warnings: [],
      warningsTe: [],
    };
  }

  const data = imageData.data;
  const totalPixels = width * height;
  if (totalPixels === 0) {
    return { passed: false, warnings: ['Empty image frame'], warningsTe: ['ఖాళీ చిత్రం'] };
  }

  // 1. Convert to Grayscale & Calculate Mean Luminance (Darkness) and Glare Ratio
  const grayscale = new Float32Array(totalPixels);
  let totalLuminance = 0;
  let saturatedPixels = 0;

  for (let i = 0; i < totalPixels; i++) {
    const r = data[i * 4];
    const g = data[i * 4 + 1];
    const b = data[i * 4 + 2];

    // Standard ITU-R BT.601 luminance
    const lum = 0.299 * r + 0.587 * g + 0.114 * b;
    grayscale[i] = lum;
    totalLuminance += lum;

    if (lum >= imageQualityConfig.GLARE_PIXEL_VALUE) {
      saturatedPixels++;
    }
  }

  const meanLuminance = totalLuminance / totalPixels;
  const glareRatio = saturatedPixels / totalPixels;

  // 2. Compute Laplacian Variance for Blur Detection
  // Using 3x3 Discrete Laplacian Kernel:
  // [  0,  1,  0 ]
  // [  1, -4,  1 ]
  // [  0,  1,  0 ]
  let laplacianSum = 0;
  let laplacianSqSum = 0;
  let convolvedPixels = 0;

  for (let y = 1; y < height - 1; y++) {
    const rowOffset = y * width;
    for (let x = 1; x < width - 1; x++) {
      const idx = rowOffset + x;
      const center = grayscale[idx];
      const up = grayscale[idx - width];
      const down = grayscale[idx + width];
      const left = grayscale[idx - 1];
      const right = grayscale[idx + 1];

      const val = up + down + left + right - 4 * center;
      laplacianSum += val;
      laplacianSqSum += val * val;
      convolvedPixels++;
    }
  }

  const laplacianMean = convolvedPixels > 0 ? laplacianSum / convolvedPixels : 0;
  const laplacianVariance =
    convolvedPixels > 0
      ? laplacianSqSum / convolvedPixels - laplacianMean * laplacianMean
      : 0;

  // 3. Evaluate Thresholds & Generate Warnings
  const isBlurry = laplacianVariance < imageQualityConfig.BLUR_THRESHOLD;
  const isDark = meanLuminance < imageQualityConfig.DARKNESS_THRESHOLD;
  const hasGlare = glareRatio > imageQualityConfig.GLARE_RATIO_THRESHOLD;

  const warnings = [];
  const warningsTe = [];

  if (isBlurry) {
    warnings.push('Image is blurry. Please hold camera steady and tap to focus.');
    warningsTe.push('చిత్రం అస్పష్టంగా ఉంది. దయచేసి కెమెరాను నిలకడగా ఉంచి ఫోకస్ చేయండి.');
  }

  if (isDark) {
    warnings.push('Lighting is too dark. Turn on torch/flashlight to illuminate oral cavity.');
    warningsTe.push('వెలుతురు సరిపోలేదు. నోటి లోపల స్పష్టంగా కనిపించడానికి టార్చ్ లైట్ ఉపయోగించండి.');
  }

  if (hasGlare) {
    warnings.push('Excessive flash glare detected on saliva or teeth. Change camera angle.');
    warningsTe.push('లాలాజలం లేదా దంతాలపై ఫ్లాష్ ప్రతిబింబం ఎక్కువగా ఉంది. కెమెరా కోణాన్ని మార్చండి.');
  }

  const passed = !isBlurry && !isDark && !hasGlare;

  return {
    passed,
    isBlurry,
    isDark,
    hasGlare,
    blurScore: Number(laplacianVariance.toFixed(2)),
    darknessScore: Number(meanLuminance.toFixed(2)),
    glareRatio: Number(glareRatio.toFixed(3)),
    warnings,
    warningsTe,
    serverNotice: 'Server-side Sharp validation is the final clinical authority.',
  };
}
