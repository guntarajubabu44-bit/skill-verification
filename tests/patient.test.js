import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Consent } from '../src/models/Consent.js';
import { AuditLog } from '../src/models/AuditLog.js';
import { env } from '../src/config/env.js';
import { decrypt } from '../src/utils/cryptoUtils.js';

describe('Phase 4: Patient Registration, Consent, Duplicate Detection & QR API', () => {
  let vhwUser;
  let vhwToken;
  let moUser;
  let moToken;

  beforeEach(async () => {
    // 1. Create a VHW user
    vhwUser = await User.create({
      username: 'vhw.lakshmi',
      email: 'lakshmi@vhw.in',
      fullName: 'Lakshmi Devi (VHW)',
      passwordHash: 'dummyhashedpassword',
      role: 'vhw',
      status: 'active',
      phcId: 'PHC-MADUGULA',
    });

    vhwToken = jwt.sign(
      { userId: vhwUser._id.toString(), role: 'vhw', phcId: 'PHC-MADUGULA', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. Create an MO user
    moUser = await User.create({
      username: 'mo.doctor',
      email: 'doctor@phc.in',
      fullName: 'Dr. Ramesh (MO)',
      passwordHash: 'dummyhashedpassword',
      role: 'mo',
      status: 'active',
      phcId: 'PHC-MADUGULA',
    });

    moToken = jwt.sign(
      { userId: moUser._id.toString(), role: 'mo', phcId: 'PHC-MADUGULA', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );
  });

  describe('1. Patient Registration & Secure Contact Storage', () => {
    it('should register a patient with exposure & symptoms history and encrypted phone', async () => {
      const res = await request(app)
        .post('/api/v1/patients')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Ramu Korra',
          approxAgeYears: 46,
          sex: 'male',
          phone: '9876543210',
          address: {
            village: 'G. Madugula',
            habitation: 'Korra Veedhi',
            gramPanchayat: 'G. Madugula',
            mandal: 'G. Madugula',
            phc: 'PHC-MADUGULA',
          },
          exposures: [
            { type: 'chewing_tobacco', durationYears: 20, frequencyPerDay: 5, current: true },
            { type: 'smoking', durationYears: 10, frequencyPerDay: 2, current: false },
          ],
          symptoms: [
            { type: 'white_patch', site: 'left_cheek', durationDays: 120, notes: 'Non-scrapable white lesion' },
            { type: 'pain', site: 'left_cheek', durationDays: 30, notes: 'Mild burning on spicy food' },
          ],
          abhaId: 'ABHA-1234-5678-9012', // Aadhaar is NOT required
          consent: {
            purpose: 'examination',
            language: 'te',
            givenBy: 'patient',
          },
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.patient).toBeDefined();

      const patient = res.body.data.patient;
      expect(patient.patientCode).toMatch(/^AD-GMD-\d{6}$/);
      expect(patient.name).toBe('Ramu Korra');
      expect(patient.version).toBe(1);
      expect(patient.exposures.length).toBe(2);
      expect(patient.symptoms.length).toBe(2);

      // Verify DB persistence and field-level encryption
      const dbPatient = await Patient.findById(patient._id);
      expect(dbPatient.contact.phoneEnc).toBeDefined();
      expect(dbPatient.contact.phoneLast4).toBe('3210');
      expect(dbPatient.contact.phoneHash).toBeDefined();

      // Decrypted phone matches original input
      const decryptedPhone = decrypt(dbPatient.contact.phoneEnc);
      expect(decryptedPhone).toBe('9876543210');

      // Verify audit log entry was created
      const audit = await AuditLog.findOne({ resourceId: patient._id });
      expect(audit).toBeDefined();
      expect(audit.action).toBe('PATIENT_REGISTERED');
      expect(audit.version).toBe(1);
      expect(audit.actorRole).toBe('vhw');
    });
  });

  describe('2. Duplicate Detection Engine', () => {
    beforeEach(async () => {
      // Seed initial patient
      await request(app)
        .post('/api/v1/patients')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Appala Raju',
          approxAgeYears: 50,
          sex: 'male',
          phone: '9988776655',
          address: {
            village: 'Paderu',
            mandal: 'Paderu',
            phc: 'PHC-PADERU',
          },
        });
    });

    it('should block duplicate patient registration with exact phone match', async () => {
      const res = await request(app)
        .post('/api/v1/patients')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Different Name',
          approxAgeYears: 52,
          sex: 'male',
          phone: '9988776655', // same phone!
          address: {
            village: 'Paderu',
            mandal: 'Paderu',
            phc: 'PHC-PADERU',
          },
        });

      expect(res.status).toBe(409);
      expect(res.body.error.code).toBe('DUPLICATE_PATIENT_CANDIDATE');
    });

    it('should identify candidates via check-duplicates endpoint', async () => {
      const checkRes = await request(app)
        .post('/api/v1/patients/check-duplicates')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Appala Raju', // same name & same village
          approxAgeYears: 51,  // within +/- 2 years
          village: 'Paderu',
        });

      expect(checkRes.status).toBe(200);
      expect(checkRes.body.data.hasDuplicates).toBe(true);
      expect(checkRes.body.data.candidates.length).toBeGreaterThan(0);
      expect(checkRes.body.data.candidates[0].patient.name).toBe('Appala Raju');
    });

    it('should allow registration when bypassDuplicateCheck is explicitly true', async () => {
      const res = await request(app)
        .post('/api/v1/patients')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Appala Raju Jr',
          approxAgeYears: 50,
          sex: 'male',
          phone: '9988776655',
          address: {
            village: 'Paderu',
            mandal: 'Paderu',
            phc: 'PHC-PADERU',
          },
          bypassDuplicateCheck: true, // clinician verified
        });

      expect(res.status).toBe(201);
      expect(res.body.data.patient).toBeDefined();
    });
  });

  describe('3. Consent Management & Consent Gate', () => {
    let patientId;

    beforeEach(async () => {
      const pRes = await request(app)
        .post('/api/v1/patients')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Somulu G',
          approxAgeYears: 38,
          sex: 'male',
          address: { village: 'Minumuluru', mandal: 'Paderu', phc: 'PHC-PADERU' },
        });
      patientId = pRes.body.data.patient._id;
    });

    it('should record formal consent and verify active state', async () => {
      // 1. Initial state has no active consent
      expect(await Consent.hasActiveConsent(patientId, 'examination')).toBe(false);

      // 2. Record examination consent
      const consentRes = await request(app)
        .post(`/api/v1/patients/${patientId}/consent`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          purpose: 'examination',
          language: 'te',
          givenBy: 'patient',
        });

      expect(consentRes.status).toBe(201);
      expect(consentRes.body.data.consent.status).toBe('granted');
      expect(await Consent.hasActiveConsent(patientId, 'examination')).toBe(true);
    });

    it('should handle consent withdrawal and reflect inactive status', async () => {
      // 1. Grant consent
      await request(app)
        .post(`/api/v1/patients/${patientId}/consent`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({ purpose: 'examination', language: 'te' });

      expect(await Consent.hasActiveConsent(patientId, 'examination')).toBe(true);

      // 2. Withdraw consent
      const withdrawRes = await request(app)
        .post(`/api/v1/patients/${patientId}/consent/withdraw`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          purpose: 'examination',
          reason: 'Patient revoked examination permission.',
        });

      expect(withdrawRes.status).toBe(200);
      expect(withdrawRes.body.data.withdrawal.status).toBe('withdrawn');

      // 3. Consent is now inactive
      expect(await Consent.hasActiveConsent(patientId, 'examination')).toBe(false);
    });
  });

  describe('4. QR Code Generation (Zero PII Guarantee)', () => {
    it('should generate a QR code containing ONLY the patient code with ZERO PII', async () => {
      const regRes = await request(app)
        .post('/api/v1/patients')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Sita Devi',
          approxAgeYears: 42,
          sex: 'female',
          phone: '9123456789',
          address: { village: 'Chintapalli', mandal: 'Chintapalli', phc: 'PHC-CHINTAPALLI' },
        });

      const patient = regRes.body.data.patient;

      const qrRes = await request(app)
        .get(`/api/v1/patients/${patient._id}/qr`)
        .set('Authorization', `Bearer ${vhwToken}`);

      expect(qrRes.status).toBe(200);
      expect(qrRes.body.data.patientCode).toBe(patient.patientCode);
      expect(qrRes.body.data.qrDataUrl).toMatch(/^data:image\/png;base64,/);

      // CRITICAL VERIFICATION: Parsed QR payload contains ONLY the patientCode
      const parsedPayload = JSON.parse(qrRes.body.data.payloadEncoded);
      expect(parsedPayload).toEqual({ patientCode: patient.patientCode });

      // Ensure NO PII is inside the encoded string
      expect(qrRes.body.data.payloadEncoded).not.toContain('Sita');
      expect(qrRes.body.data.payloadEncoded).not.toContain('9123456789');
      expect(qrRes.body.data.payloadEncoded).not.toContain('Chintapalli');
      expect(qrRes.body.data.payloadEncoded).not.toContain('42');
    });
  });

  describe('5. Longitudinal Record Versioning and Audit Trail', () => {
    it('should bump record version on update and create a tamper-evident audit entry', async () => {
      const regRes = await request(app)
        .post('/api/v1/patients')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          name: 'Chitti Babu',
          approxAgeYears: 55,
          sex: 'male',
          address: { village: 'Hukumpeta', mandal: 'Hukumpeta', phc: 'PHC-HUKUMPETA' },
        });

      const patientId = regRes.body.data.patient._id;
      expect(regRes.body.data.patient.version).toBe(1);

      // 1. Perform first update (e.g. adding symptoms)
      const update1 = await request(app)
        .put(`/api/v1/patients/${patientId}`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          symptoms: [{ type: 'ulcers', site: 'lateral_tongue', durationDays: 14 }],
        });

      expect(update1.status).toBe(200);
      expect(update1.body.data.patient.version).toBe(2);

      // 2. Perform second update (e.g. updating age)
      const update2 = await request(app)
        .put(`/api/v1/patients/${patientId}`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          approxAgeYears: 56,
        });

      expect(update2.status).toBe(200);
      expect(update2.body.data.patient.version).toBe(3);

      // 3. Verify AuditLog entries
      const auditLogs = await AuditLog.find({ patientId }).sort({ timestamp: 1 });
      expect(auditLogs.length).toBe(3); // 1 register + 2 updates

      expect(auditLogs[0].action).toBe('PATIENT_REGISTERED');
      expect(auditLogs[0].version).toBe(1);

      expect(auditLogs[1].action).toBe('PATIENT_UPDATED');
      expect(auditLogs[1].version).toBe(2);
      expect(auditLogs[1].diff.modifiedFields).toContain('symptoms');

      expect(auditLogs[2].action).toBe('PATIENT_UPDATED');
      expect(auditLogs[2].version).toBe(3);
      expect(auditLogs[2].diff.modifiedFields).toContain('approxAgeYears');

      // Verify hash chaining integrity: log[2].prevEntryHash === log[1].entryHash
      expect(auditLogs[2].prevEntryHash).toBe(auditLogs[1].entryHash);
    });
  });
});
