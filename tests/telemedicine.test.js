import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Screening } from '../src/models/Screening.js';
import { Slot } from '../src/models/Slot.js';
import { Appointment } from '../src/models/Appointment.js';
import { ConsultationOutcome } from '../src/models/ConsultationOutcome.js';
import { env } from '../src/config/env.js';

describe('Phase 8: Specialist Portal & Telemedicine Module API', () => {
  let specialist;
  let specialistToken;
  let moUser;
  let moToken;
  let unauthorizedDoctor;
  let unauthorizedDoctorToken;
  let vhwUser;
  let vhwToken;
  let patient;
  let screening;

  beforeEach(async () => {
    // 1. Create Specialist (Oncologist)
    specialist = await User.create({
      username: 'dr.anand.onco',
      email: 'dr.anand@kgh.gov.in',
      fullName: 'Dr. Anand Varma, MS MCh Surgical Oncology',
      passwordHash: 'dummyhash',
      role: 'specialist',
      status: 'active',
      facilityId: new mongoose.Types.ObjectId(),
    });

    specialistToken = jwt.sign(
      { userId: specialist._id.toString(), role: 'specialist', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. Create Medical Officer & VHW
    moUser = await User.create({
      username: 'mo.madugula',
      email: 'mo.madugula@gov.in',
      fullName: 'Dr. Ramesh Kumar',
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

    vhwUser = await User.create({
      username: 'vhw.sunita',
      email: 'sunita@vhw.in',
      fullName: 'VHW Sunita',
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

    // 3. Unauthorized doctor (not assigned to this case)
    unauthorizedDoctor = await User.create({
      username: 'dr.intruder',
      email: 'intruder@other.gov.in',
      fullName: 'Dr. Unauthorized Intruder',
      passwordHash: 'dummyhash',
      role: 'mo',
      status: 'active',
      phcId: 'PHC-OTHER',
    });

    unauthorizedDoctorToken = jwt.sign(
      { userId: unauthorizedDoctor._id.toString(), role: 'mo', phcId: 'PHC-OTHER', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 4. Patient & Screening
    patient = await Patient.create({
      patientCode: 'AD-GMD-000301',
      name: 'Kondababu Pangi',
      nameNormalized: 'kondababu pangi',
      approxAgeYears: 56,
      sex: 'male',
      address: { village: 'G. Madugula', mandal: 'G. Madugula', phc: 'PHC-MADUGULA' },
      registeredBy: vhwUser._id,
      isSynthetic: true,
    });

    screening = await Screening.create({
      patientId: patient._id,
      vhwId: vhwUser._id,
      phcId: 'PHC-MADUGULA',
      status: 'reviewed',
      priorityHint: 'urgent',
    });
  });

  describe('1. Slot Validation (Past dates, Invalid duration, Overlapping)', () => {
    it('should reject slot creation in the PAST', async () => {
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
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('PAST_SLOT_INVALID');
    });

    it('should reject slot creation when endTime is before or equal to startTime', async () => {
      const futureStart = new Date(Date.now() + 7200000).toISOString();
      const invalidEnd = new Date(Date.now() + 3600000).toISOString(); // before start

      const res = await request(app)
        .post('/api/v1/specialist/slots')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({
          startTime: futureStart,
          endTime: invalidEnd,
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should reject OVERLAPPING availability slots for the same specialist', async () => {
      const start1 = new Date(Date.now() + 86400000).toISOString(); // Tomorrow + 0h
      const end1 = new Date(Date.now() + 86400000 + 3600000).toISOString(); // Tomorrow + 1h

      // Create first slot
      const res1 = await request(app)
        .post('/api/v1/specialist/slots')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({ startTime: start1, endTime: end1 });

      expect(res1.status).toBe(201);

      // Attempt overlapping slot (30 mins inside the first slot)
      const startOverlap = new Date(Date.now() + 86400000 + 1800000).toISOString();
      const endOverlap = new Date(Date.now() + 86400000 + 5400000).toISOString();

      const res2 = await request(app)
        .post('/api/v1/specialist/slots')
        .set('Authorization', `Bearer ${specialistToken}`)
        .send({ startTime: startOverlap, endTime: endOverlap });

      expect(res2.status).toBe(409);
      expect(res2.body.error.code).toBe('OVERLAPPING_SLOT');
    });
  });

  describe('2. Double-Booking Race Condition Protection', () => {
    it('should atomically allow only ONE booking on a slot and reject concurrent race requests with 409', async () => {
      // Create available slot
      const startTime = new Date(Date.now() + 100000000);
      const endTime = new Date(Date.now() + 100001800);

      const slot = await Slot.create({
        specialistId: specialist._id,
        startTime,
        endTime,
        status: 'available',
      });

      // Fire 2 simultaneous booking requests for the exact same slot
      const bookingPayload = {
        slotId: slot._id.toString(),
        patientId: patient._id.toString(),
        screeningId: screening._id.toString(),
        type: 'video',
      };

      const [res1, res2] = await Promise.all([
        request(app)
          .post('/api/v1/appointments/book')
          .set('Authorization', `Bearer ${moToken}`)
          .send(bookingPayload),
        request(app)
          .post('/api/v1/appointments/book')
          .set('Authorization', `Bearer ${vhwToken}`)
          .send(bookingPayload),
      ]);

      const statuses = [res1.status, res2.status];
      expect(statuses).toContain(201);
      expect(statuses).toContain(409);

      // Verify slot in DB is booked exactly once
      const updatedSlot = await Slot.findById(slot._id);
      expect(updatedSlot.status).toBe('booked');

      // Verify only 1 appointment document was created
      const appointments = await Appointment.find({ slotId: slot._id });
      expect(appointments.length).toBe(1);
    });
  });

  describe('3. Video Room Token: Participant Authorization & Time Windows', () => {
    let activeAppointment;
    let futureAppointment;
    let expiredAppointment;

    beforeEach(async () => {
      // 1. Active appointment right now (within 30m window)
      const now = Date.now();
      activeAppointment = await Appointment.create({
        appointmentCode: 'APT-ACTIVE-001',
        patientId: patient._id,
        specialistId: specialist._id,
        participantIds: [specialist._id, vhwUser._id, moUser._id],
        type: 'video',
        status: 'scheduled',
        scheduledStart: new Date(now - 5 * 60 * 1000), // 5 min ago
        scheduledEnd: new Date(now + 25 * 60 * 1000), // 25 min in future
        videoRoom: {
          roomName: 'ad-room-active-123',
          domain: 'meet.jit.si',
          recordingEnabled: false,
        },
      });

      // 2. Future appointment (tomorrow, not yet open)
      futureAppointment = await Appointment.create({
        appointmentCode: 'APT-FUTURE-002',
        patientId: patient._id,
        specialistId: specialist._id,
        participantIds: [specialist._id, vhwUser._id],
        type: 'video',
        status: 'scheduled',
        scheduledStart: new Date(now + 24 * 60 * 60 * 1000),
        scheduledEnd: new Date(now + 24 * 60 * 60 * 1000 + 1800000),
        videoRoom: {
          roomName: 'ad-room-future-456',
          domain: 'meet.jit.si',
          recordingEnabled: false,
        },
      });

      // 3. Expired appointment (yesterday)
      expiredAppointment = await Appointment.create({
        appointmentCode: 'APT-EXPIRED-003',
        patientId: patient._id,
        specialistId: specialist._id,
        participantIds: [specialist._id, vhwUser._id],
        type: 'video',
        status: 'scheduled',
        scheduledStart: new Date(now - 48 * 60 * 60 * 1000),
        scheduledEnd: new Date(now - 48 * 60 * 60 * 1000 + 1800000),
        videoRoom: {
          roomName: 'ad-room-expired-789',
          domain: 'meet.jit.si',
          recordingEnabled: false,
        },
      });
    });

    it('should grant short-lived Jitsi video room token to authorized specialist and VHW', async () => {
      const res = await request(app)
        .get(`/api/v1/appointments/${activeAppointment._id}/video-token`)
        .set('Authorization', `Bearer ${specialistToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const tokenData = res.body.data;
      expect(tokenData.roomToken).toBeDefined();
      expect(tokenData.roomName).toBe('ad-room-active-123');
      expect(tokenData.recordingEnabled).toBe(false); // Recording disabled by default
      expect(tokenData.expiresInSeconds).toBeLessThanOrEqual(30 * 60); // <= 30 min window
    });

    it('should BLOCK non-participants from accessing the video room with 403 Forbidden', async () => {
      const res = await request(app)
        .get(`/api/v1/appointments/${activeAppointment._id}/video-token`)
        .set('Authorization', `Bearer ${unauthorizedDoctorToken}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.error.code).toBe('VIDEO_ACCESS_DENIED');
    });

    it('should REJECT token generation if consultation room is not yet open', async () => {
      const res = await request(app)
        .get(`/api/v1/appointments/${futureAppointment._id}/video-token`)
        .set('Authorization', `Bearer ${specialistToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ROOM_NOT_YET_OPEN');
    });

    it('should REJECT token generation if consultation window has EXPIRED', async () => {
      const res = await request(app)
        .get(`/api/v1/appointments/${expiredAppointment._id}/video-token`)
        .set('Authorization', `Bearer ${specialistToken}`);

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('ROOM_EXPIRED');
    });
  });

  describe('4. Specialist Consultation Outcome & Treatment Recommendations', () => {
    it('should record specialist consultation outcome, sign note, and mark appointment completed', async () => {
      const apt = await Appointment.create({
        appointmentCode: 'APT-CONSULT-888',
        patientId: patient._id,
        screeningId: screening._id,
        specialistId: specialist._id,
        type: 'video',
        status: 'scheduled',
      });

      const outcomePayload = {
        clinicalNotes: 'Well demarcated exophytic growth seen on right buccal mucosa. Severe trismus noted.',
        outcome: 'biopsy_required',
        investigationsAdvised: [
          {
            testType: 'punch_biopsy',
            urgency: 'urgent',
            clinicalNotes: 'Edge of right buccal mucosal lesion under local anesthesia',
          },
        ],
        followupRecommendation: {
          required: true,
          intervalDays: 7,
          instructions: 'Review with histopathology biopsy report at KGH Surgical Oncology OPD.',
        },
        nextAction: 'Expedite patient navigation for biopsy specimen collection.',
      };

      const res = await request(app)
        .post(`/api/v1/appointments/${apt._id}/outcome`)
        .set('Authorization', `Bearer ${specialistToken}`)
        .send(outcomePayload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      const outcome = res.body.data;
      expect(outcome.outcome).toBe('biopsy_required');
      expect(outcome.signatureHash).toBeDefined();

      // Check appointment status transitioned to completed
      const updatedApt = await Appointment.findById(apt._id);
      expect(updatedApt.status).toBe('completed');
      expect(updatedApt.attendance.outcome).toBe('completed');
    });
  });
});
