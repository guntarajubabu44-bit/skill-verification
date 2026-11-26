import sharp from 'sharp';
import { imageQualityConfig } from '../config/imageQuality.js';
import { ApiError } from '../utils/apiError.js';

/**
 * Validates file MIME and Magic Bytes
 */
export const validateImageBuffer = (buffer, claimedMime = '') => {
  if (!buffer || buffer.length === 0) {
    throw ApiError.badRequest('EMPTY_FILE', 'Uploaded file buffer is empty.', 'అప్‌లోడ్ చేసిన ఫైల్ ఖాళీగా ఉంది.');
  }

  if (buffer.length > imageQualityConfig.MAX_FILE_SIZE_BYTES) {
    throw ApiError.badRequest(
      'FILE_TOO_LARGE',
      `File size exceeds maximum limit of ${imageQualityConfig.MAX_FILE_SIZE_BYTES / (1024 * 1024)}MB.`,
      `ఫైల్ పరిమాణం గరిష్ట పరిమితిని మించిపోయింది.`
    );
  }

  // Magic Bytes Check
  const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
  const isPng =
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47;
  const isWebp =
    buffer.length >= 12 &&
    buffer.toString('ascii', 0, 4) === 'RIFF' &&
    buffer.toString('ascii', 8, 12) === 'WEBP';

  if (!isJpeg && !isPng && !isWebp) {
    throw ApiError.badRequest(
      'INVALID_MAGIC_BYTES',
      'File signature does not match allowed image formats (JPEG, PNG, WebP).',
      'ఫైల్ సంతకం అనుమతించబడిన చిత్ర ఫార్మాట్‌లతో సరిపోలడం లేదు.'
    );
  }

  let detectedMime = 'image/jpeg';
  if (isPng) detectedMime = 'image/png';
  if (isWebp) detectedMime = 'image/webp';

  return {
    valid: true,
    detectedMime,
    sizeBytes: buffer.length,
  };
};

/**
 * Analyzes image quality using Sharp:
 * 1. Blur via Laplacian variance
 * 2. Darkness via Mean Luminance
 * 3. Glare via Saturated-Pixel Ratio
 */
export const analyzeImageQuality = async (imageBuffer) => {
  const warnings = [];

  // 1. Grayscale raw pixels for luminance & glare
  const { data: grayPixels } = await sharp(imageBuffer)
    .grayscale()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const totalPixels = grayPixels.length;
  let sumLuma = 0;
  let saturatedCount = 0;

  for (let i = 0; i < totalPixels; i++) {
    const val = grayPixels[i];
    sumLuma += val;
    if (val >= imageQualityConfig.GLARE_PIXEL_VALUE) {
      saturatedCount++;
    }
  }

  const meanLuminance = totalPixels > 0 ? sumLuma / totalPixels : 0;
  const glareRatio = totalPixels > 0 ? saturatedCount / totalPixels : 0;

  const isDark = meanLuminance < imageQualityConfig.DARKNESS_THRESHOLD;
  const hasGlare = glareRatio > imageQualityConfig.GLARE_RATIO_THRESHOLD;

  if (isDark) {
    warnings.push('Image is underexposed/too dark for oral clinical assessment.');
  }

  if (hasGlare) {
    warnings.push('Excessive flash glare / whiteout saturation detected on mucosa.');
  }

  // 2. Blur detection via 3x3 Laplacian variance
  const laplacianKernel = {
    width: 3,
    height: 3,
    kernel: [
      0,  1, 0,
      1, -4, 1,
      0,  1, 0,
    ],
  };

  const { data: laplacianPixels } = await sharp(imageBuffer)
    .grayscale()
    .convolve(laplacianKernel)
    .raw()
    .toBuffer({ resolveWithObject: true });

  let lapSum = 0;
  for (let i = 0; i < laplacianPixels.length; i++) {
    lapSum += laplacianPixels[i];
  }
  const lapMean = lapSum / laplacianPixels.length;

  let varSum = 0;
  for (let i = 0; i < laplacianPixels.length; i++) {
    varSum += Math.pow(laplacianPixels[i] - lapMean, 2);
  }
  const blurScore = laplacianPixels.length > 0 ? varSum / laplacianPixels.length : 0;

  const isBlurry = blurScore < imageQualityConfig.BLUR_THRESHOLD;
  if (isBlurry) {
    warnings.push('Image is blurry or out of focus. Please refocus on the mucosal lesion.');
  }

  // 3. Verdict
  let verdict = 'pass';
  if (isBlurry || isDark) {
    verdict = 'fail';
  } else if (hasGlare) {
    verdict = 'warn';
  }

  return {
    blurScore: Math.round(blurScore * 100) / 100,
    isBlurry,
    meanLuminance: Math.round(meanLuminance * 10) / 10,
    isDark,
    glareRatio: Math.round(glareRatio * 1000) / 1000,
    hasGlare,
    verdict,
    warnings,
  };
};
