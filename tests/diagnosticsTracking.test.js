import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Facility } from '../src/models/Facility.js';
import { Investigation } from '../src/models/Investigation.js';
import { ClinicalConclusion } from '../src/models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../src/models/TreatmentLinkage.js';
import { env } from '../src/config/env.js';

describe('Phase 10: Diagnostics and Treatment Tracking API', () => {
  let moUser;
  let moToken;
  let specialistUser;
  let specialistToken;
  let diagStaffUser;
  let diagStaffToken;
  let patientUser;
  let patientToken;
  let patient;
  let tertiaryFacility;

  beforeEach(async () => {
    // 1. Setup Medical Officer
    moUser = await User.create({
      username: 'mo.diagnostics',
      email: 'mo.diag@test.in',
      fullName: 'Dr. Suresh MO',
      passwordHash: 'dummyhash',
      role: 'mo',
      status: 'active',
      phcId: 'PHC-ARAKU',
    });

    moToken = jwt.sign(
      { userId: moUser._id.toString(), role: 'mo', phcId: 'PHC-ARAKU', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. Setup Specialist (Onco-Surgeon)
    specialistUser = await User.create({
      username: 'specialist.onco',
      email: 'onco.specialist@test.in',
      fullName: 'Dr. Padmavati Onco',
      passwordHash: 'dummyhash',
      role: 'specialist',
      specialty: 'Head & Neck Oncology',
      status: 'active',
    });

    specialistToken = jwt.sign(
      { userId: specialistUser._id.toString(), role: 'specialist', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 3. Setup Diagnostic Staff (Lab / Pathology Technician)
    diagStaffUser = await User.create({
      username: 'tech.pathology',
      email: 'tech.pathology@kgh.in',
      fullName: 'Venkat Lab Tech',
      passwordHash: 'dummyhash',
      role: 'diagnostic_staff',
      status: 'active',
    });

    diagStaffToken = jwt.sign(
      { userId: diagStaffUser._id.toString(), role: 'diagnostic_staff', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 4. Setup Patient
    patientUser = await User.create({
      username: 'patient.test',
      email: 'patient@test.in',
      fullName: 'G. Kondamma',
      passwordHash: 'dummyhash',
      role: 'patient',
      status: 'active',
    });

    patientToken = jwt.sign(
      { userId: patientUser._id.toString(), role: 'patient', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    patient = await Patient.create({
      patientCode: 'AD-ARK-00101',
      name: 'G. Kondamma',
      nameNormalized: 'g kondamma',
      approxAgeYears: 54,
      sex: 'female',
      phoneHash: 'samplephonehash',
      address: {
        district: 'Alluri Sitharama Raju',
        mandal: 'Araku Valley',
        village: 'Madagada',
        phc: 'PHC-ARAKU',
      },
      registeredBy: moUser._id,
      version: 1,
    });

    // 5. Setup Tertiary Oncology Facility
    tertiaryFacility = await Facility.create({
      code: 'FAC-KGH-VIZAG',
      name: 'King George Hospital & Regional Cancer Center',
      type: 'tertiary_cancer_center',
      district: 'Visakhapatnam',
      mandal: 'Maharanipeta',
      address: 'Collector Office Road, Maharanipeta, Visakhapatnam',
      specialties: ['Surgical Oncology', 'Radiation Oncology', 'Medical Oncology', 'Pathology'],
      isActive: true,
    });
  });

  describe('1. Investigation Ordering & State Machine Enforcement', () => {
    it('should order an investigation starting in advised state with stage timestamp', async () => {
      const res = await request(app)
        .post('/api/v1/investigations')
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          patientId: patient._id.toString(),
          type: 'biopsy',
          facilityId: tertiaryFacility._id.toString(),
          clinicalIndication: 'Exophytic ulcerative growth on lateral tongue border > 2cm',
          anatomicalSite: 'lateral_tongue',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('advised');
      expect(res.body.data.type).toBe('biopsy');
      expect(res.body.data.stageTimestamps.advisedAt).toBeDefined();
    });

    it('should REJECT illegal direct transition jumps (e.g. advised -> report_received)', async () => {
      const investigation = await Investigation.create({
        patientId: patient._id,
        orderedBy: moUser._id,
        facility: tertiaryFacility._id,
        type: 'biopsy',
        status: 'advised',
        stageTimestamps: { advisedAt: new Date() },
      });

      const res = await request(app)
        .patch(`/api/v1/investigations/${investigation._id}/status`)
        .set('Authorization', `Bearer ${diagStaffToken}`)
        .send({ targetStatus: 'report_received' });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('ILLEGAL_STATUS_TRANSITION');
    });

    it('should advance smoothly through valid state machine lifecycle: advised -> scheduled -> performed -> report_pending -> report_received -> clinician_reviewed -> next_action', async () => {
      const investigation = await Investigation.create({
        patientId: patient._id,
        orderedBy: moUser._id,
        facility: tertiaryFacility._id,
        type: 'histopathology',
        status: 'advised',
        stageTimestamps: { advisedAt: new Date() },
      });

      // Step A: advised -> scheduled
      const resA = await request(app)
        .patch(`/api/v1/investigations/${investigation._id}/status`)
        .set('Authorization', `Bearer ${diagStaffToken}`)
        .send({ targetStatus: 'scheduled' });
      expect(resA.status).toBe(200);
      expect(resA.body.data.status).toBe('scheduled');
      expect(resA.body.data.stageTimestamps.scheduledAt).toBeDefined();

      // Step B: scheduled -> performed
      const resB = await request(app)
        .patch(`/api/v1/investigations/${investigation._id}/status`)
        .set('Authorization', `Bearer ${diagStaffToken}`)
        .send({ targetStatus: 'performed' });
      expect(resB.status).toBe(200);
      expect(resB.body.data.status).toBe('performed');
      expect(resB.body.data.stageTimestamps.performedAt).toBeDefined();

      // Step C: performed -> report_pending
      const resC = await request(app)
        .patch(`/api/v1/investigations/${investigation._id}/status`)
        .set('Authorization', `Bearer ${diagStaffToken}`)
        .send({ targetStatus: 'report_pending' });
      expect(resC.status).toBe(200);
      expect(resC.body.data.status).toBe('report_pending');

      // Step D: Upload report file -> transitions to report_received
      const dummyPdfBuffer = Buffer.from('%PDF-1.4 DUMMY HISTOPATHOLOGY REPORT BIOPSY POSITIVE %%EOF');
      const resD = await request(app)
        .post(`/api/v1/investigations/${investigation._id}/report`)
        .set('Authorization', `Bearer ${diagStaffToken}`)
        .attach('report', dummyPdfBuffer, 'biopsy-report-001.pdf')
        .field('logisticsSummary', 'Specimen received: 1.5cm punch biopsy left lateral tongue; processing complete');

      expect(resD.status).toBe(200);
      expect(resD.body.data.status).toBe('report_received');
      expect(resD.body.data.report.storageKey).toBeDefined();
      expect(resD.body.data.report.sha256).toBeDefined();
      expect(resD.body.data.stageTimestamps.reportReceivedAt).toBeDefined();

      // Step E: Clinician Review (Specialist / MO) -> clinician_reviewed & next_action
      const resE = await request(app)
        .post(`/api/v1/investigations/${investigation._id}/review`)
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          clinicalFindings: 'Moderately differentiated squamous cell carcinoma confirmed on histology.',
          decision: 'malignancy_confirmed',
          nextAction: 'admit_surgical_oncology_wide_excision',
        });

      expect(resE.status).toBe(200);
      expect(resE.body.data.status).toBe('next_action');
      expect(resE.body.data.clinicianReview.signatureHash).toBeDefined();
      expect(resE.body.data.stageTimestamps.clinicianReviewedAt).toBeDefined();
      expect(resE.body.data.stageTimestamps.nextActionAt).toBeDefined();
    });
  });

  describe('2. Diagnostic Staff Role Restrictions & Permissions', () => {
    it('should BLOCK diagnostic staff from recording clinical reviews or final diagnoses', async () => {
      const investigation = await Investigation.create({
        patientId: patient._id,
        orderedBy: moUser._id,
        facility: tertiaryFacility._id,
        type: 'biopsy',
        status: 'report_received',
        stageTimestamps: {
          advisedAt: new Date(),
          reportReceivedAt: new Date(),
        },
      });

      // 1. Attempt status transition to clinician_reviewed
      const resStatus = await request(app)
        .patch(`/api/v1/investigations/${investigation._id}/status`)
        .set('Authorization', `Bearer ${diagStaffToken}`)
        .send({ targetStatus: 'clinician_reviewed' });

      expect(resStatus.status).toBe(403);
      expect(resStatus.body.error.code).toBe('DIAGNOSTIC_STAFF_RESTRICTION');

      // 2. Attempt post to review endpoint
      const resReview = await request(app)
        .post(`/api/v1/investigations/${investigation._id}/review`)
        .set('Authorization', `Bearer ${diagStaffToken}`)
        .send({
          clinicalFindings: 'Staff attempting diagnosis',
          decision: 'malignant',
        });

      expect(resReview.status).toBe(403);
    });

    it('should BLOCK patients or non-clinicians from ordering investigations', async () => {
      const res = await request(app)
        .post('/api/v1/investigations')
        .set('Authorization', `Bearer ${patientToken}`)
        .send({
          patientId: patient._id.toString(),
          type: 'ct',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('3. Category Enum Enforcement & Input Validation', () => {
    it('should REJECT invalid investigation types', async () => {
      const res = await request(app)
        .post('/api/v1/investigations')
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          patientId: patient._id.toString(),
          type: 'invalid_super_scan_type',
        });

      expect(res.status).toBe(400);
    });

    it('should REJECT invalid ClinicalConclusion category enums', async () => {
      const res = await request(app)
        .post('/api/v1/clinical-conclusions')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          patientId: patient._id.toString(),
          category: 'invalid_unrecognized_category',
          anatomicalSite: 'tongue',
          clinicalFindings: 'Suspicious ulcer',
        });

      expect(res.status).toBe(400);
    });
  });

  describe('4. Mandatory Pathology Link for Confirmed Malignancy', () => {
    it('should REJECT pathology_confirmed_malignancy when investigationId or pathologyReportRef is missing', async () => {
      const res = await request(app)
        .post('/api/v1/clinical-conclusions')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          patientId: patient._id.toString(),
          category: 'pathology_confirmed_malignancy',
          anatomicalSite: 'lateral_tongue',
          clinicalFindings: 'Attempting to confirm malignancy without pathology report',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('PATHOLOGY_REPORT_REQUIRED');
    });

    it('should REJECT pathology_confirmed_malignancy when referenced investigation lacks report file', async () => {
      const emptyInvestigation = await Investigation.create({
        patientId: patient._id,
        orderedBy: moUser._id,
        type: 'biopsy',
        status: 'advised',
      });

      const res = await request(app)
        .post('/api/v1/clinical-conclusions')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          patientId: patient._id.toString(),
          investigationId: emptyInvestigation._id.toString(),
          pathologyReportRef: 'PATH-LAB-REF-999',
          category: 'pathology_confirmed_malignancy',
          anatomicalSite: 'lateral_tongue',
          clinicalFindings: 'Biopsy report missing on server',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('PATHOLOGY_REPORT_REQUIRED');
    });

    it('should SUCCEED when valid biopsy report is referenced and generate tamper-evident signature', async () => {
      const verifiedInvestigation = await Investigation.create({
        patientId: patient._id,
        orderedBy: moUser._id,
        facility: tertiaryFacility._id,
        type: 'biopsy',
        status: 'report_received',
        report: {
          storageKey: 'clinical-media/uuid-biopsy-101.pdf',
          fileKey: 'clinical-media/uuid-biopsy-101.pdf',
          fileName: 'biopsy-kgh-101.pdf',
          mime: 'application/pdf',
          sha256: 'a1b2c3d4e5f67890123456789abcdef0123456789abcdef0123456789abcdef0',
          receivedAt: new Date(),
        },
      });

      const res = await request(app)
        .post('/api/v1/clinical-conclusions')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          patientId: patient._id.toString(),
          investigationId: verifiedInvestigation._id.toString(),
          pathologyReportRef: 'KGH-PATH-2026-8871',
          category: 'pathology_confirmed_malignancy',
          anatomicalSite: 'left_lateral_border_tongue',
          clinicalFindings: 'Invasive moderately differentiated squamous cell carcinoma (G2)',
          staging: {
            t: 'T2',
            n: 'N1',
            m: 'M0',
            stageGroup: 'Stage III',
          },
          provisionalRecommendation: 'Composite resection with unilateral neck dissection',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.signatureHash).toBeDefined();
      expect(res.body.data.signedByRole).toBe('specialist');
      expect(res.body.data.category).toBe('pathology_confirmed_malignancy');
    });
  });

  describe('5. Guard: AI Result Alone Can NEVER Create ClinicalConclusion', () => {
    it('should REJECT conclusion creation when triggered by source: ai or unauthenticated service', async () => {
      const res = await request(app)
        .post('/api/v1/clinical-conclusions')
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          patientId: patient._id.toString(),
          category: 'clinical_suspicion',
          anatomicalSite: 'cheek',
          clinicalFindings: 'AI model predicted 0.94 probability of malignancy',
          source: 'ai',
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('AI_CANNOT_CONCLUDE');
    });

    it('should BLOCK non-clinician roles (e.g. diagnostic_staff) from recording clinical conclusions', async () => {
      const res = await request(app)
        .post('/api/v1/clinical-conclusions')
        .set('Authorization', `Bearer ${diagStaffToken}`)
        .send({
          patientId: patient._id.toString(),
          category: 'screen_positive_abnormality',
          anatomicalSite: 'tongue',
          clinicalFindings: 'Lab technician note',
        });

      expect(res.status).toBe(403);
    });
  });

  describe('6. Cancer Treatment Linkage Tracking', () => {
    it('should create and update a cancer treatment linkage at tertiary facility', async () => {
      // 1. Create Treatment Linkage (surgery initiated)
      const resCreate = await request(app)
        .post('/api/v1/treatment-linkages')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          patientId: patient._id.toString(),
          facilityId: tertiaryFacility._id.toString(),
          treatmentType: 'surgery',
          status: 'initiated',
          initiationDate: new Date().toISOString(),
          treatingOncologist: 'Dr. Padmavati Onco',
          financialScheme: 'aarogyasri',
          notes: 'Pre-op workup complete; scheduled for surgical resection',
        });

      expect(resCreate.status).toBe(201);
      expect(resCreate.body.success).toBe(true);
      expect(resCreate.body.data.treatmentType).toBe('surgery');
      expect(resCreate.body.data.status).toBe('initiated');

      const linkageId = resCreate.body.data._id;

      // 2. Update status to completed with completion date
      const resUpdate = await request(app)
        .patch(`/api/v1/treatment-linkages/${linkageId}/status`)
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          status: 'completed',
          completionDate: new Date().toISOString(),
          notes: 'Wide excision with margin clearance achieved; referred for adjuvant radiotherapy evaluation',
        });

      expect(resUpdate.status).toBe(200);
      expect(resUpdate.body.data.status).toBe('completed');
      expect(resUpdate.body.data.completionDate).toBeDefined();

      // 3. Query Patient Treatment History
      const resHistory = await request(app)
        .get(`/api/v1/patients/${patient._id}/treatment-linkages`)
        .set('Authorization', `Bearer ${moToken}`);

      expect(resHistory.status).toBe(200);
      expect(resHistory.body.data.length).toBe(1);
      expect(resHistory.body.data[0].facility.name).toContain('King George Hospital');
    });
  });
});
