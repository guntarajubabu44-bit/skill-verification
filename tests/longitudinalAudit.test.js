import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Consent } from '../src/models/Consent.js';
import { Screening } from '../src/models/Screening.js';
import { AIResult } from '../src/models/AIResult.js';
import { ClinicalReview } from '../src/models/ClinicalReview.js';
import { Referral } from '../src/models/Referral.js';
import { Investigation } from '../src/models/Investigation.js';
import { ClinicalConclusion } from '../src/models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../src/models/TreatmentLinkage.js';
import { Facility } from '../src/models/Facility.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { verifyAuditChain } from '../src/services/auditService.js';
import { env } from '../src/config/env.js';

describe('Phase 11: Longitudinal Record, Break-Glass Gate & Hash-Chained Audit API', () => {
  let adminUser;
  let adminToken;
  let assignedMoUser;
  let assignedMoToken;
  let unassignedMoUser;
  let unassignedMoToken;
  let vhwUser;
  let vhwToken;
  let patientUser;
  let patientToken;
  let patient;
  let facility;

  beforeEach(async () => {
    // 1. Admin
    adminUser = await User.create({
      username: 'admin.audit',
      email: 'admin.audit@test.in',
      fullName: 'System District Administrator',
      passwordHash: 'dummyhash',
      role: 'admin',
      status: 'active',
    });

    adminToken = jwt.sign(
      { userId: adminUser._id.toString(), role: 'admin', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. Assigned MO (PHC-CHINTAPALLI)
    assignedMoUser = await User.create({
      username: 'mo.chintapalli',
      email: 'mo.chintapalli@test.in',
      fullName: 'Dr. Chintapalli MO',
      passwordHash: 'dummyhash',
      role: 'mo',
      phcId: 'PHC-CHINTAPALLI',
      status: 'active',
    });

    assignedMoToken = jwt.sign(
      { userId: assignedMoUser._id.toString(), role: 'mo', phcId: 'PHC-CHINTAPALLI', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 3. Unassigned MO (PHC-PADERU)
    unassignedMoUser = await User.create({
      username: 'mo.paderu',
      email: 'mo.paderu@test.in',
      fullName: 'Dr. Paderu Cross MO',
      passwordHash: 'dummyhash',
      role: 'mo',
      phcId: 'PHC-PADERU',
      status: 'active',
    });

    unassignedMoToken = jwt.sign(
      { userId: unassignedMoUser._id.toString(), role: 'mo', phcId: 'PHC-PADERU', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 4. Assigned VHW
    vhwUser = await User.create({
      username: 'vhw.korukonda',
      email: 'vhw.korukonda@test.in',
      fullName: 'Laxmi VHW',
      passwordHash: 'dummyhash',
      role: 'vhw',
      village: 'Korukonda',
      status: 'active',
    });

    vhwToken = jwt.sign(
      { userId: vhwUser._id.toString(), role: 'vhw', village: 'Korukonda', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 5. Patient
    patient = await Patient.create({
      patientCode: 'AD-CHIN-0099',
      name: 'B. Subbamma',
      nameNormalized: 'b subbamma',
      approxAgeYears: 56,
      sex: 'female',
      phoneHash: 'samplephonehash99',
      address: {
        district: 'Alluri Sitharama Raju',
        mandal: 'Chintapalli',
        village: 'Korukonda',
        phc: 'PHC-CHINTAPALLI',
      },
      registeredBy: vhwUser._id,
      version: 1,
    });

    patientUser = await User.create({
      username: 'patient.subbamma',
      email: 'subbamma@test.in',
      fullName: 'B. Subbamma',
      passwordHash: 'dummyhash',
      role: 'patient',
      patientId: patient._id,
      status: 'active',
    });

    patientToken = jwt.sign(
      { userId: patientUser._id.toString(), role: 'patient', patientId: patient._id.toString(), tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 6. Oncology Facility
    facility = await Facility.create({
      code: 'FAC-KGH-ONCO',
      name: 'KGH Oncology Center',
      type: 'tertiary_cancer_center',
      district: 'Visakhapatnam',
      mandal: 'Maharanipeta',
      address: 'KGH Campus',
      specialties: ['Surgical Oncology', 'Pathology'],
      isActive: true,
    });
  });

  describe('1. Longitudinal Timeline Aggregation (GET /patients/:id/timeline)', () => {
    it('should aggregate complete longitudinal patient history across all phases in chronological order', async () => {
      // Step A: Consent
      await Consent.create({
        patientId: patient._id,
        purpose: 'examination',
        language: 'te',
        version: '1.0',
        givenBy: 'patient',
        capturedBy: vhwUser._id,
        status: 'granted',
        timestamp: new Date(Date.now() - 100000),
      });

      // Step B: Screening
      const screening = await Screening.create({
        patientId: patient._id,
        vhwId: vhwUser._id,
        phcId: 'PHC-CHINTAPALLI',
        status: 'reviewed',
        symptomsSnapshot: [{ symptom: 'ulcer', durationWeeks: 4 }],
        exposureSnapshot: { chewingTobacco: true, durationYears: 15 },
        createdAt: new Date(Date.now() - 80000),
      });

      // Step C: AI Result
      await AIResult.create({
        screeningId: screening._id,
        imageIds: [new mongoose.Types.ObjectId()],
        modelName: 'aarogya-vision-demo',
        modelVersion: '1.0.0',
        provider: 'demo',
        state: 'SUSPICIOUS_FOR_CLINICAL_REVIEW',
        structuredFindings: { lesionObserved: true, provisionalRiskTier: 'moderate' },
        timestamp: new Date(Date.now() - 70000),
      });

      // Step D: MO Review
      await ClinicalReview.create({
        screeningId: screening._id,
        patientId: patient._id,
        reviewerId: assignedMoUser._id,
        action: 'agree',
        decision: 'urgent_referral',
        clinicalFindings: 'Suspicious 2cm non-healing ulcer left buccal mucosa',
        signedAt: new Date(Date.now() - 60000),
        signatureHash: 'dummyhmacsignaturehash123',
        version: 1,
      });

      // Step E: Referral
      await Referral.create({
        referralCode: 'REF-CHIN-101',
        patientId: patient._id,
        designatedHospital: facility._id,
        reason: 'Oral lesion biopsy and staging evaluation',
        priority: 'urgent',
        status: 'attended',
        createdAt: new Date(Date.now() - 50000),
      });

      // Step F: Investigation
      await Investigation.create({
        patientId: patient._id,
        orderedBy: assignedMoUser._id,
        facility: facility._id,
        type: 'biopsy',
        status: 'report_received',
        clinicalIndication: 'Punch biopsy of suspicious left buccal ulcer',
        stageTimestamps: {
          advisedAt: new Date(Date.now() - 40000),
          reportReceivedAt: new Date(Date.now() - 30000),
        },
        report: {
          storageKey: 'clinical-media/biopsy-101.pdf',
          fileKey: 'clinical-media/biopsy-101.pdf',
          fileName: 'punch-biopsy-101.pdf',
          sha256: 'abcdef1234567890abcdef1234567890abcdef1234567890abcdef1234567890',
          mime: 'application/pdf',
          logisticsSummary: 'Squamous cell carcinoma confirmed',
        },
      });

      // Step G: Clinical Conclusion
      await ClinicalConclusion.create({
        patientId: patient._id,
        category: 'pathology_confirmed_malignancy',
        anatomicalSite: 'buccal_mucosa',
        clinicalFindings: 'Invasive moderately differentiated squamous cell carcinoma',
        signedBy: assignedMoUser._id,
        signedByRole: 'mo',
        signedAt: new Date(Date.now() - 20000),
        signatureHash: 'hmacconclusionsignature456',
      });

      // Step H: Treatment Linkage
      await TreatmentLinkage.create({
        patientId: patient._id,
        facility: facility._id,
        treatmentType: 'surgery',
        status: 'in_progress',
        initiationDate: new Date(Date.now() - 10000),
        treatingOncologist: 'Dr. Padmavati Onco',
      });

      // Query timeline as Assigned MO
      const res = await request(app)
        .get(`/api/v1/patients/${patient._id}/timeline?sort=asc`)
        .set('Authorization', `Bearer ${assignedMoToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.patientCode).toBe('AD-CHIN-0099');
      expect(res.body.data.totalEvents).toBeGreaterThanOrEqual(8);

      const events = res.body.data.events;
      const eventTypes = events.map((e) => e.eventType);
      expect(eventTypes).toContain('registration');
      expect(eventTypes).toContain('consent');
      expect(eventTypes).toContain('screening');
      expect(eventTypes).toContain('ai_inference');
      expect(eventTypes).toContain('clinical_review');
      expect(eventTypes).toContain('referral');
      expect(eventTypes).toContain('investigation');
      expect(eventTypes).toContain('clinical_conclusion');
      expect(eventTypes).toContain('treatment');

      // Verify Chronological Order (timestamps monotonically ascending)
      for (let i = 1; i < events.length; i++) {
        const prevTime = new Date(events[i - 1].timestamp).getTime();
        const currTime = new Date(events[i].timestamp).getTime();
        expect(currTime).toBeGreaterThanOrEqual(prevTime);
      }
    });

    it('should sanitize internal cryptographic signatures and sensitive storage keys for patient view', async () => {
      const res = await request(app)
        .get(`/api/v1/patients/${patient._id}/timeline`)
        .set('Authorization', `Bearer ${patientToken}`);

      expect(res.status).toBe(200);
      const events = res.body.data.events;
      for (const event of events) {
        if (event.data) {
          expect(event.data.signatureHash).toBeUndefined();
          expect(event.data.storageKey).toBeUndefined();
          expect(event.data.fileKey).toBeUndefined();
        }
      }
    });
  });

  describe('2. Read-Access Logging & Break-Glass Gate', () => {
    it('should DENY unassigned cross-PHC clinician without break-glass and LOG unauthorized attempt', async () => {
      const res = await request(app)
        .get(`/api/v1/patients/${patient._id}/timeline`)
        .set('Authorization', `Bearer ${unassignedMoToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('BREAK_GLASS_REASON_REQUIRED');

      // Verify unauthorized attempt was recorded in AuditLog
      const auditEntry = await AuditLog.findOne({
        patientId: patient._id,
        action: 'UNAUTHORIZED_ACCESS_ATTEMPT',
      });
      expect(auditEntry).toBeDefined();
      expect(auditEntry.actorRole).toBe('mo');
      expect(auditEntry.actorId.toString()).toBe(unassignedMoUser._id.toString());
    });

    it('should GRANT access to unassigned clinician when break-glass headers are provided and LOG break-glass entry', async () => {
      const breakGlassReason = 'Emergency patient arrived in acute bleeding and airway distress at Paderu CHC';

      const res = await request(app)
        .get(`/api/v1/patients/${patient._id}/timeline`)
        .set('Authorization', `Bearer ${unassignedMoToken}`)
        .set('x-break-glass', 'true')
        .set('x-break-glass-reason', breakGlassReason);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify break-glass access entry was recorded in AuditLog
      const breakGlassEntry = await AuditLog.findOne({
        patientId: patient._id,
        action: 'BREAK_GLASS_ACCESS',
        isBreakGlass: true,
      });
      expect(breakGlassEntry).toBeDefined();
      expect(breakGlassEntry.breakGlassReason).toBe(breakGlassReason);
      expect(breakGlassEntry.actorRole).toBe('mo');
    });
  });

  describe('3. AuditLog Immutability & Append-Only Guarantees', () => {
    it('should REJECT update and delete operations on AuditLog documents', async () => {
      const entry = await AuditLog.create({
        actorId: adminUser._id,
        actorRole: 'admin',
        action: 'TEST_AUDIT_ENTRY',
        resourceType: 'Test',
        resourceId: 'TEST-123',
        entryHash: 'testhash123',
      });

      // Direct updateOne must be blocked
      await expect(
        AuditLog.updateOne({ _id: entry._id }, { $set: { action: 'TAMPERED_ACTION' } })
      ).rejects.toThrow('Audit logs are append-only and cannot be modified or deleted.');

      // Direct deleteOne must be blocked
      await expect(
        AuditLog.deleteOne({ _id: entry._id })
      ).rejects.toThrow('Audit logs are append-only and cannot be modified or deleted.');
    });
  });

  describe('4. Cryptographic Hash Chain & Tamper Detection', () => {
    beforeEach(async () => {
      // Seed 3 sequential hash-chained audit entries
      const { createAuditEntry } = await import('../src/services/auditService.js');
      await createAuditEntry({
        actorId: adminUser._id,
        actorRole: 'admin',
        action: 'PATIENT_REGISTERED',
        resourceType: 'Patient',
        resourceId: patient._id.toString(),
        patientId: patient._id,
        version: 1,
      });

      await createAuditEntry({
        actorId: assignedMoUser._id,
        actorRole: 'mo',
        action: 'CLINICAL_REVIEW_SIGNED',
        resourceType: 'ClinicalReview',
        resourceId: new mongoose.Types.ObjectId().toString(),
        patientId: patient._id,
        version: 1,
      });

      await createAuditEntry({
        actorId: adminUser._id,
        actorRole: 'admin',
        action: 'TREATMENT_PLAN_INITIATED',
        resourceType: 'TreatmentLinkage',
        resourceId: new mongoose.Types.ObjectId().toString(),
        patientId: patient._id,
        version: 1,
      });
    });

    it('should verify an untampered audit chain as VALID', async () => {
      const verification = await verifyAuditChain();
      expect(verification.isValid).toBe(true);
      expect(verification.totalEntries).toBeGreaterThanOrEqual(3);
    });

    it('should detect tampering if an audit record hash or content is directly modified in the database', async () => {
      // Find the latest audit entry
      const lastEntry = await AuditLog.findOne().sort({ timestamp: -1, _id: -1 });
      expect(lastEntry).toBeDefined();

      // Bypass mongoose pre-hooks by using native collection driver to simulate malicious DB injection/tampering
      await mongoose.connection.collection('auditLogs').updateOne(
        { _id: lastEntry._id },
        { $set: { action: 'MALICIOUSLY_ALTERED_ACTION' } }
      );

      // Run cryptographic chain verification
      const verification = await verifyAuditChain();
      expect(verification.isValid).toBe(false);
      expect(verification.error).toBe('ENTRY_HASH_TAMPERED');
      expect(verification.tamperedAt.toString()).toBe(lastEntry._id.toString());
    });
  });

  describe('5. Admin Audit Search & Version History Retrieval', () => {
    it('should ALLOW administrators to search audit logs with filtering', async () => {
      const res = await request(app)
        .get(`/api/v1/audit/logs?patientId=${patient._id}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.logs).toBeDefined();
      expect(res.body.data.pagination).toBeDefined();
    });

    it('should BLOCK non-administrative roles from searching audit logs', async () => {
      const res = await request(app)
        .get('/api/v1/audit/logs')
        .set('Authorization', `Bearer ${assignedMoToken}`);

      expect(res.status).toBe(403);
    });

    it('should retrieve chronological version history for a patient', async () => {
      const res = await request(app)
        .get(`/api/v1/patients/${patient._id}/versions`)
        .set('Authorization', `Bearer ${assignedMoToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.patientId).toBe(patient._id.toString());
      expect(res.body.data.versions).toBeDefined();
    });
  });
});
