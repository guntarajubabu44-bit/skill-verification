import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Facility } from '../src/models/Facility.js';
import { Patient } from '../src/models/Patient.js';
import { Consent } from '../src/models/Consent.js';
import { Screening } from '../src/models/Screening.js';
import { ImageMeta } from '../src/models/ImageMeta.js';
import { Referral } from '../src/models/Referral.js';
import { Slot } from '../src/models/Slot.js';
import { Appointment } from '../src/models/Appointment.js';
import { Investigation } from '../src/models/Investigation.js';
import { AIResult } from '../src/models/AIResult.js';
import { ClinicalReview } from '../src/models/ClinicalReview.js';
import { FollowUpTask } from '../src/models/FollowUpTask.js';
import { env } from '../src/config/env.js';
import { hashData } from '../src/utils/cryptoUtils.js';

describe('Phase 14: End-to-End 15-Step Clinical Journey & Resilience Test Suite', () => {
  // Actors
  let vhwUser, vhwToken;
  let moUser, moToken;
  let crossMoUser, crossMoToken;
  let specialistUser, specialistToken;
  let diagnosticUser, diagnosticToken;
  let navigatorUser, navigatorToken;
  let districtAdminUser, districtAdminToken;
  let adminUser, adminToken;

  // Facilities
  let facilityPHC;
  let facilityKGH;

  // Image buffers
  let sharpSharpImageBuffer;
  let blurryImageBuffer;

  beforeAll(async () => {
    sharpSharpImageBuffer = await sharp({
      create: {
        width: 200,
        height: 200,
        channels: 3,
        background: { r: 210, g: 140, b: 120 },
      },
    })
      .composite([
        {
          input: Buffer.from(
            '<svg><circle cx="100" cy="100" r="40" fill="#ffffff" /><rect x="20" y="20" width="40" height="40" fill="#000000" /></svg>'
          ),
          top: 0,
          left: 0,
        },
      ])
      .jpeg()
      .toBuffer();

    blurryImageBuffer = await sharp({
      create: {
        width: 100,
        height: 100,
        channels: 3,
        background: { r: 128, g: 128, b: 128 },
      },
    })
      .blur(25)
      .jpeg()
      .toBuffer();
  });

  beforeEach(async () => {
    // 1. Facilities
    facilityPHC = await Facility.create({
      name: 'Primary Health Centre G. Madugula',
      code: 'PHC-GMADUGULA',
      type: 'phc',
      district: 'Alluri Sitharama Raju',
      mandal: 'G. Madugula',
      isActive: true,
    });

    facilityKGH = await Facility.create({
      name: 'King George Hospital Regional Cancer Centre',
      code: 'FAC-KGH-VIZAG',
      type: 'tertiary_cancer_center',
      district: 'Visakhapatnam',
      mandal: 'Maharanipeta',
      isActive: true,
    });

    // 2. Users & Tokens
    vhwUser = await User.create({
      username: 'vhw.lakshmi',
      email: 'vhw.lakshmi@test.in',
      fullName: 'Kumari Lakshmi',
      passwordHash: 'dummyhash',
      role: 'vhw',
      status: 'active',
      phcId: 'PHC-GMADUGULA',
    });
    vhwToken = jwt.sign(
      { userId: vhwUser._id.toString(), role: 'vhw', phcId: 'PHC-GMADUGULA', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    moUser = await User.create({
      username: 'mo.srinivas',
      email: 'mo.srinivas@test.in',
      fullName: 'Dr. K. Srinivas',
      passwordHash: 'dummyhash',
      role: 'mo',
      status: 'active',
      phcId: 'PHC-GMADUGULA',
    });
    moToken = jwt.sign(
      { userId: moUser._id.toString(), role: 'mo', phcId: 'PHC-GMADUGULA', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    crossMoUser = await User.create({
      username: 'mo.cross',
      email: 'mo.cross@test.in',
      fullName: 'Dr. Cross PHC Officer',
      passwordHash: 'dummyhash',
      role: 'mo',
      status: 'active',
      phcId: 'PHC-OTHER-DISTRICT',
    });
    crossMoToken = jwt.sign(
      { userId: crossMoUser._id.toString(), role: 'mo', phcId: 'PHC-OTHER-DISTRICT', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    specialistUser = await User.create({
      username: 'specialist.ramana',
      email: 'specialist.ramana@test.in',
      fullName: 'Dr. V. Ramana Rao',
      passwordHash: 'dummyhash',
      role: 'specialist',
      status: 'active',
      facilityId: facilityKGH._id,
      specialty: 'Head & Neck Surgical Oncology',
    });
    specialistToken = jwt.sign(
      { userId: specialistUser._id.toString(), role: 'specialist', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    diagnosticUser = await User.create({
      username: 'diagnostic.appala',
      email: 'diagnostic.appala@test.in',
      fullName: 'S. Appala Naidu',
      passwordHash: 'dummyhash',
      role: 'diagnostic_staff',
      status: 'active',
      facilityId: facilityKGH._id,
    });
    diagnosticToken = jwt.sign(
      { userId: diagnosticUser._id.toString(), role: 'diagnostic_staff', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    navigatorUser = await User.create({
      username: 'navigator.chitti',
      email: 'navigator.chitti@test.in',
      fullName: 'M. Chittibabu',
      passwordHash: 'dummyhash',
      role: 'navigator',
      status: 'active',
    });
    navigatorToken = jwt.sign(
      { userId: navigatorUser._id.toString(), role: 'navigator', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    districtAdminUser = await User.create({
      username: 'dmho.officer',
      email: 'dmho.officer@test.in',
      fullName: 'DM&HO Paderu',
      passwordHash: 'dummyhash',
      role: 'district_admin',
      status: 'active',
    });
    districtAdminToken = jwt.sign(
      { userId: districtAdminUser._id.toString(), role: 'district_admin', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );

    adminUser = await User.create({
      username: 'admin.super',
      email: 'admin.super@test.in',
      fullName: 'State Admin',
      passwordHash: 'dummyhash',
      role: 'admin',
      status: 'active',
    });
    adminToken = jwt.sign(
      { userId: adminUser._id.toString(), role: 'admin', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '1h' }
    );
  });

  describe('Part A: The 15-Step Clinical Journey (End-to-End)', () => {
    it('should execute the full 15-step clinical journey seamlessly from screening intake to treatment linkage and audit', async () => {
      // ----------------------------------------------------
      // STEP 1: Duplicate check & Patient Registration
      // ----------------------------------------------------
      const dupRes = await request(app)
        .post('/api/v1/patients/check-duplicates')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Korra Devudu',
          approxAgeYears: 46,
          village: 'Nurmati',
          phone: '9491234567',
        });

      expect(dupRes.status).toBe(200);
      expect(dupRes.body.data.hasDuplicates).toBe(false);

      const regRes = await request(app)
        .post('/api/v1/patients')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Korra Devudu',
          approxAgeYears: 46,
          sex: 'male',
          phone: '9491234567',
          address: {
            village: 'Nurmati',
            mandal: 'G. Madugula',
            phc: 'PHC-GMADUGULA',
          },
          exposures: [
            { type: 'chewing_tobacco', durationYears: 18, frequencyPerDay: 6, current: true },
          ],
          symptoms: [{ type: 'white_patch', site: 'left buccal mucosa' }],
          consent: {
            purpose: 'examination',
            language: 'te',
            givenBy: 'patient',
          },
        });

      expect(regRes.status).toBe(201);
      const patientId = regRes.body.data.patient._id;
      const patientCode = regRes.body.data.patient.patientCode;
      expect(patientCode).toBeDefined();

      // ----------------------------------------------------
      // STEP 2: Informed Consent Capture (Intraoral Imaging)
      // ----------------------------------------------------
      const consentImg = await request(app)
        .post(`/api/v1/patients/${patientId}/consent`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          purpose: 'imaging',
          language: 'te',
          givenBy: 'patient',
        });

      expect(consentImg.status).toBe(201);
      expect(consentImg.body.success).toBe(true);

      // ----------------------------------------------------
      // STEP 3: Screening Creation & Quality Image Upload
      // ----------------------------------------------------
      const scrRes = await request(app)
        .post('/api/v1/screenings')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          patientId,
          priorityHint: 'urgent',
          symptomsSnapshot: ['white_patch'],
          exposureSnapshot: ['tobacco'],
          notes: 'White patch on left cheek for 6 months. (SYNTHETIC DEMO)',
        });

      expect(scrRes.status).toBe(201);
      const screeningId = scrRes.body.data.screening._id;

      const imgRes = await request(app)
        .post(`/api/v1/screenings/${screeningId}/images`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .field('siteTag', 'cheek')
        .attach('image', sharpSharpImageBuffer, 'left_cheek.jpg');

      expect(imgRes.status).toBe(201);
      expect(imgRes.body.data.qualityAssessment.verdict).toBe('pass');

      // ----------------------------------------------------
      // STEP 4: AI Inference Execution
      // ----------------------------------------------------
      const aiRes = await request(app)
        .post(`/api/v1/screenings/${screeningId}/analyze`)
        .set('Authorization', `Bearer ${vhwToken}`);

      expect(aiRes.status).toBe(201);
      expect(aiRes.body.data.state).toBe('SUSPICIOUS_FOR_CLINICAL_REVIEW');
      expect(aiRes.body.data.disclaimer).toContain('NOT FOR CLINICAL USE');

      // ----------------------------------------------------
      // STEP 5: AI Model Card and Provenance Retrieval
      // ----------------------------------------------------
      const provRes = await request(app).get('/api/v1/ai/provenance');
      expect(provRes.status).toBe(200);
      expect(provRes.body.data.regulatoryDisclaimer).toContain('NOT FOR CLINICAL USE');
      expect(provRes.body.data.safetyFilters.bannedPhrases).toContain('cancer confirmed');

      // ----------------------------------------------------
      // STEP 6: Medical Officer Review Queue Retrieval
      // ----------------------------------------------------
      const queueRes = await request(app)
        .get('/api/v1/reviews/queue?phcId=PHC-GMADUGULA')
        .set('Authorization', `Bearer ${moToken}`);

      expect(queueRes.status).toBe(200);
      const items = queueRes.body.data.queue;
      expect(items.some((item) => item.screeningId.toString() === screeningId.toString())).toBe(true);

      // ----------------------------------------------------
      // STEP 7: MO Signs Clinical Review Note
      // ----------------------------------------------------
      const revRes = await request(app)
        .post(`/api/v1/screenings/${screeningId}/review`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          action: 'agree',
          decision: 'refer_to_specialist',
          clinicalFindings: 'Suspicious 2cm non-scrapable leukoplakia with induration on left buccal mucosa.',
          notes: 'Referral to Surgical Oncology at KGH Vizag advised. (SYNTHETIC DEMO)',
        });

      expect(revRes.status).toBe(201);
      expect(revRes.body.data.status).toBe('signed');
      expect(revRes.body.data.signatureHash).toBeDefined();

      // ----------------------------------------------------
      // STEP 8: Create Referral from Review
      // ----------------------------------------------------
      const refRes = await request(app)
        .post(`/api/v1/screenings/${screeningId}/create-referral`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          toFacilityId: facilityKGH._id.toString(),
          specialty: 'surgical_oncology',
          priority: 'urgent',
          reasonText: 'Urgent evaluation of indurated leukoplakia for biopsy.',
        });

      expect(refRes.status).toBe(201);
      const referralId = refRes.body.data._id;
      expect(refRes.body.data.referralCode).toBeDefined();

      // ----------------------------------------------------
      // STEP 9: Referral Acceptance, Slot & Appointment Booking
      // ----------------------------------------------------
      await request(app)
        .patch(`/api/v1/referrals/${referralId}/status`)
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({ status: 'accepted', note: 'Referral confirmed by oncology desk' });

      // 2. Create Slot (active window: starting in 5 minutes)
      const slotStart = new Date(Date.now() + 5 * 60 * 1000);
      const slotEnd = new Date(Date.now() + 35 * 60 * 1000);

      const slotRes = await request(app)
        .post('/api/v1/specialist/slots')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          startTime: slotStart.toISOString(),
          endTime: slotEnd.toISOString(),
        });

      expect(slotRes.status).toBe(201);
      const slotId = slotRes.body.data._id;

      const bookRes = await request(app)
        .post('/api/v1/appointments/book')
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          slotId,
          referralId,
          patientId,
          screeningId,
          type: 'video',
        });

      expect(bookRes.status).toBe(201);
      const appointmentId = bookRes.body.data._id;

      await request(app)
        .patch(`/api/v1/referrals/${referralId}/status`)
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send({ status: 'appointment_booked' });

      // ----------------------------------------------------
      // STEP 10: Video Room Token Issuance
      // ----------------------------------------------------
      const tokenRes = await request(app)
        .get(`/api/v1/appointments/${appointmentId}/video-token`)
        .set('Authorization', `Bearer ${specialistToken}`);

      expect(tokenRes.status).toBe(200);
      expect(tokenRes.body.data.roomToken).toBeDefined();
      expect(tokenRes.body.data.roomName).toBeDefined();

      // ----------------------------------------------------
      // STEP 11: Specialist Consultation Outcome
      // ----------------------------------------------------
      const outcomeRes = await request(app)
        .post(`/api/v1/appointments/${appointmentId}/outcome`)
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          clinicalNotes: 'High-risk leukoplakia with induration confirmed via telemedicine examination.',
          outcome: 'biopsy_required',
          nextAction: 'Perform incisional punch biopsy at Regional Cancer Centre',
        });

      expect(outcomeRes.status).toBe(201);
      expect(outcomeRes.body.data.nextAction).toBe('Perform incisional punch biopsy at Regional Cancer Centre');

      // ----------------------------------------------------
      // STEP 12: Attendance and Bilingual Referral Slip
      // ----------------------------------------------------
      const attendRes = await request(app)
        .patch(`/api/v1/referrals/${referralId}/status`)
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({ status: 'attended', note: 'Patient attended oncology clinic' });

      expect(attendRes.status).toBe(200);

      const slipRes = await request(app)
        .get(`/api/v1/referrals/${referralId}/slip`)
        .set('Authorization', `Bearer ${moToken}`);

      expect(slipRes.status).toBe(200);
      expect(slipRes.body.data.instructions.en).toBeDefined();
      expect(slipRes.body.data.instructions.te).toBeDefined();

      // ----------------------------------------------------
      // STEP 13: Biopsy Order, Progression & Report Upload
      // ----------------------------------------------------
      const orderRes = await request(app)
        .post('/api/v1/investigations')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          patientId,
          referralId,
          type: 'biopsy',
          facilityId: facilityKGH._id.toString(),
          clinicalIndication: 'Oral leukoplakia with induration',
          anatomicalSite: 'Left buccal mucosa',
        });

      expect(orderRes.status).toBe(201);
      const investigationId = orderRes.body.data._id;

      await request(app)
        .patch(`/api/v1/investigations/${investigationId}/status`)
        .set('Authorization', `Bearer ${diagnosticToken}`)
        .send({ targetStatus: 'scheduled' });

      await request(app)
        .patch(`/api/v1/investigations/${investigationId}/status`)
        .set('Authorization', `Bearer ${diagnosticToken}`)
        .send({ targetStatus: 'performed' });

      await request(app)
        .patch(`/api/v1/investigations/${investigationId}/status`)
        .set('Authorization', `Bearer ${diagnosticToken}`)
        .send({ targetStatus: 'report_pending' });

      const reportRes = await request(app)
        .post(`/api/v1/investigations/${investigationId}/report`)
        .set('Authorization', `Bearer ${diagnosticToken}`)
        .field('summaryText', 'Punch biopsy shows moderate to severe epithelial dysplasia. Clear margins recommended. (SYNTHETIC REPORT - NOT FOR CLINICAL USE)')
        .field('pathologyReportRef', 'KGH-PATH-2026-9901')
        .attach('report', Buffer.from('%PDF-1.4 simulated pathology report'), 'pathology_report.pdf');

      expect(reportRes.status).toBe(200);
      expect(reportRes.body.success).toBe(true);

      // ----------------------------------------------------
      // STEP 14: Clinical Conclusion & Treatment Linkage
      // ----------------------------------------------------
      const conclRes = await request(app)
        .post('/api/v1/clinical-conclusions')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          patientId,
          referralId,
          investigationId,
          pathologyReportRef: 'KGH-PATH-2026-9901',
          category: 'precancer',
          anatomicalSite: 'Left buccal mucosa',
          clinicalFindings: 'Histologically confirmed moderate-severe epithelial dysplasia.',
          icdCode: 'K13.21',
        });

      expect(conclRes.status).toBe(201);
      const conclusionId = conclRes.body.data._id;

      const treatRes = await request(app)
        .post('/api/v1/treatment-linkages')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          patientId,
          conclusionId,
          facilityId: facilityKGH._id.toString(),
          treatmentType: 'surgery',
          status: 'initiated',
          initiationDate: new Date().toISOString(),
          treatingOncologist: 'Dr. V. Ramana Rao',
          notes: 'Scheduled for surgical wide local excision. (SYNTHETIC DEMO)',
        });

      expect(treatRes.status).toBe(201);
      expect(treatRes.body.success).toBe(true);

      // ----------------------------------------------------
      // STEP 15: Longitudinal Timeline & Audit Chain Verification
      // ----------------------------------------------------
      const timeRes = await request(app)
        .get(`/api/v1/patients/${patientId}/timeline`)
        .set('Authorization', `Bearer ${moToken}`);

      expect(timeRes.status).toBe(200);
      expect(timeRes.body.success).toBe(true);
      const events = timeRes.body.data.events;
      expect(events.length).toBeGreaterThanOrEqual(4);

      for (let i = 1; i < events.length; i++) {
        expect(new Date(events[i].timestamp).getTime()).toBeGreaterThanOrEqual(
          new Date(events[i - 1].timestamp).getTime()
        );
      }

      const auditRes = await request(app)
        .get('/api/v1/audit/verify-chain')
        .set('Authorization', `Bearer ${adminToken}`);

      expect(auditRes.status).toBe(200);
      expect(auditRes.body.success).toBe(true);
      expect(auditRes.body.data.isValid).toBe(true);
      expect(auditRes.body.data.totalEntries).toBeGreaterThan(0);
    });
  });

  describe('Part B: System Resilience & Error/Failure Handling', () => {
    let dummyPatient;

    beforeEach(async () => {
      dummyPatient = await Patient.create({
        patientCode: 'AD-ERR-99999',
        name: 'Error Test Patient',
        nameNormalized: 'error test patient',
        approxAgeYears: 50,
        sex: 'female',
        phoneHash: 'hashdummyphone999',
        address: {
          village: 'Kujjeli',
          mandal: 'Araku Valley',
          phc: 'PHC-ARAKU',
        },
        registeredBy: moUser._id,
        version: 1,
      });
    });

    test('Failure 1: Unauthorized Cross-PHC Access Denied without Break-Glass', async () => {
      const res = await request(app)
        .get(`/api/v1/patients/${dummyPatient._id}/timeline`)
        .set('Authorization', `Bearer ${crossMoToken}`); // Assigned to PHC-OTHER-DISTRICT

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('BREAK_GLASS_REASON_REQUIRED');
    });

    test('Failure 2: Pre-inference quality gate blocks blurry image without model invocation', async () => {
      const scr = await Screening.create({
        patientId: dummyPatient._id,
        capturedBy: vhwUser._id,
        phcId: 'PHC-GMADUGULA',
      });

      const imgRes = await request(app)
        .post(`/api/v1/screenings/${scr._id}/images`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .field('siteTag', 'cheek')
        .attach('image', blurryImageBuffer, 'blurry.jpg');

      expect(imgRes.status).toBe(201);
      expect(imgRes.body.data.qualityAssessment.verdict).toBe('fail');

      const aiRes = await request(app)
        .post(`/api/v1/screenings/${scr._id}/analyze`)
        .set('Authorization', `Bearer ${vhwToken}`);

      expect(aiRes.status).toBe(201);
      expect(aiRes.body.data.state).toBe('IMAGE_INSUFFICIENT');
      expect(aiRes.body.data.confidence).toBeNull();
    });

    test('Failure 3: Duplicate Patient Detection on Phone Hash', async () => {
      await Patient.create({
        patientCode: 'AD-GMD-00999',
        name: 'Duplicate Candidate',
        nameNormalized: 'duplicate candidate',
        approxAgeYears: 46,
        sex: 'male',
        phoneHash: hashData('9491234567'),
        address: {
          village: 'Nurmati',
          mandal: 'G. Madugula',
          phc: 'PHC-GMADUGULA',
        },
        registeredBy: vhwUser._id,
        version: 1,
      });

      const dupRes = await request(app)
        .post('/api/v1/patients/check-duplicates')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Duplicate Candidate',
          approxAgeYears: 46,
          village: 'Nurmati',
          phone: '9491234567',
        });

      expect(dupRes.status).toBe(200);
      expect(dupRes.body.data.hasDuplicates).toBe(true);
      expect(dupRes.body.data.candidates.length).toBeGreaterThan(0);
    });

    test('Failure 4: Double-Booking / Slot Conflict Rejection (409 Conflict)', async () => {
      const start = new Date(Date.now() + 3600000 * 10);
      const end = new Date(Date.now() + 3600000 * 10.5);

      const slot = await Slot.create({
        specialistId: specialistUser._id,
        startTime: start,
        endTime: end,
        status: 'booked',
      });

      const res = await request(app)
        .post('/api/v1/appointments/book')
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          slotId: slot._id.toString(),
          patientId: dummyPatient._id.toString(),
          type: 'video',
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('SLOT_ALREADY_BOOKED');
    });

    test('Failure 5: Language Negotiation Returns Telugu Error Message for 404', async () => {
      const res = await request(app)
        .get('/api/v1/nonexistent-endpoint-test')
        .set('Accept-Language', 'te');

      expect(res.status).toBe(404);
      expect(res.headers['content-language']).toBe('te');
      expect(res.body.error.messageTe).toBeDefined();
      expect(res.body.error.message).toContain('అభ్యర్థించిన మార్గం');
    });

    test('Failure 6: District Admin Blocked from Patient Records (DPDP Minimization)', async () => {
      const res = await request(app)
        .get(`/api/v1/patients/${dummyPatient._id}`)
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    test('Failure 7: Offline sync replay is idempotent and safely replayed', async () => {
      await Consent.create({
        patientId: dummyPatient._id,
        purpose: 'examination',
        status: 'granted',
        capturedBy: vhwUser._id,
      });

      const syncItem = {
        idempotencyKey: 'offline-e2e-replay-uuid-1',
        clientId: 'client-replay-e2e',
        action: 'create_screening',
        clientVersion: 1,
        payload: {
          patientId: dummyPatient._id.toString(),
          notes: 'Replayed offline item from remote tribal hamlet',
        },
      };

      const firstRes = await request(app)
        .post('/api/v1/sync/batch')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({ items: [syncItem] });

      expect(firstRes.status).toBe(200);
      expect(firstRes.body.data.applied).toBe(1);

      // Replay identical batch
      const replayRes = await request(app)
        .post('/api/v1/sync/batch')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({ items: [syncItem] });

      expect(replayRes.status).toBe(200);
      expect(replayRes.body.data.applied).toBe(1);
      expect(replayRes.body.data.results[0].isReplay).toBe(true);
    });

    test('Failure 8: Doctor override of AI stored separately in independent collections', async () => {
      const scr = await Screening.create({
        patientId: dummyPatient._id,
        capturedBy: vhwUser._id,
        phcId: 'PHC-GMADUGULA',
        status: 'submitted',
      });

      const ai = await AIResult.create({
        screeningId: scr._id,
        patientId: dummyPatient._id,
        modelName: 'aarogya-vision-mobilenetv3-v1.4',
        modelVersion: '1.4',
        provider: 'demo',
        state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        confidence: 0.92,
        structuredFindings: {
          lesionObserved: true,
          mucosalSites: ['cheek'],
          morphology: ['erythroplakia'],
          qualityGatePassed: true,
        },
      });

      // Doctor overrides AI and records benign trauma
      const reviewRes = await request(app)
        .post(`/api/v1/screenings/${scr._id}/review`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          action: 'disagree',
          aiStance: {
            aiResultId: ai._id.toString(),
            stance: 'disagree',
            rationale: 'Traumatic dental mucosal injury, smooth borders, not erythroplakia.',
          },
          clinicalFindings: {
            lesionPresent: true,
            site: ['cheek'],
            clinicalImpression: 'Traumatic cheek bite',
            urgencyLevel: 'routine',
          },
          decision: 'routine_monitoring',
          notes: 'Advised saline gargle and follow-up in 2 weeks. (SYNTHETIC DEMO)',
        });

      expect(reviewRes.status).toBe(201);
      expect(reviewRes.body.data.action).toBe('disagree');
      expect(reviewRes.body.data.decision).toBe('routine_monitoring');

      // AIResult must remain completely untouched
      const originalAi = await AIResult.findById(ai._id);
      expect(originalAi.confidence).toBe(0.92);
      expect(originalAi.state).toBe('SUSPICIOUS_FOR_CLINICAL_REVIEW');
    });

    test('Failure 9: Missed appointment records coded barrier and spawns urgent navigator follow-up task', async () => {
      const res = await request(app)
        .post('/api/v1/navigator/missed-reasons')
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send({
          patientId: dummyPatient._id.toString(),
          codedReason: 'distance_terrain_barrier',
          freeTextReason: 'Flash flood submerged hill stream between Nurmati and Paderu road.',
          resolutionPlan: 'Deploy ITDA 4x4 ambulance when water level subsides.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      const task = await FollowUpTask.findOne({
        patientId: dummyPatient._id,
        taskType: 'missed_visit_followup',
      });
      expect(task).toBeDefined();
      expect(task.priority).toBe('urgent');
    });

    test('Failure 10: Failed upload / empty payload rejection without valid image file', async () => {
      const scr = await Screening.create({
        patientId: dummyPatient._id,
        capturedBy: vhwUser._id,
        phcId: 'PHC-GMADUGULA',
      });

      const res = await request(app)
        .post(`/api/v1/screenings/${scr._id}/images`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .field('siteTag', 'cheek'); // no file attached

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('FILE_MISSING');
    });

    test('Failure 11: Invalid slot creation in the past is rejected', async () => {
      const pastStart = new Date(Date.now() - 3600000).toISOString();
      const pastEnd = new Date(Date.now() - 1800000).toISOString();

      const res = await request(app)
        .post('/api/v1/specialist/slots')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          startTime: pastStart,
          endTime: pastEnd,
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('PAST_SLOT_INVALID');
    });
  });
});
