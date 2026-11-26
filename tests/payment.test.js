import request from 'supertest';
import bcrypt from 'bcrypt';
import crypto from 'node:crypto';
import app from '../app.js';
import { User } from '../models/user.model.js';
import { Skill } from '../models/skill.model.js';
import { Challenge } from '../models/challenge.model.js';
import { Submission } from '../models/submission.model.js';
import { Review } from '../models/review.model.js';
import { Payment } from '../models/payment.model.js';
import { Payout } from '../models/payout.model.js';
import { WebhookEvent } from '../models/webhookEvent.model.js';
import { VerifierProfile } from '../models/verifierProfile.model.js';
import { signAccessToken } from '../services/token.service.js';
import { env } from '../config/env.js';

describe('Transparent Review Payments & Escrow Ledger (Razorpay)', () => {
  let adminUser, adminToken;
  let verifierUser, verifierToken, _verifierProfile;
  let learnerUser, learnerToken;
  let skill, challenge, submission;

  beforeEach(async () => {
    // 1. Users
    adminUser = await User.create({
      name: 'Super Admin',
      email: `admin_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Admin@123', 12),
      role: 'admin',
      isActive: true,
      emailVerified: true,
    });
    adminToken = signAccessToken(adminUser);

    verifierUser = await User.create({
      name: 'Victor Verifier',
      email: `verifier_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Verifier@123', 12),
      role: 'verifier',
      isActive: true,
      emailVerified: true,
    });
    verifierToken = signAccessToken(verifierUser);

    learnerUser = await User.create({
      name: 'Liam Learner',
      email: `learner_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Learner@123', 12),
      role: 'learner',
      isActive: true,
      emailVerified: true,
    });
    learnerToken = signAccessToken(learnerUser);

    // 2. Skill & Verifier Profile
    skill = await Skill.create({
      name: 'Distributed Systems',
      slug: `distributed-systems-${Date.now()}`,
      category: 'Backend Engineering',
      status: 'active',
    });

    _verifierProfile = await VerifierProfile.create({
      user: verifierUser._id,
      company: 'Cloud Scale Inc.',
      expertise: [skill._id],
      status: 'approved',
      isAvailable: true,
      maxActiveReviews: 3,
      activeReviews: 0,
    });

    // 3. Challenge with 500 INR (50000 Paise) reviewFee
    challenge = await Challenge.create({
      title: 'Consensus Algorithm Implementation',
      slug: `consensus-challenge-${Date.now()}`,
      description: 'Implement Raft or Paxos consensus protocol.',
      skill: skill._id,
      difficulty: 'advanced',
      passingScore: 70,
      reviewFee: 50000, // ₹500 in paise
      status: 'published',
      createdBy: adminUser._id,
      rubric: [
        {
          criterion: 'Safety and Liveness',
          description: 'No split brain or deadlocks',
          weight: 100,
          maxScore: 100,
        },
      ],
    });

    // 4. Submission
    submission = await Submission.create({
      learner: learnerUser._id,
      challenge: challenge._id,
      attempt: 1,
      repoUrl: 'https://github.com/liam/raft',
      writeup: 'Built complete Raft leader election.',
      status: 'draft',
    });
  });

  describe('POST /api/v1/payments/orders', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app)
        .post('/api/v1/payments/orders')
        .send({ submissionId: submission._id });

      expect(res.status).toBe(401);
    });

    it('should create a Razorpay order deriving the fee strictly from challenge reviewFee', async () => {
      // Even if client attempts to pass a malicious amount, it must be ignored
      const res = await request(app)
        .post('/api/v1/payments/orders')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({
          submissionId: submission._id.toString(),
          amount: 100, // malicious client tamper attempted
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      const { payment, razorpayOrder } = res.body.data;
      expect(payment.amountPaise).toBe(50000); // exactly ₹500 from challenge
      expect(payment.platformFeePaise).toBe(10000); // 20% platform fee = ₹100
      expect(payment.verifierSharePaise).toBe(40000); // 80% verifier pay = ₹400
      expect(payment.status).toBe('created');
      expect(payment.currency).toBe('INR');
      expect(payment.razorpayOrderId).toBeDefined();

      // Check transparent breakdown
      expect(payment.breakdown).toBeDefined();
      expect(payment.breakdown.fee).toBe(50000);
      expect(payment.breakdown.platformCut).toBe(10000);
      expect(payment.breakdown.verifierPay).toBe(40000);
      expect(payment.breakdown.gst).toBe(1800); // 18% GST on platform fee

      // Check initial timeline
      expect(payment.timeline.length).toBe(1);
      expect(payment.timeline[0].status).toBe('created');
      expect(payment.timeline[0].note).toContain('Order');

      // Verify Razorpay Order Object
      expect(razorpayOrder.amount).toBe(50000);
      expect(razorpayOrder.currency).toBe('INR');
    });

    it('should update submission status to pending_payment', async () => {
      await request(app)
        .post('/api/v1/payments/orders')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({ submissionId: submission._id.toString() });

      const updatedSub = await Submission.findById(submission._id);
      expect(updatedSub.status).toBe('pending_payment');
    });
  });

  describe('Client Payment Verification (POST /api/v1/payments/verify)', () => {
    let orderId;

    beforeEach(async () => {
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({ submissionId: submission._id.toString() });

      orderId = orderRes.body.data.payment.razorpayOrderId;
    });

    it('should verify payment signature, place funds in escrow (held), and assign verifier automatically', async () => {
      const paymentId = 'pay_' + crypto.randomBytes(8).toString('hex');
      const eventPayload = { event: 'payment.captured', event_id: `evt_journey_${Date.now()}`, payload: { payment: { entity: { id: paymentId, order_id: orderId, amount: 50000, currency: 'INR', status: 'captured' } } } };
      const rawBody = JSON.stringify(eventPayload);
      const signature = crypto.createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET).update(rawBody).digest('hex');
      const res = await request(app).post('/api/v1/payments/webhook').set('x-razorpay-signature', signature).set('Content-Type', 'application/json').send(rawBody);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const payment = await Payment.findOne({ submission: submission._id });
      expect(payment.status).toBe('held'); // Escrow status
      expect(payment.razorpayPaymentId).toBe(paymentId);
      expect(payment.verifier.toString()).toBe(verifierUser._id.toString());

      // Timeline must show paid and held transitions
      expect(payment.timeline.some((t) => t.status === 'paid')).toBe(true);
      expect(payment.timeline.some((t) => t.status === 'held')).toBe(true);

      // Verify submission transitioned to under_review with assigned verifier
      const updatedSub = await Submission.findById(submission._id);
      expect(updatedSub.status).toBe('under_review');
      expect(updatedSub.assignedVerifier.toString()).toBe(verifierUser._id.toString());

      // Verifier active reviews must have incremented
      const updatedProfile = await VerifierProfile.findOne({ user: verifierUser._id });
      expect(updatedProfile.activeReviews).toBe(1);

      const assignedReview = await Review.findOne({ submission: submission._id });
      expect(assignedReview.status).toBe('assigned');
      const acceptRes = await request(app).post(`/api/v1/reviews/${assignedReview._id}/accept`).set('Authorization', `Bearer ${verifierToken}`);
      expect(acceptRes.status).toBe(200);
      const completeRes = await request(app).patch(`/api/v1/reviews/${assignedReview._id}/complete`)
        .set('Authorization', `Bearer ${verifierToken}`)
        .send({ decision: 'approved', score: 92, feedback: 'Excellent implementation and clear evidence.' });
      expect(completeRes.status).toBe(200);
      expect(completeRes.body.data.credential.credentialId).toBeDefined();
      const credentialId = completeRes.body.data.credential.credentialId;
      const publicVerifyRes = await request(app).get(`/verify/${credentialId}`);
      expect(publicVerifyRes.status).toBe(200);
      expect(publicVerifyRes.body.data.status).toBe('valid');

      const employerUser = await User.create({ name: 'Hiring Employer', email: `employer-${Date.now()}@example.test`, passwordHash: 'test', role: 'employer', isActive: true });
      const employerRes = await request(app).get(`/api/v1/employer/verify/${credentialId}`).set('Authorization', `Bearer ${signAccessToken(employerUser)}`);
      expect(employerRes.status).toBe(200);
      expect(employerRes.body.data.status).toBe('valid');
    });

    it('should reject invalid payment signatures with 400', async () => {
      const res = await request(app)
        .post('/api/v1/payments/verify')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: 'pay_fraud123',
          razorpaySignature: 'invalid_forged_signature',
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid Razorpay payment signature');
    });
  });

  describe('Razorpay Webhook (POST /api/v1/payments/webhook)', () => {
    let orderId, paymentDoc;

    beforeEach(async () => {
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({ submissionId: submission._id.toString() });

      orderId = orderRes.body.data.payment.razorpayOrderId;
      paymentDoc = orderRes.body.data.payment;
    });

    it('should verify raw body signature and process payment.captured event into escrow', async () => {
      const eventPayload = {
        event: 'payment.captured',
        event_id: `evt_${Date.now()}`,
        payload: {
          payment: {
            entity: {
              id: 'pay_capture_test_123',
              order_id: orderId,
              amount: 50000,
              currency: 'INR',
              status: 'captured',
            },
          },
        },
      };

      const rawBody = JSON.stringify(eventPayload);
      const signature = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');

      const res = await request(app)
        .post('/api/v1/payments/webhook')
        .set('x-razorpay-signature', signature)
        .set('Content-Type', 'application/json')
        .send(rawBody);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('success');

      // Check Payment record is in held (escrow)
      const updatedPayment = await Payment.findById(paymentDoc._id);
      expect(updatedPayment.status).toBe('held');

      // Check WebhookEvent was saved
      const savedEvent = await WebhookEvent.findOne({ eventId: eventPayload.event_id });
      expect(savedEvent).not.toBeNull();
      expect(savedEvent.type).toBe('payment.captured');
    });

    it('should be idempotent: duplicate webhook event is recognized and not re-processed', async () => {
      const eventId = `evt_duplicate_${Date.now()}`;
      const eventPayload = {
        event: 'payment.captured',
        event_id: eventId,
        payload: {
          payment: {
            entity: {
              id: 'pay_dup_test',
              order_id: orderId,
              amount: 50000,
            },
          },
        },
      };

      const rawBody = JSON.stringify(eventPayload);
      const signature = crypto
        .createHmac('sha256', env.RAZORPAY_WEBHOOK_SECRET)
        .update(rawBody)
        .digest('hex');

      // First webhook
      const res1 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('x-razorpay-signature', signature)
        .set('Content-Type', 'application/json')
        .send(rawBody);
      expect(res1.body.data.status).toBe('success');

      // Duplicate webhook
      const res2 = await request(app)
        .post('/api/v1/payments/webhook')
        .set('x-razorpay-signature', signature)
        .set('Content-Type', 'application/json')
        .send(rawBody);
      expect(res2.body.data.status).toBe('already_processed');

      const count = await WebhookEvent.countDocuments({ eventId });
      expect(count).toBe(1);
    });

    it('should reject webhook with forged or invalid signature with 400', async () => {
      const rawBody = JSON.stringify({ event: 'payment.captured' });

      const res = await request(app)
        .post('/api/v1/payments/webhook')
        .set('x-razorpay-signature', 'forged_signature_hex')
        .set('Content-Type', 'application/json')
        .send(rawBody);

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Invalid Razorpay webhook signature');
    });
  });

  describe('Payout Release Flow (POST /api/v1/payments/payouts/release)', () => {
    let paymentDoc, completedReview;

    beforeEach(async () => {
      // 1. Order + Verify
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({ submissionId: submission._id.toString() });

      const orderId = orderRes.body.data.payment.razorpayOrderId;
      const paymentId = 'pay_' + Date.now();
      const signature = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const verifyRes = await request(app)
        .post('/api/v1/payments/verify')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: signature,
        });

      paymentDoc = verifyRes.body.data.payment;

      // 2. Completed Review (Approved or Rejected after real review)
      completedReview = await Review.create({
        submission: submission._id,
        challenge: challenge._id,
        learner: learnerUser._id,
        verifier: verifierUser._id,
        decision: 'approved',
        score: 88,
        status: 'completed',
        feedback: 'Thorough implementation with clean tests.',
      });
    });

    it('should release payout to verifier when review is completed and transition payment to released', async () => {
      const res = await request(app)
        .post('/api/v1/payments/payouts/release')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          paymentId: paymentDoc._id.toString(),
          reviewId: completedReview._id.toString(),
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const { payment, payout } = res.body.data;
      expect(payment.status).toBe('released');

      // Check Payout ledger entry
      expect(payout).toBeDefined();
      expect(payout.amountPaise).toBe(40000); // ₹400 verifier share
      expect(payout.status).toBe('paid');
      expect(payout.verifier.toString()).toBe(verifierUser._id.toString());
      expect(payout.method).toBe('bank_transfer');

      // Verify in DB
      const dbPayout = await Payout.findOne({ payment: paymentDoc._id });
      expect(dbPayout).not.toBeNull();
      expect(dbPayout.amountPaise).toBe(40000);

      // Payment timeline must document payout release
      const updatedPayment = await Payment.findById(paymentDoc._id);
      expect(updatedPayment.timeline.some((t) => t.status === 'released')).toBe(true);
    });

    it('should reject releasing payout if review is not completed or missing', async () => {
      const incompleteReview = await Review.create({
        submission: submission._id,
        challenge: challenge._id,
        learner: learnerUser._id,
        verifier: verifierUser._id,
        decision: 'revision_requested',
        score: 50,
        status: 'in_progress',
        feedback: 'Waiting for revisions',
      });

      const res = await request(app)
        .post('/api/v1/payments/payouts/release')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          paymentId: paymentDoc._id.toString(),
          reviewId: incompleteReview._id.toString(),
        });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('Review must be completed');
    });
  });

  describe('Refund Flow (POST /api/v1/payments/:id/refund)', () => {
    let paymentDoc;

    beforeEach(async () => {
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({ submissionId: submission._id.toString() });

      const orderId = orderRes.body.data.payment.razorpayOrderId;
      const paymentId = 'pay_' + Date.now();
      const signature = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      const verifyRes = await request(app)
        .post('/api/v1/payments/verify')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: signature,
        });

      paymentDoc = verifyRes.body.data.payment;
    });

    it('should process refund when initiated by admin, update timeline, and transition status to refunded', async () => {
      const res = await request(app)
        .post(`/api/v1/payments/${paymentDoc._id}/refund`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'No verifier available within deadline' });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const payment = res.body.data.payment;
      expect(payment.status).toBe('refunded');
      expect(payment.refundId).toBeDefined();

      // Check DB
      const dbPayment = await Payment.findById(paymentDoc._id);
      expect(dbPayment.status).toBe('refunded');
      expect(dbPayment.timeline.some((t) => t.status === 'refunded')).toBe(true);

      // Verifier active reviews count should decrement
      const updatedProfile = await VerifierProfile.findOne({ user: verifierUser._id });
      expect(updatedProfile.activeReviews).toBe(0);
    });
  });

  describe('Payment History (GET /api/v1/payments/history)', () => {
    beforeEach(async () => {
      const orderRes = await request(app)
        .post('/api/v1/payments/orders')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({ submissionId: submission._id.toString() });

      const orderId = orderRes.body.data.payment.razorpayOrderId;
      const paymentId = 'pay_' + Date.now();
      const signature = crypto
        .createHmac('sha256', env.RAZORPAY_KEY_SECRET)
        .update(`${orderId}|${paymentId}`)
        .digest('hex');

      await request(app)
        .post('/api/v1/payments/verify')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({
          razorpayOrderId: orderId,
          razorpayPaymentId: paymentId,
          razorpaySignature: signature,
        });
    });

    it('should return transparent payment history with breakdown and timeline to learner', async () => {
      const res = await request(app)
        .get('/api/v1/payments/history')
        .set('Authorization', `Bearer ${learnerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const payments = res.body.data.payments;
      expect(payments.length).toBeGreaterThanOrEqual(1);

      const p = payments[0];
      expect(p.amountPaise).toBe(50000);
      expect(p.breakdown).toBeDefined();
      expect(p.breakdown.platformCut).toBe(10000);
      expect(p.breakdown.verifierPay).toBe(40000);
      expect(p.timeline.length).toBeGreaterThanOrEqual(2);
    });

    it('should return verifier payments transparently to assigned verifier', async () => {
      const res = await request(app)
        .get('/api/v1/payments/history')
        .set('Authorization', `Bearer ${verifierToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.payments.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.payments[0].verifierSharePaise).toBe(40000);
    });
  });
});
