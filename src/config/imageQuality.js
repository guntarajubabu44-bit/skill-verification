export const imageQualityConfig = {
  // Blur detection: Laplacian variance threshold
  // Values below this threshold are considered blurry
  BLUR_THRESHOLD: 40.0,

  // Darkness detection: Mean luminance threshold (0 - 255)
  // Values below this are too dark for clinical visibility
  DARKNESS_THRESHOLD: 45.0,

  // Glare detection: Pixel brightness threshold (0 - 255) to consider a pixel "saturated"
  GLARE_PIXEL_VALUE: 250,

  // Glare ratio threshold: Fraction of total pixels that can be saturated before flagging glare
  GLARE_RATIO_THRESHOLD: 0.12, // 12%

  // Maximum allowed file size in bytes (10MB)
  MAX_FILE_SIZE_BYTES: 10 * 1024 * 1024,

  // Allowed MIME types
  ALLOWED_MIME_TYPES: ['image/jpeg', 'image/png', 'image/webp'],

  // Allowed per-site oral anatomy tags
  SITE_TAGS: ['tongue', 'cheek', 'palate', 'gums', 'floor_of_mouth', 'other'],
};
