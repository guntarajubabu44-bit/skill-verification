import multer from 'multer';
import path from 'node:path';
import { AppError } from '../utils/appError.js';

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB
const MAX_FILE_COUNT = 5;

const ALLOWED_EXTENSIONS = new Set(['.pdf', '.png', '.jpg', '.jpeg', '.zip', '.md', '.txt']);

const ALLOWED_MIME_TYPES = new Set([
  'application/pdf',
  'image/png',
  'image/jpeg',
  'application/zip',
  'application/x-zip-compressed',
  'text/markdown',
  'text/plain',
]);

const storage = multer.memoryStorage();

const fileFilter = (_req, file, cb) => {
  const ext = path.extname(file.originalname).toLowerCase();
  const extensionMimeTypes = {
    '.pdf': ['application/pdf'], '.png': ['image/png'], '.jpg': ['image/jpeg'], '.jpeg': ['image/jpeg'],
    '.zip': ['application/zip', 'application/x-zip-compressed'], '.md': ['text/markdown', 'text/plain'], '.txt': ['text/plain'],
  };

  // Validate extension
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    return cb(
      new AppError(
        `File extension '${ext}' is not permitted. Allowed extensions: pdf, png, jpg, zip, md, txt.`,
        400
      ),
      false
    );
  }

  // Validate MIME type
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(
      new AppError(
        `MIME type '${file.mimetype}' is not permitted for file '${file.originalname}'.`,
        400
      ),
      false
    );
  }
  if (!extensionMimeTypes[ext]?.includes(file.mimetype)) return cb(new AppError('File extension and MIME type do not match.', 400), false);

  cb(null, true);
};

export const upload = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: MAX_FILE_COUNT,
  },
  fileFilter,
});

/**
 * Middleware handling array of files under field name 'files' (max 5)
 */
export const uploadSubmissionFiles = (req, res, next) => {
  const uploadMiddleware = upload.array('files', MAX_FILE_COUNT);

  uploadMiddleware(req, res, (err) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        return next(new AppError('File size exceeds the 10MB limit.', 400));
      }
      if (err.code === 'LIMIT_FILE_COUNT' || err.code === 'LIMIT_UNEXPECTED_FILE') {
        return next(new AppError(`You cannot upload more than ${MAX_FILE_COUNT} files.`, 400));
      }
      return next(new AppError(`File upload error: ${err.message}`, 400));
    }
    if (err) {
      return next(err);
    }
    for (const file of req.files || []) {
      const bytes = file.buffer;
      const ext = path.extname(file.originalname).toLowerCase();
      const signatures = {
        '.pdf': bytes.subarray(0, 5).toString() === '%PDF-',
        '.png': bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
        '.jpg': bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
        '.jpeg': bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
        '.zip': bytes.subarray(0, 4).toString() === 'PK\x03\x04' || bytes.subarray(0, 4).toString() === 'PK\x05\x06',
        '.md': !bytes.includes(0), '.txt': !bytes.includes(0),
      };
      if (!signatures[ext]) return next(new AppError(`File content does not match its '${ext}' extension.`, 400));
    }
    next();
  });
};

export default uploadSubmissionFiles;
