import request from 'supertest';
import app from '../app.js';
import { Screening } from '../src/models/Screening.js';
import { ClinicalReview } from '../src/models/ClinicalReview.js';
import { Referral } from '../src/models/Referral.js';
import { Appointment } from '../src/models/Appointment.js';
import { Investigation } from '../src/models/Investigation.js';

describe('Phase 2: Core Infrastructure & Public Stats API', () => {
  describe('GET /api/v1/health', () => {
    it('should return 200 with service health and connected database', async () => {
      const res = await request(app).get('/api/v1/health');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toBeDefined();
      expect(res.body.data.status).toBe('healthy');
      expect(res.body.data.database.connected).toBe(true);
      expect(res.body.data.service).toBe('Aarogya Drishti Backend API');
      expect(res.body.error).toBeNull();
    });
  });

  describe('GET /api/v1/public/stats', () => {
    it('should return real zeros when database is empty (no fake numbers)', async () => {
      const res = await request(app).get('/api/v1/public/stats');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.error).toBeNull();
      expect(res.body.data).toEqual({
        totalScreenings: 0,
        doctorReviews: 0,
        referrals: 0,
        completedAppointments: 0,
        pendingInvestigations: 0,
        generatedAt: expect.any(String),
      });
    });

    it('should accurately reflect inserted documents in real-time', async () => {
      // 1. Insert 3 Screenings (2 active, 1 soft-deleted)
      await Screening.create([
        { phcId: 'PHC-01', status: 'submitted' },
        { phcId: 'PHC-01', status: 'reviewed' },
        { phcId: 'PHC-02', status: 'submitted', isDeleted: true }, // must be excluded
      ]);

      // 2. Insert 2 Clinical Reviews (1 signed, 1 draft)
      await ClinicalReview.create([
        { status: 'signed', decision: 'urgent_referral' },
        { status: 'draft', decision: 'routine_followup' }, // draft not yet final
      ]);

      // 3. Insert 2 Referrals
      await Referral.create([
        { referralCode: 'REF-001', status: 'created' },
        { referralCode: 'REF-002', status: 'accepted' },
      ]);

      // 4. Insert 3 Appointments (1 completed, 1 attended, 1 scheduled)
      await Appointment.create([
        { appointmentCode: 'APT-001', status: 'completed' },
        { appointmentCode: 'APT-002', status: 'attended' },
        { appointmentCode: 'APT-003', status: 'scheduled' }, // not completed
      ]);

      // 5. Insert 3 Investigations (2 pending stages, 1 closed)
      await Investigation.create([
        { type: 'biopsy', status: 'advised' },
        { type: 'histopathology', status: 'report_pending' },
        { type: 'biopsy', status: 'closed' }, // not pending
      ]);

      const res = await request(app).get('/api/v1/public/stats');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalScreenings).toBe(2);
      expect(res.body.data.doctorReviews).toBe(1);
      expect(res.body.data.referrals).toBe(2);
      expect(res.body.data.completedAppointments).toBe(2);
      expect(res.body.data.pendingInvestigations).toBe(2);
      expect(res.body.error).toBeNull();
    });
  });

  describe('Standard Response Envelope and Error Handling', () => {
    it('should return standardized 404 envelope with English and Telugu messages for unknown routes', async () => {
      const res = await request(app).get('/api/v1/unknown-endpoint');

      expect(res.status).toBe(404);
      expect(res.body.success).toBe(false);
      expect(res.body.data).toBeNull();
      expect(res.body.error).toBeDefined();
      expect(res.body.error.code).toBe('NOT_FOUND');
      expect(res.body.error.messageEn).toContain('does not exist');
      expect(res.body.error.messageTe).toBeDefined();
    });
  });
});
