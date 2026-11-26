import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Consent } from '../src/models/Consent.js';
import { Screening } from '../src/models/Screening.js';
import { ClinicalReview } from '../src/models/ClinicalReview.js';
import { AIResult } from '../src/models/AIResult.js';
import { env } from '../src/config/env.js';

describe('Phase 7: PHC Medical Officer Review & Decision Support API', () => {
  let moMadugula;
  let moMadugulaToken;
  let moChintapalli;
  let moChintapalliToken;
  let vhwUser;
  let patient;
  let screening;
  let aiResult;

  beforeEach(async () => {
    // 1. Create MOs for two different PHCs
    moMadugula = await User.create({
      username: 'mo.madugula',
      email: 'mo.madugula@gov.in',
      fullName: 'Dr. Ramesh Kumar',
      passwordHash: 'dummyhash',
      role: 'mo',
      status: 'active',
      phcId: 'PHC-MADUGULA',
    });

    moMadugulaToken = jwt.sign(
      { userId: moMadugula._id.toString(), role: 'mo', phcId: 'PHC-MADUGULA', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    moChintapalli = await User.create({
      username: 'mo.chintapalli',
      email: 'mo.chintapalli@gov.in',
      fullName: 'Dr. Suresh Reddy',
      passwordHash: 'dummyhash',
      role: 'mo',
      status: 'active',
      phcId: 'PHC-CHINTAPALLI',
    });

    moChintapalliToken = jwt.sign(
      { userId: moChintapalli._id.toString(), role: 'mo', phcId: 'PHC-CHINTAPALLI', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. Create VHW & Patient
    vhwUser = await User.create({
      username: 'vhw.sunita',
      email: 'sunita@vhw.in',
      fullName: 'VHW Sunita',
      passwordHash: 'dummyhash',
      role: 'vhw',
      status: 'active',
      phcId: 'PHC-MADUGULA',
    });

    patient = await Patient.create({
      patientCode: 'AD-GMD-000201',
      name: 'Raju Somulu',
      nameNormalized: 'raju somulu',
      approxAgeYears: 52,
      sex: 'male',
      address: { village: 'G. Madugula', mandal: 'G. Madugula', phc: 'PHC-MADUGULA' },
      registeredBy: vhwUser._id,
      isSynthetic: true,
    });

    await Consent.create({
      patientId: patient._id,
      purpose: 'examination',
      status: 'granted',
      capturedBy: vhwUser._id,
    });

    // 3. Create Screening assigned to PHC-MADUGULA
    screening = await Screening.create({
      patientId: patient._id,
      vhwId: vhwUser._id,
      phcId: 'PHC-MADUGULA',
      status: 'submitted',
      priorityHint: 'urgent',
      symptomsSnapshot: [{ symptom: 'ulcers' }],
      exposureSnapshot: [{ tobaccoUse: true }],
    });

    // 4. Create AI result in separate collection (AI advisory outcome)
    aiResult = await AIResult.create({
      screeningId: screening._id,
      patientId: patient._id,
      modelName: 'aarogya-drishti-demo-oral-v1',
      modelVersion: '2026.1',
      provider: 'demo',
      state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
      structuredFindings: {
        lesionObserved: true,
        mucosalSites: ['tongue'],
        morphology: ['erythroplakia'],
        qualityGatePassed: true,
        summaryNotes: 'Potential mucosal alteration detected.',
      },
    });
  });

  describe('1. Override of AI Stored Separately in Independent Collections', () => {
    it('should store MO clinical review in separate doctorReviews collection and preserve distinct AI findings', async () => {
      const reviewPayload = {
        action: 'disagree',
        aiStance: {
          aiResultId: aiResult._id.toString(),
          stance: 'disagree',
          rationale: 'Benign traumatic ulceration adjacent to fractured lower molar; no induration or malignancy.',
        },
        clinicalFindings: {
          lesionPresent: true,
          site: ['lateral_tongue'],
          clinicalImpression: 'Traumatic dental ulcer',
          urgencyLevel: 'routine',
        },
        decision: 'routine_monitoring',
        notes: 'Sharp tooth cusp smoothed. Review in 14 days if not resolved.',
      };

      const res = await request(app)
        .post(`/api/v1/screenings/${screening._id}/review`)
        .set('Authorization', `Bearer ${moMadugulaToken}`)
        .send(reviewPayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      const review = res.body.data;
      expect(review.action).toBe('disagree');
      expect(review.decision).toBe('routine_monitoring');
      expect(review.signatureHash).toBeDefined();
      expect(review.status).toBe('signed');
      expect(review.version).toBe(1);

      // Verify AIResult is in its own collection and untouched
      const aiDoc = await AIResult.findById(aiResult._id);
      expect(aiDoc).not.toBeNull();
      expect(aiDoc.state).toBe('SUSPICIOUS_FOR_CLINICAL_REVIEW');

      // Verify ClinicalReview is in doctorReviews collection
      const crDoc = await ClinicalReview.findById(review._id);
      expect(crDoc).not.toBeNull();
      expect(crDoc.decision).toBe('routine_monitoring');
      expect(crDoc.screeningId.toString()).toBe(screening._id.toString());

      // Verify screening status transitioned to reviewed
      const updatedScreening = await Screening.findById(screening._id);
      expect(updatedScreening.status).toBe('reviewed');
    });
  });

  describe('2. Signed Note Immutability & Versioned Amendments', () => {
    it('should reject direct database updates on signed clinical review documents', async () => {
      const review = await ClinicalReview.create({
        screeningId: screening._id,
        patientId: patient._id,
        reviewerId: moMadugula._id,
        reviewerPhcId: 'PHC-MADUGULA',
        action: 'agree',
        clinicalFindings: { impression: 'Leukoplakia' },
        decision: 'refer_to_specialist',
        notes: 'Signed baseline review note.',
        status: 'signed',
        isSigned: true,
        signatureHash: 'hash123',
        version: 1,
      });

      // Direct update of clinical fields on signed review must throw
      await expect(
        ClinicalReview.updateOne(
          { _id: review._id },
          { $set: { decision: 'routine_monitoring' } }
        )
      ).rejects.toThrow(/immutable/i);
    });

    it('should create an amendment as Version 2 with new cryptographic signature', async () => {
      // 1. Submit initial signed review
      const initialRes = await request(app)
        .post(`/api/v1/screenings/${screening._id}/review`)
        .set('Authorization', `Bearer ${moMadugulaToken}`)
        .send({
          action: 'agree',
          clinicalFindings: { impression: 'Suspicious ulcer' },
          decision: 'refer_to_specialist',
          notes: 'Referral for biopsy.',
        });

      expect(initialRes.status).toBe(201);
      const initialReview = initialRes.body.data;

      // 2. Amend the review note
      const amendPayload = {
        action: 'agree',
        clinicalFindings: { impression: 'Suspicious non-healing ulcer with induration' },
        decision: 'biopsy_recommended',
        notes: 'Amended after secondary examination with headlamp. Patient also reports 3-month duration.',
      };

      const amendRes = await request(app)
        .post(`/api/v1/reviews/${initialReview._id}/amend`)
        .set('Authorization', `Bearer ${moMadugulaToken}`)
        .send(amendPayload);

      expect(amendRes.status).toBe(201);
      const amendedReview = amendRes.body.data;
      expect(amendedReview.version).toBe(2);
      expect(amendedReview.parentReviewId).toBe(initialReview._id);
      expect(amendedReview.signatureHash).not.toBe(initialReview.signatureHash);
      expect(amendedReview.decision).toBe('biopsy_recommended');

      // Verify original note is marked superseded
      const oldReview = await ClinicalReview.findById(initialReview._id);
      expect(oldReview.status).toBe('superseded');
      expect(oldReview.isLatestVersion).toBe(false);
      expect(oldReview.isAmended).toBe(true);
    });
  });

  describe('3. Cross-PHC Access Denied', () => {
    it('should BLOCK an MO from another PHC with 403 Forbidden', async () => {
      // Screening belongs to PHC-MADUGULA; Doctor belongs to PHC-CHINTAPALLI
      const res = await request(app)
        .post(`/api/v1/screenings/${screening._id}/review`)
        .set('Authorization', `Bearer ${moChintapalliToken}`)
        .send({
          action: 'agree',
          clinicalFindings: { impression: 'Test' },
          decision: 'routine_monitoring',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('CROSS_PHC_ACCESS_DENIED');
      expect(res.body.error.messageTe).toBeDefined();
    });
  });

  describe('4. Review Queue Endpoint with PHC Scoping & SLA Age', () => {
    it('should return only screenings assigned to MO PHC and include SLA age and latest AI advisory', async () => {
      // Create screening for another PHC (Chintapalli)
      await Screening.create({
        patientId: patient._id,
        vhwId: vhwUser._id,
        phcId: 'PHC-CHINTAPALLI',
        status: 'submitted',
        priorityHint: 'routine',
      });

      const res = await request(app)
        .get('/api/v1/reviews/queue')
        .set('Authorization', `Bearer ${moMadugulaToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.queue).toBeDefined();

      const queue = res.body.data.queue;
      expect(queue.length).toBe(1);
      expect(queue[0].phcId).toBe('PHC-MADUGULA');
      expect(queue[0].slaAgeHours).toBeDefined();
      expect(queue[0].latestAIResult).toBeDefined();
      expect(queue[0].latestAIResult.state).toBe('SUSPICIOUS_FOR_CLINICAL_REVIEW');
    });
  });

  describe('5. Recapture Request and Referral Workflows', () => {
    it('should handle request-recapture action and set screening status to recapture_requested', async () => {
      const res = await request(app)
        .post(`/api/v1/screenings/${screening._id}/request-recapture`)
        .set('Authorization', `Bearer ${moMadugulaToken}`)
        .send({
          siteTags: ['tongue'],
          reason: 'Tongue lateral border obstructed by gauze in photo.',
          instructionsForVhw: 'Retract cheek with wooden spatula and use mobile flash.',
        });

      expect(res.status).toBe(201);
      expect(res.body.data.action).toBe('request_recapture');

      const updatedScreening = await Screening.findById(screening._id);
      expect(updatedScreening.status).toBe('recapture_requested');
    });

    it('should create a referral linked to the clinical review', async () => {
      const res = await request(app)
        .post(`/api/v1/screenings/${screening._id}/create-referral`)
        .set('Authorization', `Bearer ${moMadugulaToken}`)
        .send({
          specialty: 'surgical_oncology',
          priority: 'urgent',
          reasonText: 'Non-healing ulcer with suspected oral dysplasia for specialist biopsy.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.referralCode).toBeDefined();
      expect(res.body.data.specialty).toBe('surgical_oncology');
      expect(res.body.data.priority).toBe('urgent');
    });
  });
});
