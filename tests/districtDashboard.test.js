import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Screening } from '../src/models/Screening.js';
import { ClinicalReview } from '../src/models/ClinicalReview.js';
import { Referral } from '../src/models/Referral.js';
import { Appointment } from '../src/models/Appointment.js';
import { Investigation } from '../src/models/Investigation.js';
import { ClinicalConclusion } from '../src/models/ClinicalConclusion.js';
import { TreatmentLinkage } from '../src/models/TreatmentLinkage.js';
import { MissedAppointmentReason } from '../src/models/MissedAppointmentReason.js';
import { env } from '../src/config/env.js';

describe('Phase 13: District Dashboard, i18n & Security Hardening API', () => {
  let adminUser;
  let adminToken;
  let districtAdminUser;
  let districtAdminToken;
  let moUser;
  let moToken;

  let patientKujjeli1;
  let patientKujjeli2;
  let patientDumbrigudaList = [];

  beforeEach(async () => {
    // 1. Admin
    adminUser = await User.create({
      username: 'admin.dist',
      email: 'admin.dist@test.in',
      fullName: 'System Admin',
      passwordHash: 'dummyhash',
      role: 'admin',
      status: 'active',
    });

    adminToken = jwt.sign(
      { userId: adminUser._id.toString(), role: 'admin', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. District Admin (DM&HO Alluri Sitharama Raju)
    districtAdminUser = await User.create({
      username: 'dmho.asr',
      email: 'dmho.asr@gov.in',
      fullName: 'DM&HO Paderu District Officer',
      passwordHash: 'dummyhash',
      role: 'district_admin',
      status: 'active',
    });

    districtAdminToken = jwt.sign(
      { userId: districtAdminUser._id.toString(), role: 'district_admin', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 3. Medical Officer
    moUser = await User.create({
      username: 'mo.araku',
      email: 'mo.araku@gov.in',
      fullName: 'Dr. Anand MO Araku',
      passwordHash: 'dummyhash',
      role: 'mo',
      phcId: 'PHC-ARAKU',
      status: 'active',
    });

    moToken = jwt.sign(
      { userId: moUser._id.toString(), role: 'mo', phcId: 'PHC-ARAKU', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 4. Seed Patients for Village Kujjeli (Mandal: Araku Valley) - Small Cell (count = 2)
    patientKujjeli1 = await Patient.create({
      patientCode: 'AD-ARK-00101',
      name: 'G. Subba Rao',
      nameNormalized: 'g subba rao',
      approxAgeYears: 54,
      sex: 'male',
      phoneHash: 'hashsubba101',
      address: {
        district: 'Alluri Sitharama Raju',
        mandal: 'Araku Valley',
        village: 'Kujjeli',
        phc: 'PHC-ARAKU',
      },
      registeredBy: moUser._id,
      version: 1,
    });

    patientKujjeli2 = await Patient.create({
      patientCode: 'AD-ARK-00102',
      name: 'V. Parvathi',
      nameNormalized: 'v parvathi',
      approxAgeYears: 48,
      sex: 'female',
      phoneHash: 'hashparvathi102',
      address: {
        district: 'Alluri Sitharama Raju',
        mandal: 'Araku Valley',
        village: 'Kujjeli',
        phc: 'PHC-ARAKU',
      },
      registeredBy: moUser._id,
      version: 1,
    });

    // Screenings for Kujjeli (2 total)
    const screening1 = await Screening.create({
      screeningId: 'SCR-ARK-00101',
      patientId: patientKujjeli1._id,
      capturedBy: moUser._id,
      phcId: 'PHC-ARAKU',
      createdAt: new Date('2026-05-01T10:00:00Z'),
    });

    const screening2 = await Screening.create({
      screeningId: 'SCR-ARK-00102',
      patientId: patientKujjeli2._id,
      capturedBy: moUser._id,
      phcId: 'PHC-ARAKU',
      createdAt: new Date('2026-05-02T10:00:00Z'),
    });

    // Clinical Reviews for Kujjeli (1 suspicious review)
    await ClinicalReview.create({
      screeningId: screening1._id,
      patientId: patientKujjeli1._id,
      reviewerId: moUser._id,
      action: 'agree',
      decision: 'urgent_referral',
      status: 'signed',
      signedAt: new Date('2026-05-01T12:00:00Z'),
      notes: 'Suspicious ulcer on lateral border of tongue.',
    });

    // 5. Seed Patients for Village Dumbriguda (Mandal: Dumbriguda) - Large Cell (count = 6 >= 5)
    patientDumbrigudaList = [];
    for (let i = 1; i <= 6; i++) {
      const p = await Patient.create({
        patientCode: `AD-DUM-0020${i}`,
        name: `Tribal Resident ${i}`,
        nameNormalized: `tribal resident ${i}`,
        approxAgeYears: 40 + i,
        sex: i % 2 === 0 ? 'female' : 'male',
        phoneHash: `hashdum0020${i}`,
        address: {
          district: 'Alluri Sitharama Raju',
          mandal: 'Dumbriguda',
          village: 'Dumbriguda-Proper',
          phc: 'PHC-DUMBRIGUDA',
        },
        registeredBy: moUser._id,
        version: 1,
      });
      patientDumbrigudaList.push(p);

      await Screening.create({
        screeningId: `SCR-DUM-0020${i}`,
        patientId: p._id,
        capturedBy: moUser._id,
        phcId: 'PHC-DUMBRIGUDA',
        createdAt: new Date(`2026-05-1${i}T10:00:00Z`),
      });
    }
  });

  describe('1. District Role Privacy Boundaries (DPDP Minimization)', () => {
    test('District Admin CANNOT access individual patient details (403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/api/v1/patients/${patientKujjeli1._id}`)
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    test('District Admin CANNOT access patient longitudinal timeline (403 Forbidden)', async () => {
      const res = await request(app)
        .get(`/api/v1/patients/${patientKujjeli1._id}/timeline`)
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });

    test('Medical Officer CAN access patient within their mandate', async () => {
      const res = await request(app)
        .get(`/api/v1/patients/${patientKujjeli1._id}`)
        .set('Authorization', `Bearer ${moToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.patient.patientCode).toBe('AD-ARK-00101');
    });
  });

  describe('2. Small-Cell Suppression Rule (< 5 Masking)', () => {
    test('Suppresses small counts (1 to 4) as "< 5" to prevent re-identification', async () => {
      const res = await request(app)
        .get('/api/v1/district/aggregates?village=Kujjeli')
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;

      // In Kujjeli, 2 screenings exist (2 is between 1 and 4 -> '< 5')
      expect(data.totalScreenings).toBe('< 5');
      // 1 doctor review exists (1 is between 1 and 4 -> '< 5')
      expect(data.doctorReviews).toBe('< 5');
      // 1 suspicious finding exists
      expect(data.suspiciousFindings).toBe('< 5');
      // 0 completed appointments (0 is not suppressed)
      expect(data.completedAppointments).toBe(0);
      // Policy description present
      expect(data.suppressionPolicy).toContain('DPDP Act');
    });

    test('Does NOT suppress counts of 5 or greater', async () => {
      const res = await request(app)
        .get('/api/v1/district/aggregates?village=Dumbriguda-Proper')
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;

      // In Dumbriguda-Proper, 6 screenings exist (>= 5 -> unmasked 6)
      expect(data.totalScreenings).toBe(6);
    });

    test('Allows suppress=false for authorized internal computation if requested', async () => {
      const res = await request(app)
        .get('/api/v1/district/aggregates?village=Kujjeli&suppress=false')
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      const data = res.body.data;

      // Raw unsuppressed count
      expect(data.totalScreenings).toBe(2);
      expect(data.doctorReviews).toBe(1);
    });
  });

  describe('3. Geographic and Date Range Filters', () => {
    test('Filters metrics accurately by mandal', async () => {
      const resAraku = await request(app)
        .get('/api/v1/district/aggregates?mandal=Araku Valley&suppress=false')
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(resAraku.status).toBe(200);
      expect(resAraku.body.data.totalScreenings).toBe(2);

      const resDumbriguda = await request(app)
        .get('/api/v1/district/aggregates?mandal=Dumbriguda&suppress=false')
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(resDumbriguda.status).toBe(200);
      expect(resDumbriguda.body.data.totalScreenings).toBe(6);
    });

    test('Filters metrics accurately by date range', async () => {
      // Query date range containing only May 1
      const res = await request(app)
        .get('/api/v1/district/aggregates?startDate=2026-05-01T00:00:00Z&endDate=2026-05-01T23:59:59Z&suppress=false')
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.totalScreenings).toBe(1);
    });
  });

  describe('4. De-identified Aggregates CSV Export', () => {
    test('Exports aggregated CSV without any patient PII', async () => {
      const res = await request(app)
        .get('/api/v1/district/export')
        .set('Authorization', `Bearer ${districtAdminToken}`);

      expect(res.status).toBe(200);
      expect(res.headers['content-type']).toContain('text/csv');
      expect(res.headers['content-disposition']).toContain('attachment');

      const csv = res.text;
      // Header check
      expect(csv).toContain('Mandal,TotalScreenings,DoctorReviews,SuspiciousFindings');
      // Mandal rows check
      expect(csv).toContain('Araku Valley');
      expect(csv).toContain('Dumbriguda');
      // Small cell suppression inside CSV
      expect(csv).toContain('"< 5"');
      // Ensure zero PII in export
      expect(csv).not.toContain('Subba Rao');
      expect(csv).not.toContain('Parvathi');
      expect(csv).not.toContain('AD-ARK-00101');
    });
  });

  describe('5. Internationalization (i18n) & Telugu Error Responses', () => {
    test('Returns Telugu error message when Accept-Language: te is provided', async () => {
      const res = await request(app)
        .get('/api/v1/district/aggregates')
        .set('Accept-Language', 'te'); // No token -> 401 UNAUTHORIZED / AUTH_HEADER_MISSING

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.headers['content-language']).toBe('te');
      expect(res.body.error.code).toBe('AUTH_HEADER_MISSING');
      // Telugu message check
      expect(res.body.error.messageTe).toBeDefined();
      expect(res.body.error.message).toContain('ధృవీకరణ టోకెన్ లేదు');
    });

    test('Returns Telugu 404 message for unknown routes when Accept-Language: te', async () => {
      const res = await request(app)
        .get('/api/v1/nonexistent-test-path')
        .set('Accept-Language', 'te');

      expect(res.status).toBe(404);
      expect(res.headers['content-language']).toBe('te');
      expect(res.body.error.code).toBe('NOT_FOUND');
      expect(res.body.error.message).toContain('అభ్యర్థించిన మార్గం');
    });

    test('Returns English default message when Accept-Language is not Telugu', async () => {
      const res = await request(app)
        .get('/api/v1/district/aggregates')
        .set('Accept-Language', 'en');

      expect(res.status).toBe(401);
      expect(res.headers['content-language']).toBe('en');
      expect(res.body.error.message).toContain('Authorization token is missing');
    });
  });
});
