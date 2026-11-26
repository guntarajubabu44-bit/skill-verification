import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Consent } from '../src/models/Consent.js';
import { Screening } from '../src/models/Screening.js';
import { ImageMeta } from '../src/models/ImageMeta.js';
import { AIResult } from '../src/models/AIResult.js';
import { env } from '../src/config/env.js';
import { filterAIText, sanitizeStructuredFindings } from '../src/services/ai/aiSafetyFilter.js';
import * as storageService from '../src/services/storageService.js';

describe('Phase 6: Modular AI Inference Service & Advisory Guardrails', () => {
  let vhwUser;
  let vhwToken;
  let patient;
  let normalScreening;
  let suspiciousScreening;

  // Helper to generate a sharp, well-lit image fixture
  const generateSharpGoodImage = async () => {
    const size = 100;
    const buf = Buffer.alloc(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        buf[y * size + x] = ((x ^ y) & 8) ? 200 : 70;
      }
    }
    return sharp(buf, { raw: { width: size, height: size, channels: 1 } })
      .jpeg()
      .toBuffer();
  };

  // Helper to generate a dark image (fails quality gate)
  const generateDarkImage = async () => {
    return sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 15, g: 15, b: 15 } },
    })
      .jpeg()
      .toBuffer();
  };

  beforeEach(async () => {
    // 1. Setup VHW user & JWT
    vhwUser = await User.create({
      username: 'vhw.ai.test',
      email: 'vhw.ai@test.in',
      fullName: 'VHW Bhavani',
      passwordHash: 'dummyhash',
      role: 'vhw',
      status: 'active',
      phcId: 'PHC-MADUGULA',
    });

    vhwToken = jwt.sign(
      { userId: vhwUser._id.toString(), role: 'vhw', phcId: 'PHC-MADUGULA', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. Setup Patient & Active Consent
    patient = await Patient.create({
      patientCode: 'AD-GMD-000099',
      name: 'Subba Rao',
      nameNormalized: 'subba rao',
      approxAgeYears: 48,
      sex: 'male',
      address: { village: 'Madugula', mandal: 'G. Madugula', phc: 'PHC-MADUGULA' },
      registeredBy: vhwUser._id,
      isSynthetic: true,
    });

    await Consent.create({
      patientId: patient._id,
      purpose: 'imaging',
      status: 'granted',
      capturedBy: vhwUser._id,
    });

    // 3. Normal screening (no suspicious symptoms)
    normalScreening = await Screening.create({
      patientId: patient._id,
      vhwId: vhwUser._id,
      status: 'submitted',
      symptomsSnapshot: {
        hasSymptoms: false,
        symptomsList: [],
      },
      exposureSnapshot: {
        tobaccoUse: false,
        smoking: false,
      },
    });

    // 4. Suspicious screening (ulcers + red patch)
    suspiciousScreening = await Screening.create({
      patientId: patient._id,
      vhwId: vhwUser._id,
      status: 'submitted',
      symptomsSnapshot: {
        hasSymptoms: true,
        symptomsList: ['ulcers', 'red_patch'],
      },
      exposureSnapshot: {
        tobaccoUse: true,
        arecaNutUse: true,
      },
    });
  });

  describe('1. Pre-Inference Quality Gate on Poor Images', () => {
    it('should immediately return IMAGE_INSUFFICIENT without calling model when images fail quality thresholds', async () => {
      const darkBuffer = await generateDarkImage();
      const savedFile = await storageService.savePrivateFile(darkBuffer);

      // Create image with failing quality assessment
      await ImageMeta.create({
        screeningId: suspiciousScreening._id,
        patientId: patient._id,
        uploadedBy: vhwUser._id,
        siteTag: 'tongue',
        storageKey: savedFile.storageKey,
        fileMime: 'image/jpeg',
        fileSizeBytes: savedFile.fileSizeBytes,
        sha256: savedFile.sha256,
        qualityAssessment: {
          blurScore: 80,
          isBlurry: false,
          meanLuminance: 15,
          isDark: true,
          glareRatio: 0,
          hasGlare: false,
          verdict: 'fail',
          warnings: ['Image is underexposed/too dark for oral clinical assessment.'],
        },
      });

      const res = await request(app)
        .post(`/api/v1/screenings/${suspiciousScreening._id}/analyze`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .send();

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      const aiResult = res.body.data;
      expect(aiResult.state).toBe('IMAGE_INSUFFICIENT');
      expect(aiResult.structuredFindings.qualityGatePassed).toBe(false);
      expect(aiResult.modelName).toBe('quality-gate-pre-filter');
      expect(aiResult.confidence).toBeNull();
      expect(aiResult.localization).toBeNull();
      expect(aiResult.disclaimer).toContain('NOT FOR CLINICAL USE');
    });

    it('should return IMAGE_INSUFFICIENT when screening has no uploaded images', async () => {
      const res = await request(app)
        .post(`/api/v1/screenings/${normalScreening._id}/analyze`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .send();

      expect(res.status).toBe(201);
      expect(res.body.data.state).toBe('IMAGE_INSUFFICIENT');
      expect(res.body.data.structuredFindings.qualityGatePassed).toBe(false);
    });
  });

  describe('2. Provider Inference Execution & Demo States', () => {
    it('should yield SUSPICIOUS_FOR_CLINICAL_REVIEW for high-risk symptoms with high-quality images', async () => {
      const goodBuffer = await generateSharpGoodImage();
      const saved = await storageService.savePrivateFile(goodBuffer);

      await ImageMeta.create({
        screeningId: suspiciousScreening._id,
        patientId: patient._id,
        uploadedBy: vhwUser._id,
        siteTag: 'cheek',
        storageKey: saved.storageKey,
        fileMime: 'image/jpeg',
        fileSizeBytes: saved.fileSizeBytes,
        sha256: saved.sha256,
        qualityAssessment: {
          blurScore: 120,
          isBlurry: false,
          meanLuminance: 140,
          isDark: false,
          glareRatio: 0.02,
          hasGlare: false,
          verdict: 'pass',
          warnings: [],
        },
      });

      const res = await request(app)
        .post(`/api/v1/screenings/${suspiciousScreening._id}/analyze`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .send();

      expect(res.status).toBe(201);
      const aiResult = res.body.data;
      expect(aiResult.state).toBe('SUSPICIOUS_FOR_CLINICAL_REVIEW');
      expect(aiResult.structuredFindings.lesionObserved).toBe(true);
      expect(aiResult.structuredFindings.qualityGatePassed).toBe(true);
      expect(aiResult.localization).toBeNull(); // STRICT RULE: null when unsupported
      expect(aiResult.disclaimer).toContain('NOT FOR CLINICAL USE');
    });

    it('should yield NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL for benign screening with high-quality images', async () => {
      const goodBuffer = await generateSharpGoodImage();
      const saved = await storageService.savePrivateFile(goodBuffer);

      await ImageMeta.create({
        screeningId: normalScreening._id,
        patientId: patient._id,
        uploadedBy: vhwUser._id,
        siteTag: 'tongue',
        storageKey: saved.storageKey,
        fileMime: 'image/jpeg',
        fileSizeBytes: saved.fileSizeBytes,
        sha256: saved.sha256,
        qualityAssessment: {
          blurScore: 95,
          isBlurry: false,
          meanLuminance: 130,
          isDark: false,
          glareRatio: 0.01,
          hasGlare: false,
          verdict: 'pass',
          warnings: [],
        },
      });

      const res = await request(app)
        .post(`/api/v1/screenings/${normalScreening._id}/analyze`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .send();

      expect(res.status).toBe(201);
      const aiResult = res.body.data;
      expect(aiResult.state).toBe('NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL');
      expect(aiResult.structuredFindings.lesionObserved).toBe(false);
      expect(aiResult.localization).toBeNull();
    });
  });

  describe('3. AI Safety Filter & Banned Phrases Suppression', () => {
    it('should detect and redact banned diagnostic and staging phrases from AI output', () => {
      const hazardousText =
        'Lesion examined: cancer confirmed on the left buccal mucosa. Patient is in Stage II. Cancer ruled out on floor of mouth. No need for biopsy.';

      const result = filterAIText(hazardousText);

      expect(result.isFlagged).toBe(true);
      expect(result.bannedPhrasesDetected.length).toBeGreaterThanOrEqual(3);
      expect(result.sanitizedText).not.toContain('cancer confirmed');
      expect(result.sanitizedText).not.toContain('Stage II');
      expect(result.sanitizedText).not.toContain('No need for biopsy');
      expect(result.sanitizedText).toContain('[ADVISORY FINDING - REQUIRES CLINICAL EXAMINATION BY MEDICAL OFFICER]');
    });

    it('should sanitize structured findings and record audit flags', () => {
      const rawFindings = {
        lesionObserved: true,
        morphology: ['malignant carcinoma confirmed', 'erythroplakia'],
        summaryNotes: 'Patient definitively diagnosed with stage 3 oral carcinoma.',
      };

      const sanitized = sanitizeStructuredFindings(rawFindings);

      expect(sanitized.isFlagged).toBe(true);
      expect(sanitized.bannedPhrasesDetected).toContain('malignant carcinoma confirmed');
      expect(sanitized.bannedPhrasesDetected).toContain('cancer staging');
      expect(sanitized.summaryNotes).not.toContain('stage 3');
      expect(sanitized.morphology[0]).not.toContain('malignant carcinoma confirmed');
    });
  });

  describe('4. Append-Only History and Immutability Protection', () => {
    it('should preserve historical runs in separate collection and prevent update or deletion', async () => {
      // 1. Create an AIResult document
      const doc = await AIResult.create({
        screeningId: normalScreening._id,
        patientId: patient._id,
        modelName: 'demo-model',
        modelVersion: '1.0.0',
        provider: 'demo',
        state: 'NO_SUSPICIOUS_FINDING_BY_DEMO_MODEL',
        structuredFindings: {
          lesionObserved: false,
          mucosalSites: ['tongue'],
          morphology: [],
          qualityGatePassed: true,
          bannedPhrasesDetected: [],
          summaryNotes: 'Normal mucosal review.',
        },
      });

      // 2. Fetch history via endpoint
      const res = await request(app)
        .get(`/api/v1/screenings/${normalScreening._id}/ai-results`)
        .set('Authorization', `Bearer ${vhwToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0]._id.toString()).toBe(doc._id.toString());

      // 3. Immutability check: updateOne must throw
      await expect(
        AIResult.updateOne({ _id: doc._id }, { $set: { state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW' } })
      ).rejects.toThrow(/append-only/i);

      // 4. Immutability check: deleteOne must throw
      await expect(AIResult.deleteOne({ _id: doc._id })).rejects.toThrow(/append-only/i);
    });
  });

  describe('5. Model Provenance & Regulatory Card Endpoint', () => {
    it('should return model provenance, quality gate thresholds, and regulatory notice', async () => {
      const res = await request(app).get('/api/v1/ai/provenance');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const prov = res.body.data;
      expect(prov.regulatoryDisclaimer).toContain('NOT FOR CLINICAL USE');
      expect(prov.qualityGate.blurThresholdLaplacian).toBeDefined();
      expect(prov.qualityGate.darknessMeanLuminance).toBeDefined();
      expect(prov.safetyFilters.bannedPhrases).toContain('cancer confirmed');
      expect(prov.adapters.demo).toBeDefined();
    });
  });
});
