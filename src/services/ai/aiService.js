import crypto from 'crypto';
import { AIResult } from '../../models/AIResult.js';
import { Screening } from '../../models/Screening.js';
import { ImageMeta } from '../../models/ImageMeta.js';
import { DemoModelAdapter } from './DemoModelAdapter.js';
import { GeminiProvider } from './GeminiProvider.js';
import { sanitizeStructuredFindings } from './aiSafetyFilter.js';
import { imageQualityConfig } from '../../config/imageQuality.js';
import * as storageService from '../storageService.js';
import * as auditService from '../auditService.js';
import { ApiError } from '../../utils/apiError.js';
import { env } from '../../config/env.js';
import { logger } from '../../utils/logger.js';

// Cache adapter instances
const demoAdapter = new DemoModelAdapter();
let geminiAdapter = null;

export const getProvider = (providerName = env.AI_PROVIDER) => {
  if (providerName === 'gemini') {
    if (!geminiAdapter) {
      geminiAdapter = new GeminiProvider();
    }
    return geminiAdapter;
  }
  if (!env.DEMO_DATA_ENABLED) {
    throw new ApiError(
      503,
      'DEMO_AI_DISABLED',
      'Demo AI inference is disabled. Configure an approved AI provider before requesting inference.',
      'డెమో AI విశ్లేషణ నిలిపివేయబడింది. విశ్లేషణకు ముందు ఆమోదిత AI ప్రొవైడర్‌ను కాన్ఫిగర్ చేయండి.'
    );
  }
  return demoAdapter;
};

/**
 * Pre-inference quality gate:
 * Inspects all screening images. If any image fails blur/darkness or no images exist,
 * reject immediately with IMAGE_INSUFFICIENT and DO NOT call the AI provider.
 */
export const evaluateQualityGate = (images = []) => {
  if (!images || images.length === 0) {
    return {
      passed: false,
      reason: 'No oral cavity images available for screening.',
      warnings: ['Missing required clinical oral photos.'],
    };
  }

  const failedImages = [];
  const allWarnings = [];

  for (const img of images) {
    const qa = img.qualityAssessment || {};
    if (qa.verdict === 'fail' || qa.isBlurry || qa.isDark) {
      failedImages.push(img.siteTag);
      if (qa.warnings && Array.isArray(qa.warnings)) {
        allWarnings.push(...qa.warnings.map((w) => `[${img.siteTag}] ${w}`));
      }
    }
  }

  if (failedImages.length > 0) {
    return {
      passed: false,
      reason: `Images for site(s) [${failedImages.join(', ')}] failed quality thresholds (excess blur or darkness).`,
      warnings: allWarnings,
      failedSites: failedImages,
    };
  }

  return {
    passed: true,
    reason: 'All images meet minimum Sharp contrast, focus, and illumination thresholds.',
    warnings: [],
    failedSites: [],
  };
};

/**
 * Execute AI inference with Pre-Inference Quality Gate and Safety Guardrails
 */
export const runInference = async ({ screeningId, providerName, options = {}, user = {} }) => {
  const startTime = Date.now();

  // 1. Fetch screening
  const screening = await Screening.findById(screeningId);
  if (!screening) {
    throw ApiError.notFound(
      'SCREENING_NOT_FOUND',
      'The requested screening record does not exist.',
      'స్క్రీనింగ్ రికార్డ్ కనుగొనబడలేదు.'
    );
  }

  // 2. Fetch associated clinical images
  const imageDocs = await ImageMeta.find({ screeningId: screening._id });

  // 3. PRE-INFERENCE QUALITY GATE
  const qualityGate = evaluateQualityGate(imageDocs);

  if (!qualityGate.passed) {
    logger.warn('Pre-inference quality gate failed. Rejecting without model call.', {
      screeningId,
      reason: qualityGate.reason,
    });

    // Save append-only AIResult with state IMAGE_INSUFFICIENT WITHOUT MODEL CALL
    const insufficientResult = await AIResult.create({
      screeningId: screening._id,
      patientId: screening.patientId,
      imageIds: imageDocs.map((img) => img._id),
      modelName: 'quality-gate-pre-filter',
      modelVersion: '1.0.0',
      provider: providerName || env.AI_PROVIDER,
      state: 'IMAGE_INSUFFICIENT',
      structuredFindings: {
        lesionObserved: false,
        mucosalSites: imageDocs.map((i) => i.siteTag),
        morphology: [],
        qualityGatePassed: false,
        qualityNotes: qualityGate.reason,
        bannedPhrasesDetected: [],
        summaryNotes: `Image quality insufficient: ${qualityGate.reason} Please request image recapture before clinician review.`,
      },
      confidence: null,
      localization: null, // STRICT RULE: null
      provenance: {
        inputHash: '',
        inferenceLatencyMs: Math.max(1, Date.now() - startTime),
        qualityGateThresholds: imageQualityConfig,
        environment: env.NODE_ENV,
      },
    });

    if (auditService && auditService.recordAuditEntry) {
      await auditService.recordAuditEntry({
        entityType: 'AIResult',
        entityId: insufficientResult._id,
        action: 'AI_QUALITY_GATE_FAILED',
        actorId: user._id || user.userId || 'SYSTEM',
        actorRole: user.role || 'system',
        patientId: screening.patientId,
        metadata: { screeningId, reason: qualityGate.reason },
      });
    }

    return insufficientResult;
  }

  // 4. QUALITY GATE PASSED: Load decrypted buffers and invoke InferenceProvider
  const provider = getProvider(providerName);

  const imagePayloads = [];
  const imageHashes = [];

  for (const img of imageDocs) {
    try {
      const buffer = await storageService.readPrivateFile(img.storageKey);
      imagePayloads.push({
        id: img._id,
        siteTag: img.siteTag,
        mimeType: img.fileMime,
        buffer,
      });
      imageHashes.push(img.sha256);
    } catch (err) {
      logger.error('Failed to read image from private storage', { storageKey: img.storageKey, err: err.message });
      throw ApiError.internal(
        'IMAGE_LOAD_ERROR',
        'Could not load clinical image from private encrypted store.',
        'ప్రైవేట్ స్టోరేజ్ నుండి చిత్రాన్ని లోడ్ చేయడం సాధ్యపడలేదు.'
      );
    }
  }

  // Compute input hash for reproducibility
  const inputHash = crypto
    .createHash('sha256')
    .update(screeningId.toString() + imageHashes.sort().join(''))
    .digest('hex');

  // 5. Invoke Provider
  const rawInference = await provider.analyze({
    images: imagePayloads,
    screening,
    options,
  });

  // 6. Apply Safety Output Filter
  const sanitizedFindings = sanitizeStructuredFindings(rawInference.structuredFindings || {});

  // 7. Persist to separate append-only AIResult collection
  const aiResult = await AIResult.create({
    screeningId: screening._id,
    patientId: screening.patientId,
    imageIds: imageDocs.map((img) => img._id),
    modelName: rawInference.modelName,
    modelVersion: rawInference.modelVersion,
    provider: provider.provider,
    state: rawInference.state,
    structuredFindings: sanitizedFindings,
    confidence: rawInference.confidence ?? null,
    localization: rawInference.localization ?? null, // STRICT RULE: null unless real coords
    provenance: {
      inputHash,
      inferenceLatencyMs: rawInference.latencyMs || Math.max(1, Date.now() - startTime),
      qualityGateThresholds: imageQualityConfig,
      environment: env.NODE_ENV,
    },
  });

  if (auditService && auditService.recordAuditEntry) {
    await auditService.recordAuditEntry({
      entityType: 'AIResult',
      entityId: aiResult._id,
      action: 'AI_INFERENCE_COMPLETED',
      actorId: user._id || user.userId || 'SYSTEM',
      actorRole: user.role || 'system',
      patientId: screening.patientId,
      metadata: {
        screeningId,
        provider: provider.provider,
        state: aiResult.state,
        hasBannedPhrases: sanitizedFindings.bannedPhrasesDetected?.length > 0,
      },
    });
  }

  return aiResult;
};

/**
 * Retrieve append-only history of AI runs for a given screening
 */
export const getAIResultsForScreening = async (screeningId) => {
  return AIResult.find({ screeningId }).sort({ timestamp: -1 });
};

/**
 * Return model card, safety filters, and provenance metadata
 */
export const getAIProvenance = () => {
  return {
    serviceName: 'Aarogya Drishti Oral Mucosa Advisory Inference Engine',
    version: '1.0.0',
    activeProvider: env.AI_PROVIDER,
    regulatoryDisclaimer:
      'NOT FOR CLINICAL USE. This advisory AI system does not confirm, rule out, or stage oral cancer. All triage recommendations require examination and histopathological confirmation by a qualified Medical Officer.',
    qualityGate: {
      blurThresholdLaplacian: imageQualityConfig.BLUR_THRESHOLD,
      darknessMeanLuminance: imageQualityConfig.DARKNESS_THRESHOLD,
      glareRatioThreshold: imageQualityConfig.GLARE_RATIO_THRESHOLD,
      rule: 'Any image failing quality thresholds causes an immediate IMAGE_INSUFFICIENT verdict without model execution.',
    },
    safetyFilters: {
      bannedPhrases: [
        'cancer confirmed',
        'cancer ruled out',
        'stage I-IV',
        'definitively diagnosed',
        'biopsy unnecessary',
        'malignant carcinoma confirmed',
      ],
      enforcement: 'Automated regex redaction and safety audit flagging prior to persistence.',
    },
    adapters: {
      demo: demoAdapter.getProvenance(),
      gemini: {
        modelName: env.AI_MODEL_NAME || 'gemini-1.5-flash',
        provider: 'gemini',
        promptSafety: 'Strict JSON schema response with clinical advisory constraints and zero-hallucination localization.',
      },
    },
  };
};
