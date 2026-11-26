import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Facility } from '../src/models/Facility.js';
import { Referral } from '../src/models/Referral.js';
import { Slot } from '../src/models/Slot.js';
import { Appointment } from '../src/models/Appointment.js';
import { Notification } from '../src/models/Notification.js';
import { env } from '../src/config/env.js';

describe('Phase 9: Referral + Appointment Lifecycle & Escalation API', () => {
  let moUser;
  let moToken;
  let navigatorUser;
  let navigatorToken;
  let specialistUser;
  let specialistToken;
  let patient;
  let facility;

  beforeEach(async () => {
    // 1. Setup Medical Officer
    moUser = await User.create({
      username: 'mo.gmd.test',
      email: 'mo.gmd@test.in',
      fullName: 'Dr. Ramesh MO',
      passwordHash: 'dummyhash',
      role: 'mo',
      status: 'active',
      phcId: 'PHC-MADUGULA',
    });

    moToken = jwt.sign(
      { userId: moUser._id.toString(), role: 'mo', phcId: 'PHC-MADUGULA', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. Setup Patient Navigator
    navigatorUser = await User.create({
      username: 'nav.paderu',
      email: 'nav.paderu@test.in',
      fullName: 'Appalaraju Navigator',
      passwordHash: 'dummyhash',
      role: 'navigator',
      status: 'active',
    });

    navigatorToken = jwt.sign(
      { userId: navigatorUser._id.toString(), role: 'navigator', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 3. Setup Specialist
    specialistUser = await User.create({
      username: 'dr.oncologist',
      email: 'dr.onco@test.in',
      fullName: 'Dr. Anand Surgical Oncology',
      passwordHash: 'dummyhash',
      role: 'specialist',
      status: 'active',
    });

    specialistToken = jwt.sign(
      { userId: specialistUser._id.toString(), role: 'specialist', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 4. Setup Patient
    patient = await Patient.create({
      patientCode: 'AD-GMD-000401',
      name: 'Venkata Ramana',
      nameNormalized: 'venkata ramana',
      approxAgeYears: 54,
      sex: 'male',
      address: { village: 'G. Madugula', mandal: 'G. Madugula', phc: 'PHC-MADUGULA' },
      registeredBy: moUser._id,
      isSynthetic: true,
    });

    // 5. Setup Tertiary Cancer Center Facility
    facility = await Facility.create({
      name: 'King George Hospital (KGH) Surgical Oncology',
      code: 'KGH-SORG-01',
      type: 'tertiary_cancer_center',
      district: 'Visakhapatnam',
      mandal: 'Maharanipeta',
      address: { street: 'Collector Office Road', city: 'Visakhapatnam', pinCode: '530002' },
      contactPhone: '+918912564891',
      specialties: ['head_and_neck_oncology', 'surgical_oncology', 'oral_pathology'],
      hasBiopsyFacility: true,
      hasTelemedicineSuite: true,
    });
  });

  describe('1. Referral State Machine & Illegal Transitions', () => {
    it('should REJECT illegal direct transition from created to assessed', async () => {
      const referral = await Referral.create({
        referralCode: 'REF-TEST-001',
        patientId: patient._id,
        status: 'created',
        priority: 'urgent',
        reasonText: 'Non-healing ulcer',
      });

      const res = await request(app)
        .patch(`/api/v1/referrals/${referral._id}/status`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({ status: 'assessed' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('ILLEGAL_STATUS_TRANSITION');
    });

    it('should successfully execute the full valid referral lifecycle', async () => {
      // 1. Initial Referral
      const referral = await Referral.create({
        referralCode: 'REF-LIFECYCLE-001',
        patientId: patient._id,
        toFacilityId: facility._id,
        status: 'created',
        priority: 'urgent',
        reasonText: 'Leukoplakia with ulceration',
      });

      // 2. created -> accepted
      const res1 = await request(app)
        .patch(`/api/v1/referrals/${referral._id}/status`)
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send({ status: 'accepted', note: 'Referral accepted by district cancer desk' });

      expect(res1.status).toBe(200);
      expect(res1.body.data.status).toBe('accepted');

      // 3. accepted -> appointment_booked
      const res2 = await request(app)
        .patch(`/api/v1/referrals/${referral._id}/status`)
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send({ status: 'appointment_booked', note: 'Slot booked with Dr. Anand' });

      expect(res2.status).toBe(200);
      expect(res2.body.data.status).toBe('appointment_booked');

      // 4. appointment_booked -> attended
      const res3 = await request(app)
        .patch(`/api/v1/referrals/${referral._id}/status`)
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send({ status: 'attended', note: 'Patient arrived at KGH OPD' });

      expect(res3.status).toBe(200);
      expect(res3.body.data.status).toBe('attended');

      // 5. attended -> assessed (Referral completes ONLY when specialist assessment is recorded)
      const res4 = await request(app)
        .patch(`/api/v1/referrals/${referral._id}/status`)
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          status: 'assessed',
          note: 'Biopsy performed, punch biopsy specimen sent to histopathology',
        });

      expect(res4.status).toBe(200);
      expect(res4.body.data.status).toBe('assessed');

      // 6. Terminal state: attempting transition after assessed must fail
      const res5 = await request(app)
        .patch(`/api/v1/referrals/${referral._id}/status`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({ status: 'accepted' });

      expect(res5.status).toBe(400);
      expect(res5.body.error.code).toBe('ILLEGAL_STATUS_TRANSITION');
    });
  });

  describe('2. Overdue Escalation Cron Engine', () => {
    it('should fire escalation for overdue emergency referral and notify navigator', async () => {
      // 1. Create emergency referral created 30 hours ago (> 24h threshold)
      const pastTime = new Date(Date.now() - 30 * 3600 * 1000);
      const overdueEmergency = await Referral.create({
        referralCode: 'REF-OVERDUE-EMG',
        patientId: patient._id,
        status: 'created',
        priority: 'emergency',
        createdAt: pastTime,
        updatedAt: pastTime,
      });

      // 2. Create routine referral created 10 hours ago (< 168h threshold)
      const recentRoutine = await Referral.create({
        referralCode: 'REF-RECENT-ROUTINE',
        patientId: patient._id,
        status: 'created',
        priority: 'routine',
        createdAt: new Date(Date.now() - 10 * 3600 * 1000),
      });

      // 3. Trigger escalation check
      const res = await request(app)
        .post('/api/v1/referrals/escalations/run')
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send();

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify emergency referral was escalated
      const updatedEmergency = await Referral.findById(overdueEmergency._id);
      expect(updatedEmergency.isEscalated).toBe(true);
      expect(updatedEmergency.escalationLevel).toBe(1);
      expect(updatedEmergency.escalatedAt).toBeDefined();

      // Verify routine recent referral was NOT escalated
      const updatedRoutine = await Referral.findById(recentRoutine._id);
      expect(updatedRoutine.isEscalated).toBe(false);

      // Verify notification record was generated
      const notifications = await Notification.find({ priority: 'urgent' });
      expect(notifications.length).toBeGreaterThanOrEqual(1);
    });
  });

  describe('3. Patient Reschedule and Cancellation Policy', () => {
    it('should REJECT rescheduling within 4 hours of the appointment time', async () => {
      const now = Date.now();
      const nearStart = new Date(now + 2 * 3600 * 1000); // 2 hours from now (< 4h)
      const nearEnd = new Date(now + 2.5 * 3600 * 1000);

      const oldSlot = await Slot.create({
        specialistId: specialistUser._id,
        startTime: nearStart,
        endTime: nearEnd,
        status: 'booked',
      });

      const appointment = await Appointment.create({
        appointmentCode: 'APT-NEAR-001',
        patientId: patient._id,
        specialistId: specialistUser._id,
        slotId: oldSlot._id,
        status: 'scheduled',
        scheduledStart: nearStart,
        scheduledEnd: nearEnd,
      });

      const newSlot = await Slot.create({
        specialistId: specialistUser._id,
        startTime: new Date(now + 48 * 3600 * 1000),
        endTime: new Date(now + 48.5 * 3600 * 1000),
        status: 'available',
      });

      const res = await request(app)
        .post(`/api/v1/appointments/${appointment._id}/reschedule`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({ newSlotId: newSlot._id.toString() });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('RESCHEDULE_WINDOW_EXPIRED');
    });

    it('should ALLOW rescheduling when requested more than 4 hours in advance', async () => {
      const now = Date.now();
      const futureStart = new Date(now + 24 * 3600 * 1000); // 24 hours from now (> 4h)
      const futureEnd = new Date(now + 24.5 * 3600 * 1000);

      const oldSlot = await Slot.create({
        specialistId: specialistUser._id,
        startTime: futureStart,
        endTime: futureEnd,
        status: 'booked',
      });

      const appointment = await Appointment.create({
        appointmentCode: 'APT-FUTURE-002',
        patientId: patient._id,
        specialistId: specialistUser._id,
        slotId: oldSlot._id,
        status: 'scheduled',
        scheduledStart: futureStart,
        scheduledEnd: futureEnd,
      });

      const newSlot = await Slot.create({
        specialistId: specialistUser._id,
        startTime: new Date(now + 72 * 3600 * 1000),
        endTime: new Date(now + 72.5 * 3600 * 1000),
        status: 'available',
      });

      const res = await request(app)
        .post(`/api/v1/appointments/${appointment._id}/reschedule`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({ newSlotId: newSlot._id.toString() });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      // Verify old slot is released back to available
      const releasedSlot = await Slot.findById(oldSlot._id);
      expect(releasedSlot.status).toBe('available');

      // Verify new slot is booked
      const bookedSlot = await Slot.findById(newSlot._id);
      expect(bookedSlot.status).toBe('booked');
    });
  });

  describe('4. Referral Slip Data and Server-Side PDF Generation', () => {
    it('should return bilingual referral slip data with Telugu and English instructions', async () => {
      const referral = await Referral.create({
        referralCode: 'REF-SLIP-001',
        patientId: patient._id,
        designatedHospital: facility._id,
        status: 'created',
        priority: 'urgent',
        specialty: 'Head & Neck Surgical Oncology',
        reasonText: 'Non-healing indurated ulcer on right lateral border of tongue',
      });

      const res = await request(app)
        .get(`/api/v1/referrals/${referral._id}/slip`)
        .set('Authorization', `Bearer ${moToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const slip = res.body.data;
      expect(slip.referralCode).toBe('REF-SLIP-001');
      expect(slip.patient.patientCode).toBe('AD-GMD-000401');
      expect(slip.hospital.name).toContain('King George Hospital');
      expect(slip.instructions.te).toBeDefined();
      expect(slip.instructions.en).toBeDefined();
    });

    it('should stream valid server-side PDF referral slip starting with %PDF-1.4', async () => {
      const referral = await Referral.create({
        referralCode: 'REF-PDF-002',
        patientId: patient._id,
        designatedHospital: facility._id,
        status: 'created',
        priority: 'urgent',
        specialty: 'Surgical Oncology',
        reasonText: 'Dysplastic oral mucosal lesion',
      });

      const res = await request(app)
        .get(`/api/v1/referrals/${referral._id}/slip/pdf`)
        .set('Authorization', `Bearer ${moToken}`);

      expect(res.status).toBe(200);
      expect(res.header['content-type']).toBe('application/pdf');

      // Check PDF magic header
      const pdfText = res.body.toString('latin1');
      expect(pdfText.startsWith('%PDF-1.4')).toBe(true);
      expect(pdfText).toContain('%%EOF');
      expect(pdfText).toContain('REF-PDF-002');
    });
  });

  describe('5. Hospital & Facility Search', () => {
    it('should return active facilities matching search criteria', async () => {
      const res = await request(app).get('/api/v1/facilities?type=tertiary_cancer_center');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data[0].code).toBe('KGH-SORG-01');
    });
  });
});
