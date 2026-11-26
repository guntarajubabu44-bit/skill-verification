import multer from 'multer';
import * as screeningService from '../services/screeningService.js';
import * as syncService from '../services/syncService.js';
import * as storageService from '../services/storageService.js';
import { Screening } from '../models/Screening.js';
import { ImageMeta } from '../models/ImageMeta.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { ApiError } from '../utils/apiError.js';

// Multer memory storage (buffer is validated and encrypted before writing to private disk)
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

export const multerUploadMiddleware = upload.single('image');

export const createScreeningHandler = async (req, res, next) => {
  try {
    const screening = await screeningService.createScreening(req.body, req.user);
    return sendSuccess(res, { screening }, 201);
  } catch (error) {
    next(error);
  }
};

export const uploadImageHandler = async (req, res, next) => {
  try {
    const { id } = req.params; // screeningId
    const { siteTag, annotationJson } = req.body;

    if (!req.file) {
      throw ApiError.badRequest('FILE_MISSING', 'Image file is required under form field "image".', 'చిత్రం ఫైల్ తప్పనిసరి.');
    }

    let parsedAnnotations = {};
    if (annotationJson) {
      try {
        parsedAnnotations = typeof annotationJson === 'string' ? JSON.parse(annotationJson) : annotationJson;
      } catch (e) {
        parsedAnnotations = { raw: annotationJson };
      }
    }

    const result = await screeningService.attachImageToScreening({
      screeningId: id,
      siteTag: siteTag || 'cheek',
      annotationJson: parsedAnnotations,
      buffer: req.file.buffer,
      user: req.user,
    });

    return sendSuccess(res, result, 201);
  } catch (error) {
    next(error);
  }
};

export const getSignedUrlHandler = async (req, res, next) => {
  try {
    const { imageId } = req.params;
    const imageMeta = await ImageMeta.findById(imageId);
    if (!imageMeta) {
      throw ApiError.notFound('IMAGE_NOT_FOUND', 'Image metadata record not found.', 'చిత్రం రికార్డు కనుగొనబడలేదు.');
    }

    const signedUrl = storageService.generateSignedImageUrl(imageMeta._id);
    return sendSuccess(res, { signedUrl, expiresInSeconds: 900 });
  } catch (error) {
    next(error);
  }
};

export const streamImageHandler = async (req, res, next) => {
  try {
    const { token } = req.query;
    if (!token) {
      throw ApiError.unauthorized('TOKEN_REQUIRED', 'Signed stream token is required.', 'ధృవీకరణ టోకెన్ అవసరం.');
    }

    const payload = storageService.verifySignedImageToken(token);
    const imageMeta = await ImageMeta.findById(payload.imageId);
    if (!imageMeta) {
      throw ApiError.notFound('IMAGE_NOT_FOUND', 'Image record not found.', 'చిత్రం రికార్డు కనుగొనబడలేదు.');
    }

    const decryptedBuffer = await storageService.readPrivateFile(imageMeta.storageKey);

    res.setHeader('Content-Type', imageMeta.fileMime || 'image/jpeg');
    res.setHeader('Content-Length', decryptedBuffer.length);
    res.setHeader('Cache-Control', 'private, no-cache, no-store, must-revalidate');
    return res.end(decryptedBuffer);
  } catch (error) {
    next(error);
  }
};

export const batchSyncHandler = async (req, res, next) => {
  try {
    const { items } = req.body;
    const syncSummary = await syncService.processBatchSync(items, req.user);
    return sendSuccess(res, syncSummary, 200);
  } catch (error) {
    next(error);
  }
};

export const getVhwTasksHandler = async (req, res, next) => {
  try {
    const tasks = await screeningService.getVhwTasks(req.user);
    return sendSuccess(res, tasks);
  } catch (error) {
    next(error);
  }
};

export const getScreeningByIdHandler = async (req, res, next) => {
  try {
    const { id } = req.params;
    const screening = await Screening.findOne({ _id: id, isDeleted: false })
      .populate('patientId', 'patientCode name approxAgeYears address sex symptoms')
      .populate('imageIds', 'siteTag fileMime qualityAssessment status createdAt');

    if (!screening) {
      throw ApiError.notFound('SCREENING_NOT_FOUND', 'Screening not found.', 'స్క్రీనింగ్ కనుగొనబడలేదు.');
    }

    return sendSuccess(res, { screening });
  } catch (error) {
    next(error);
  }
};
