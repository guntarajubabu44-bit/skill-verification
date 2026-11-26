import request from 'supertest';
import mongoose from 'mongoose';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Facility } from '../src/models/Facility.js';
import { Referral } from '../src/models/Referral.js';
import { Appointment } from '../src/models/Appointment.js';
import { Investigation } from '../src/models/Investigation.js';
import { ClinicalConclusion } from '../src/models/ClinicalConclusion.js';
import { FollowUpTask } from '../src/models/FollowUpTask.js';
import { Notification } from '../src/models/Notification.js';
import {
  sanitizeOutboundMessage,
  hasSensitiveClinicalTerms,
  formatReminder,
} from '../src/services/reminderSchedulerService.js';
import { env } from '../src/config/env.js';

describe('Phase 12: Patient Navigator & Follow-up System API', () => {
  let adminUser;
  let adminToken;
  let moUser;
  let moToken;
  let navigatorUser;
  let navigatorToken;
  let districtAdminUser;
  let patient;
  let facility;

  beforeEach(async () => {
    // 1. Admin
    adminUser = await User.create({
      username: 'admin.nav',
      email: 'admin.nav@test.in',
      fullName: 'Admin User',
      passwordHash: 'dummyhash',
      role: 'admin',
      status: 'active',
    });

    adminToken = jwt.sign(
      { userId: adminUser._id.toString(), role: 'admin', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 2. District Admin
    districtAdminUser = await User.create({
      username: 'district.officer',
      email: 'dmho.asr@test.in',
      fullName: 'DM&HO Paderu',
      passwordHash: 'dummyhash',
      role: 'district_admin',
      status: 'active',
    });

    // 3. Medical Officer
    moUser = await User.create({
      username: 'mo.chintapalli.nav',
      email: 'mo.chin.nav@test.in',
      fullName: 'Dr. Ramesh MO',
      passwordHash: 'dummyhash',
      role: 'mo',
      phcId: 'PHC-CHINTAPALLI',
      status: 'active',
    });

    moToken = jwt.sign(
      { userId: moUser._id.toString(), role: 'mo', phcId: 'PHC-CHINTAPALLI', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    // 4. Patient Navigator
    navigatorUser = await User.create({
      username: 'nav.appalaraju',
      email: 'nav.appalaraju@test.in',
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

    // 5. Patient
    patient = await Patient.create({
      patientCode: 'AD-CHIN-00201',
      name: 'K. Somanna',
      nameNormalized: 'k somanna',
      approxAgeYears: 58,
      sex: 'male',
      phoneHash: 'phonesomanna123',
      address: {
        district: 'Alluri Sitharama Raju',
        mandal: 'Chintapalli',
        village: 'Lammasingi',
        phc: 'PHC-CHINTAPALLI',
      },
      registeredBy: moUser._id,
      version: 1,
    });

    // 6. Oncology Center Facility
    facility = await Facility.create({
      code: 'FAC-KGH-ONCO-NAV',
      name: 'KGH Visakhapatnam Regional Cancer Center',
      type: 'tertiary_cancer_center',
      district: 'Visakhapatnam',
      mandal: 'Maharanipeta',
      address: 'KGH Campus',
      specialties: ['Surgical Oncology', 'Pathology'],
      isActive: true,
    });
  });

  describe('1. Reminder Scheduling & Telugu/English Template Language Selection', () => {
    it('should format bilingual appointment reminder correctly without sensitive words', () => {
      const data = {
        facilityName: 'KGH Cancer Center',
        dateStr: '15/11/2026',
        timeStr: '10:30 AM',
      };

      const msgEn = formatReminder('upcoming_appointment', 'en', data);
      const msgTe = formatReminder('upcoming_appointment', 'te', data);

      expect(msgEn).toContain('health consultation');
      expect(msgEn).toContain('15/11/2026');
      expect(msgTe).toContain('వైద్య సంప్రదింపు');
      expect(msgTe).toContain('15/11/2026');
    });

    it('should run reminder engine and dispatch appointment reminders to patients with upcoming visits', async () => {
      // Create appointment 30 hours from now (within 24-48h window)
      const scheduledStart = new Date(Date.now() + 30 * 3600 * 1000);
      const appointment = await Appointment.create({
        appointmentCode: 'APT-REM-001',
        patientId: patient._id,
        scheduledStart,
        scheduledEnd: new Date(scheduledStart.getTime() + 30 * 60 * 1000),
        status: 'scheduled',
        type: 'physical',
      });

      const res = await request(app)
        .post('/api/v1/navigator/reminders/run')
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send();

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.remindersSent).toBeGreaterThanOrEqual(1);

      // Verify notification in database
      const notif = await Notification.findOne({
        recipientId: patient._id,
        channel: 'sms',
      });
      expect(notif).toBeDefined();
      expect(notif.messageTe).toBeDefined();
      expect(notif.messageEn).toBeDefined();
    });
  });

  describe('2. Strict Non-Sensitive Messaging Guardrail', () => {
    it('should detect and scrub any sensitive diagnostic words (cancer, carcinoma, malignant, stage IV, etc.)', () => {
      const leakingMessage = 'Your biopsy confirmed cancer stage IV carcinoma with malignancy. Please attend oncology checkup.';
      expect(hasSensitiveClinicalTerms(leakingMessage)).toBe(true);

      const scrubbed = sanitizeOutboundMessage(leakingMessage);
      expect(hasSensitiveClinicalTerms(scrubbed)).toBe(false);
      expect(scrubbed).not.toContain('cancer');
      expect(scrubbed).not.toContain('carcinoma');
      expect(scrubbed).not.toContain('malignancy');
      expect(scrubbed).not.toContain('stage IV');
      expect(scrubbed).toContain('health consultation');
    });

    it('should scrub Telugu clinical cancer terms (క్యాన్సర్, కణితి)', () => {
      const leakingTelugu = 'మీకు క్యాన్సర్ కణితి నిర్ధారణ అయింది. ఆసుపత్రికి రండి.';
      expect(hasSensitiveClinicalTerms(leakingTelugu)).toBe(true);

      const scrubbedTelugu = sanitizeOutboundMessage(leakingTelugu);
      expect(hasSensitiveClinicalTerms(scrubbedTelugu)).toBe(false);
      expect(scrubbedTelugu).not.toContain('క్యాన్సర్');
      expect(scrubbedTelugu).not.toContain('కణితి');
      expect(scrubbedTelugu).toContain('ఆరోగ్య పరీక్ష');
    });
  });

  describe('3. Multi-Level Escalation Ladder (Navigator -> MO -> District Admin)', () => {
    it('should escalate task overdue < 24h to Level 1 (Medical Officer)', async () => {
      // Task due 10 hours ago (< 24h overdue)
      const pastDueDate = new Date(Date.now() - 10 * 3600 * 1000);
      const task = await FollowUpTask.create({
        patientId: patient._id,
        navigatorId: navigatorUser._id,
        taskType: 'appointment_reminder',
        priority: 'routine',
        dueDate: pastDueDate,
        status: 'pending',
        escalationLevel: 0,
      });

      const res = await request(app)
        .post('/api/v1/navigator/reminders/run')
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send();

      expect(res.status).toBe(200);

      const updatedTask = await FollowUpTask.findById(task._id);
      expect(updatedTask.status).toBe('escalated');
      expect(updatedTask.escalationLevel).toBe(1);
      expect(updatedTask.escalatedAt).toBeDefined();

      // Check notification for MO
      const moAlert = await Notification.findOne({
        recipientRole: 'mo',
        priority: 'urgent',
      });
      expect(moAlert).toBeDefined();
      expect(moAlert.title).toContain('LEVEL 1');
    });

    it('should escalate task overdue >= 48h to Level 2 (District Admin)', async () => {
      // Task due 55 hours ago (>= 48h overdue)
      const pastDueDate = new Date(Date.now() - 55 * 3600 * 1000);
      const task = await FollowUpTask.create({
        patientId: patient._id,
        navigatorId: navigatorUser._id,
        taskType: 'missed_visit_followup',
        priority: 'urgent',
        dueDate: pastDueDate,
        status: 'escalated',
        escalationLevel: 1,
      });

      const res = await request(app)
        .post('/api/v1/navigator/reminders/run')
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send();

      expect(res.status).toBe(200);

      const updatedTask = await FollowUpTask.findById(task._id);
      expect(updatedTask.escalationLevel).toBe(2);

      // Check notification for District Admin
      const districtAlert = await Notification.findOne({
        recipientRole: 'district_admin',
        priority: 'emergency',
      });
      expect(districtAlert).toBeDefined();
      expect(districtAlert.title).toContain('LEVEL 2');
    });
  });

  describe('4. Patient Pathway Closeout Rules & Exit Reasons', () => {
    it('should REJECT closeout when an invalid or missing exit reason is provided', async () => {
      const res = await request(app)
        .post(`/api/v1/navigator/patients/${patient._id}/closeout`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          reason: 'invalid_arbitrary_reason_text',
        });

      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should ALLOW closeout when a valid documented exit reason is supplied and close active tasks', async () => {
      // Create active assignment and pending task
      await FollowUpTask.create({
        patientId: patient._id,
        navigatorId: navigatorUser._id,
        taskType: 'treatment_linkage_followup',
        dueDate: new Date(Date.now() + 100000),
        status: 'pending',
      });

      const res = await request(app)
        .post(`/api/v1/navigator/patients/${patient._id}/closeout`)
        .set('Authorization', `Bearer ${moToken}`)
        .send({
          reason: 'pathway_completed_treatment_finished',
          notes: 'Full curative surgical resection and adjuvant course completed at KGH; entered 6-month observation.',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.pathwayStatus).toBe('closed_out');
      expect(res.body.data.closeout.isClosed).toBe(true);
      expect(res.body.data.closeout.reason).toBe('pathway_completed_treatment_finished');

      // Verify pending tasks were automatically marked completed
      const pendingTasks = await FollowUpTask.find({
        patientId: patient._id,
        status: 'pending',
      });
      expect(pendingTasks.length).toBe(0);
    });
  });

  describe('5. Navigator Worklists (Four Dedicated Queues)', () => {
    it('should retrieve pending specialist assessments, investigations, treatment linkages, and overdue queues', async () => {
      // 1. Pending specialist assessment referral
      await Referral.create({
        referralCode: 'REF-WL-01',
        patientId: patient._id,
        designatedHospital: facility._id,
        status: 'accepted',
        priority: 'urgent',
      });

      // 2. Pending investigation
      await Investigation.create({
        patientId: patient._id,
        orderedBy: moUser._id,
        facility: facility._id,
        type: 'biopsy',
        status: 'advised',
      });

      // 3. Pending treatment linkage (Clinical conclusion recorded but no treatment linkage)
      await ClinicalConclusion.create({
        patientId: patient._id,
        category: 'pathology_confirmed_malignancy',
        anatomicalSite: 'tongue',
        clinicalFindings: 'Moderately differentiated SCC',
        signedBy: moUser._id,
        signedByRole: 'mo',
        signatureHash: 'dummyconclusionsig',
      });

      const res = await request(app)
        .get('/api/v1/navigator/worklists')
        .set('Authorization', `Bearer ${navigatorToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.pendingSpecialistAssessments.count).toBeGreaterThanOrEqual(1);
      expect(res.body.data.pendingInvestigations.count).toBeGreaterThanOrEqual(1);
      expect(res.body.data.pendingTreatmentLinkage.count).toBeGreaterThanOrEqual(1);
      expect(res.body.data.overdue).toBeDefined();
    });
  });

  describe('6. Missed Appointment Reasons & Transport Support', () => {
    it('should record coded missed appointment reason and spawn follow-up task', async () => {
      const res = await request(app)
        .post('/api/v1/navigator/missed-reasons')
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send({
          patientId: patient._id.toString(),
          codedReason: 'distance_terrain_barrier',
          freeTextReason: 'Heavy monsoon rains blocked ghat road from Munchingput; bridge submerged.',
          resolutionPlan: 'Arrange ITDA 4x4 tribal emergency vehicle when water recedes.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.codedReason).toBe('distance_terrain_barrier');

      // Verify urgent follow-up task spawned
      const task = await FollowUpTask.findOne({
        patientId: patient._id,
        taskType: 'missed_visit_followup',
      });
      expect(task).toBeDefined();
      expect(task.priority).toBe('urgent');
    });

    it('should request tribal transport support for hospital visit', async () => {
      const res = await request(app)
        .post('/api/v1/navigator/transport')
        .set('Authorization', `Bearer ${navigatorToken}`)
        .send({
          patientId: patient._id.toString(),
          facilityId: facility._id.toString(),
          travelDate: new Date(Date.now() + 48 * 3600 * 1000).toISOString(),
          transportMode: 'itda_tribal_ambulance',
          pickupLocation: 'Korukonda Junction, Chintapalli',
          escortRequired: true,
          escortName: 'K. Apparao (Son)',
          stipendAmountInr: 500,
          notes: 'Patient frail and elderly; needs physical assistance boarding.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.transportMode).toBe('itda_tribal_ambulance');
      expect(res.body.data.escortRequired).toBe(true);
    });
  });
});
