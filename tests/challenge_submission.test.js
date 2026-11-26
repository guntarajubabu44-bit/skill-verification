import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../app.js';
import { User } from '../models/user.model.js';
import { Skill } from '../models/skill.model.js';
import { Challenge } from '../models/challenge.model.js';
import { Submission } from '../models/submission.model.js';
import { signAccessToken } from '../services/token.service.js';

describe('Challenge Catalog & Submission Engine', () => {
  let adminUser, adminToken;
  let verifierUser, verifierToken;
  let learner1, learner1Token;
  let learner2, learner2Token;
  let sampleSkill;

  beforeEach(async () => {
    // 1. Create Admin
    adminUser = await User.create({
      name: 'Admin Boss',
      email: `admin_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Admin@123', 12),
      role: 'admin',
      isActive: true,
      emailVerified: true,
    });
    adminToken = signAccessToken(adminUser);

    // 2. Create Verifier
    verifierUser = await User.create({
      name: 'Vera Verifier',
      email: `verifier_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Verifier@123', 12),
      role: 'verifier',
      isActive: true,
      emailVerified: true,
    });
    verifierToken = signAccessToken(verifierUser);

    // 3. Create Learner 1
    learner1 = await User.create({
      name: 'Leo Learner',
      email: `learner1_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Learner@123', 12),
      role: 'learner',
      isActive: true,
      emailVerified: true,
    });
    learner1Token = signAccessToken(learner1);

    // 4. Create Learner 2
    learner2 = await User.create({
      name: 'Lana Learner',
      email: `learner2_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Learner@123', 12),
      role: 'learner',
      isActive: true,
      emailVerified: true,
    });
    learner2Token = signAccessToken(learner2);

    // 5. Create Skill
    sampleSkill = await Skill.create({
      name: 'Node.js Backend Architecture',
      slug: `nodejs-backend-architecture-${Date.now()}`,
      category: 'Software Engineering',
      isActive: true,
    });
  });

  describe('Skill Taxonomy Endpoints', () => {
    it('GET /api/v1/skills should return active skills', async () => {
      const res = await request(app).get('/api/v1/skills');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(Array.isArray(res.body.data.skills)).toBe(true);
      expect(res.body.data.skills.length).toBeGreaterThanOrEqual(1);
    });

    it('POST /api/v1/skills should allow admin to create a skill', async () => {
      const res = await request(app)
        .post('/api/v1/skills')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          name: 'React Performance Tuning',
          category: 'Frontend Development',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.skill.name).toBe('React Performance Tuning');
      expect(res.body.data.skill.slug).toContain('react-performance-tuning');
    });

    it('POST /api/v1/skills should reject learner from creating a skill', async () => {
      const res = await request(app)
        .post('/api/v1/skills')
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({
          name: 'Unauthorized Skill',
          category: 'Security',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
    });
  });

  describe('Challenge Catalog Endpoints', () => {
    const validChallengePayload = (skillId) => ({
      title: 'Build a Distributed Rate Limiter',
      description: '# Distributed Rate Limiter\nImplement a sliding window rate limiter using Redis and Express.',
      skill: skillId.toString(),
      difficulty: 'intermediate',
      rubric: [
        { criterion: 'Algorithm correctness', weight: 40, maxScore: 10 },
        { criterion: 'Concurrency & Race Conditions', weight: 30, maxScore: 10 },
        { criterion: 'Code Quality & Tests', weight: 30, maxScore: 10 },
      ], // Total weights: 40 + 30 + 30 = 100
      deliverables: ['GitHub Repository URL', 'Architecture Markdown Writeup'],
      estimatedHours: 4,
      reviewFee: 50000, // 500 INR in paise
      passingScore: 75,
      status: 'published',
    });

    it('POST /api/v1/challenges should create challenge when rubric weights total exactly 100', async () => {
      const payload = validChallengePayload(sampleSkill._id);
      const res = await request(app)
        .post('/api/v1/challenges')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send(payload);

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.challenge.title).toBe(payload.title);
      expect(res.body.data.challenge.slug).toContain('build-a-distributed-rate-limiter');
      expect(res.body.data.challenge.status).toBe('published');
    });

    it('POST /api/v1/challenges should reject challenge if rubric weights do not equal 100', async () => {
      const payload = validChallengePayload(sampleSkill._id);
      payload.rubric[0].weight = 50; // Total: 50 + 30 + 30 = 110 != 100

      const res = await request(app)
        .post('/api/v1/challenges')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send(payload);

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(JSON.stringify(res.body)).toContain('Rubric weights must total exactly 100');
    });

    it('GET /api/v1/challenges should list published challenges and filter by difficulty', async () => {
      const payload = validChallengePayload(sampleSkill._id);
      await request(app)
        .post('/api/v1/challenges')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send(payload);

      const res = await request(app).get('/api/v1/challenges?difficulty=intermediate');

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.challenges.length).toBeGreaterThanOrEqual(1);
      expect(res.body.data.challenges[0].difficulty).toBe('intermediate');
    });

    it('GET /api/v1/challenges/:id should retrieve challenge by ID and slug', async () => {
      const payload = validChallengePayload(sampleSkill._id);
      const createRes = await request(app)
        .post('/api/v1/challenges')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send(payload);

      const challengeId = createRes.body.data.challenge._id;
      const slug = createRes.body.data.challenge.slug;

      // By ID
      const resById = await request(app).get(`/api/v1/challenges/${challengeId}`);
      expect(resById.status).toBe(200);
      expect(resById.body.data.challenge._id).toBe(challengeId);

      // By Slug
      const resBySlug = await request(app).get(`/api/v1/challenges/${slug}`);
      expect(resBySlug.status).toBe(200);
      expect(resBySlug.body.data.challenge.slug).toBe(slug);
    });

    it('PATCH /api/v1/challenges/:id should allow creator to update challenge', async () => {
      const payload = validChallengePayload(sampleSkill._id);
      const createRes = await request(app)
        .post('/api/v1/challenges')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send(payload);

      const challengeId = createRes.body.data.challenge._id;

      const updateRes = await request(app)
        .patch(`/api/v1/challenges/${challengeId}`)
        .set('Authorization', `Bearer ${verifierToken}`)
        .send({
          passingScore: 80,
          estimatedHours: 6,
        });

      expect(updateRes.status).toBe(200);
      expect(updateRes.body.data.challenge.passingScore).toBe(80);
      expect(updateRes.body.data.challenge.estimatedHours).toBe(6);
    });

    it('PATCH /api/v1/challenges/:id should reject update from non-creator/non-admin', async () => {
      const payload = validChallengePayload(sampleSkill._id);
      const createRes = await request(app)
        .post('/api/v1/challenges')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send(payload);

      const challengeId = createRes.body.data.challenge._id;

      const updateRes = await request(app)
        .patch(`/api/v1/challenges/${challengeId}`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ passingScore: 50 });

      expect(updateRes.status).toBe(403);
      expect(updateRes.body.success).toBe(false);
    });
  });

  describe('Submission Engine & Ownership Rules', () => {
    let testChallenge;

    beforeEach(async () => {
      testChallenge = await Challenge.create({
        title: 'Microservices Communication Challenge',
        slug: `microservices-challenge-${Date.now()}`,
        description: 'Implement gRPC and RabbitMQ messaging.',
        skill: sampleSkill._id,
        difficulty: 'advanced',
        rubric: [{ criterion: 'Core gRPC setup', weight: 100, maxScore: 10 }],
        reviewFee: 0, // Free challenge
        passingScore: 70,
        status: 'published',
        createdBy: adminUser._id,
      });
    });

    it('POST /challenges/:id/submissions should create a submission starting with attempt 1', async () => {
      const res = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({
          repoUrl: 'https://github.com/learner/grpc-service',
          writeup: 'Initial draft implementation notes.',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.submission.attempt).toBe(1);
      expect(res.body.data.submission.status).toBe('draft');
      expect(res.body.data.submission.learner._id).toBe(learner1._id.toString());
    });

    it('POST /submissions/:id/files should upload and attach files up to the 5 files limit', async () => {
      // 1. Create draft submission
      const subRes = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({});

      const submissionId = subRes.body.data.submission._id;

      // 2. Upload allowed files (pdf, txt, md)
      const uploadRes = await request(app)
        .post(`/api/v1/submissions/${submissionId}/files`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .attach('files', Buffer.from('%PDF-1.7\nArchitecture diagram content'), 'architecture.pdf')
        .attach('files', Buffer.from('# Readme notes'), 'readme.md');

      expect(uploadRes.status).toBe(200);
      expect(uploadRes.body.success).toBe(true);
      expect(uploadRes.body.data.files.length).toBe(2);
      expect(uploadRes.body.data.files[0].name).toBe('architecture.pdf');
    });

    it('POST /submissions/:id/files should reject invalid file extensions', async () => {
      const subRes = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({});

      const submissionId = subRes.body.data.submission._id;

      const uploadRes = await request(app)
        .post(`/api/v1/submissions/${submissionId}/files`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .attach('files', Buffer.from('binary bad content'), 'malicious.exe');

      expect(uploadRes.status).toBe(400);
      expect(uploadRes.body.success).toBe(false);
      expect(uploadRes.body.message).toContain('not permitted');
    });

    it('PUT /submissions/:id should update draft and finalize submit with revision history snapshot', async () => {
      const subRes = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({});

      const submissionId = subRes.body.data.submission._id;

      // Update and finalize submit
      const putRes = await request(app)
        .put(`/api/v1/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({
          repoUrl: 'https://github.com/learner/completed-grpc',
          liveUrl: 'https://grpc-demo.example.com',
          writeup: 'Final architecture writeup with benchmarks.',
          submit: true,
          note: 'Ready for review',
        });

      expect(putRes.status).toBe(200);
      expect(putRes.body.success).toBe(true);
      expect(putRes.body.data.submission.status).toBe('paid'); // Free challenge transitions to paid
      expect(putRes.body.data.submission.revisionHistory.length).toBe(1);
      expect(putRes.body.data.submission.revisionHistory[0].note).toBe('Ready for review');

      // Attempting to edit after submission must now be rejected (only draft or revision_requested allowed)
      const editAfterSubmit = await request(app)
        .put(`/api/v1/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ writeup: 'Post-submission edit attempt' });

      expect(editAfterSubmit.status).toBe(400);
      expect(editAfterSubmit.body.message).toContain('cannot be edited in status');
    });

    it('should enforce max 3 attempts per challenge', async () => {
      // Attempt 1: create and submit
      const sub1 = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ writeup: 'Attempt 1 writeup' });
      await request(app)
        .put(`/api/v1/submissions/${sub1.body.data.submission._id}`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ submit: true });

      // Attempt 2: create and submit
      const sub2 = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ writeup: 'Attempt 2 writeup' });
      expect(sub2.body.data.submission.attempt).toBe(2);
      await request(app)
        .put(`/api/v1/submissions/${sub2.body.data.submission._id}`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ submit: true });

      // Attempt 3: create and submit
      const sub3 = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ writeup: 'Attempt 3 writeup' });
      expect(sub3.body.data.submission.attempt).toBe(3);
      await request(app)
        .put(`/api/v1/submissions/${sub3.body.data.submission._id}`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ submit: true });

      // Attempt 4: MUST FAIL with max attempts reached
      const sub4 = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ writeup: 'Attempt 4 forbidden' });

      expect(sub4.status).toBe(400);
      expect(sub4.body.message).toContain('Maximum submission attempts (3) reached');
    });

    it('Ownership Rules: learner can read only their own, verifier only if assigned, admin can read all', async () => {
      // Learner 1 creates submission
      const sub1Res = await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ writeup: 'Secret code' });
      const submissionId = sub1Res.body.data.submission._id;

      // 1. Learner 1 CAN read their own
      const l1Get = await request(app)
        .get(`/api/v1/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${learner1Token}`);
      expect(l1Get.status).toBe(200);

      // 2. Learner 2 CANNOT read Learner 1's submission (403 Forbidden)
      const l2Get = await request(app)
        .get(`/api/v1/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${learner2Token}`);
      expect(l2Get.status).toBe(403);
      expect(l2Get.body.message).toContain('permission');

      // 3. Unassigned verifier CANNOT read submission (403 Forbidden)
      const unassignedVerifierGet = await request(app)
        .get(`/api/v1/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${verifierToken}`);
      expect(unassignedVerifierGet.status).toBe(403);

      // 4. Assign verifier to this submission
      await Submission.findByIdAndUpdate(submissionId, {
        assignedVerifier: verifierUser._id,
      });

      // Now assigned verifier CAN read it
      const assignedVerifierGet = await request(app)
        .get(`/api/v1/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${verifierToken}`);
      expect(assignedVerifierGet.status).toBe(200);

      // 5. Admin CAN read all submissions
      const adminGet = await request(app)
        .get(`/api/v1/submissions/${submissionId}`)
        .set('Authorization', `Bearer ${adminToken}`);
      expect(adminGet.status).toBe(200);
    });

    it('GET /api/v1/submissions should list only the authenticated learner submissions', async () => {
      // Learner 1 submission
      await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner1Token}`)
        .send({ writeup: 'Learner 1 work' });

      // Learner 2 submission
      await request(app)
        .post(`/api/v1/challenges/${testChallenge._id}/submissions`)
        .set('Authorization', `Bearer ${learner2Token}`)
        .send({ writeup: 'Learner 2 work' });

      const l1List = await request(app)
        .get('/api/v1/submissions')
        .set('Authorization', `Bearer ${learner1Token}`);

      expect(l1List.status).toBe(200);
      expect(l1List.body.data.submissions.length).toBe(1);
      expect(l1List.body.data.submissions[0].learner).toBe(learner1._id.toString());
    });
  });
});
