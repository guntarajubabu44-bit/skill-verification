import request from 'supertest';
import bcrypt from 'bcrypt';
import app from '../app.js';
import { User } from '../models/user.model.js';
import { Skill } from '../models/skill.model.js';
import { Challenge } from '../models/challenge.model.js';
import { Submission } from '../models/submission.model.js';
import { Review } from '../models/review.model.js';
import { Credential } from '../models/credential.model.js';
import { AuditLog } from '../models/auditLog.model.js';
import { signAccessToken } from '../services/token.service.js';
import credentialService, {
  canonicalize,
  computeHash,
  signHash,
  verifySignature,
  getKeyPair,
} from '../services/credential.service.js';

describe('Evidence-Based Credential Service & Public Verification', () => {
  let adminUser, adminToken;
  let verifierUser, verifierToken;
  let learnerUser, learnerToken;
  let otherLearner, otherLearnerToken;
  let skill, challenge, submission, approvedReview;

  beforeEach(async () => {
    // 1. Users
    adminUser = await User.create({
      name: 'System Admin',
      email: `admin_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Admin@123', 12),
      role: 'admin',
      isActive: true,
      emailVerified: true,
    });
    adminToken = signAccessToken(adminUser);

    verifierUser = await User.create({
      name: 'Dr. Verifier',
      email: `verifier_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Verifier@123', 12),
      role: 'verifier',
      isActive: true,
      emailVerified: true,
    });
    verifierToken = signAccessToken(verifierUser);

    learnerUser = await User.create({
      name: 'Alice Learner',
      email: `alice_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Learner@123', 12),
      role: 'learner',
      isActive: true,
      emailVerified: true,
    });
    learnerToken = signAccessToken(learnerUser);

    otherLearner = await User.create({
      name: 'Bob Learner',
      email: `bob_${Date.now()}@example.com`,
      passwordHash: await bcrypt.hash('Learner@123', 12),
      role: 'learner',
      isActive: true,
      emailVerified: true,
    });
    otherLearnerToken = signAccessToken(otherLearner);

    // 2. Skill & Challenge
    skill = await Skill.create({
      name: 'Zero-Knowledge Proofs',
      slug: `zk-proofs-${Date.now()}`,
      category: 'Blockchain & Cryptography',
      description: 'Understanding cryptographic proofs and verifiable credentials.',
      status: 'active',
    });

    challenge = await Challenge.create({
      title: 'Implement Ed25519 Verifiable Credential',
      slug: `ed25519-challenge-${Date.now()}`,
      description: 'Design and implement cryptographic verification for credentials.',
      skill: skill._id,
      difficulty: 'advanced',
      passingScore: 75,
      reviewFee: 0,
      status: 'published',
      createdBy: adminUser._id,
      rubric: [
        {
          criterion: 'Cryptographic Correctness',
          description: 'Valid Ed25519 signing and verification',
          weight: 60,
          maxScore: 60,
        },
        {
          criterion: 'Canonicalization & Determinism',
          description: 'RFC 8785 JSON canonicalization',
          weight: 40,
          maxScore: 40,
        },
      ],
    });

    // 3. Submission
    submission = await Submission.create({
      learner: learnerUser._id,
      challenge: challenge._id,
      attempt: 1,
      repoUrl: 'https://github.com/alice/verifiable-creds',
      liveUrl: 'https://alice.demo/creds',
      writeup: 'Implemented Ed25519 digital signature envelope.',
      status: 'under_review',
      assignedVerifier: verifierUser._id,
      files: [
        {
          name: 'signature_spec.pdf',
          url: 'https://cloudinary.com/files/signature_spec.pdf',
          publicId: 'pdf_123',
          size: 1024,
          mimeType: 'application/pdf',
        },
      ],
    });

    // 4. Approved Review
    approvedReview = await Review.create({
      submission: submission._id,
      challenge: challenge._id,
      learner: learnerUser._id,
      verifier: verifierUser._id,
      decision: 'approved',
      score: 95,
      status: 'completed',
      rubricScores: [
        {
          criterion: 'Cryptographic Correctness',
          score: 58,
          maxScore: 60,
          comments: 'Flawless Ed25519 signature implementation.',
        },
        {
          criterion: 'Canonicalization & Determinism',
          score: 37,
          maxScore: 40,
          comments: 'Keys recursively sorted and JSON standardized.',
        },
      ],
      evidence: [
        {
          type: 'file',
          url: 'https://cloudinary.com/files/signature_spec.pdf',
          name: 'signature_spec.pdf',
          notes: 'Architecture deliverable verified',
        },
      ],
      feedback: 'Outstanding mastery of cryptographic verification.',
    });
  });

  describe('Cryptographic Primitives & Canonicalization Units', () => {
    it('canonicalize should produce identical JSON strings regardless of key order', () => {
      const objA = {
        score: 95,
        skill: 'ZK',
        author: {
          name: 'Alice',
          id: 1,
          attributes: { role: 'learner', active: true },
        },
      };

      const objB = {
        author: {
          attributes: { active: true, role: 'learner' },
          id: 1,
          name: 'Alice',
        },
        skill: 'ZK',
        score: 95,
      };

      const canonicalA = canonicalize(objA);
      const canonicalB = canonicalize(objB);

      expect(canonicalA).toBe(canonicalB);
      expect(computeHash(canonicalA)).toBe(computeHash(canonicalB));
    });

    it('signHash and verifySignature should sign and verify with Ed25519 correctly', () => {
      const keyPair = getKeyPair();
      const testHash = computeHash(canonicalize({ test: 'credential payload', timestamp: 123456 }));

      const signature = signHash(testHash, keyPair.privateKeyPem);
      expect(typeof signature).toBe('string');
      expect(signature.length).toBeGreaterThan(20);

      const isValid = verifySignature(testHash, signature, keyPair.publicKeyPem);
      expect(isValid).toBe(true);

      const isInvalid = verifySignature('tampered_hash_value', signature, keyPair.publicKeyPem);
      expect(isInvalid).toBe(false);
    });
  });

  describe('POST /api/v1/credentials/issue', () => {
    it('should reject unauthenticated requests with 401', async () => {
      const res = await request(app)
        .post('/api/v1/credentials/issue')
        .send({ reviewId: approvedReview._id });

      expect(res.status).toBe(401);
    });

    it('should reject learner requests with 403 Forbidden', async () => {
      const res = await request(app)
        .post('/api/v1/credentials/issue')
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({ reviewId: approvedReview._id });

      expect(res.status).toBe(403);
    });

    it('should allow verifier to issue credential and save cryptographic fields', async () => {
      const res = await request(app)
        .post('/api/v1/credentials/issue')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send({ reviewId: approvedReview._id.toString() });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      const cred = res.body.data.credential;
      expect(cred.credentialId).toMatch(/^CRED-[A-Za-z0-9]{12}$/);
      expect(cred.learner.toString()).toBe(learnerUser._id.toString());
      expect(cred.score).toBe(95);
      expect(cred.level).toBe('expert');
      expect(cred.status).toBe('active');
      expect(cred.hash).toBeDefined();
      expect(cred.signature).toBeDefined();
      expect(cred.canonicalPayload).toBeDefined();
      expect(cred.evidence.length).toBeGreaterThanOrEqual(1);

      // Verify in Database
      const dbCred = await Credential.findOne({ credentialId: cred.credentialId });
      expect(dbCred).not.toBeNull();
      expect(dbCred.hash).toBe(cred.hash);
      // Private key must never be stored in database
      expect(dbCred.toObject().privateKey).toBeUndefined();
    });

    it('should be idempotent and return existing credential for repeated issue calls', async () => {
      // First issue
      const res1 = await request(app)
        .post('/api/v1/credentials/issue')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send({ reviewId: approvedReview._id.toString() });

      expect(res1.status).toBe(201);
      const firstId = res1.body.data.credential.credentialId;

      // Duplicate issue
      const res2 = await request(app)
        .post('/api/v1/credentials/issue')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send({ reviewId: approvedReview._id.toString() });

      expect(res2.status).toBe(201);
      expect(res2.body.data.credential.credentialId).toBe(firstId);

      const count = await Credential.countDocuments({ review: approvedReview._id });
      expect(count).toBe(1);
    });

    it('should reject credential issuance for a non-approved review', async () => {
      const rejectedReview = await Review.create({
        submission: submission._id,
        challenge: challenge._id,
        learner: learnerUser._id,
        verifier: verifierUser._id,
        decision: 'rejected',
        score: 40,
        status: 'completed',
        feedback: 'Did not meet passing criteria.',
      });

      const res = await request(app)
        .post('/api/v1/credentials/issue')
        .set('Authorization', `Bearer ${verifierToken}`)
        .send({ reviewId: rejectedReview._id.toString() });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Must be \'approved\'');
    });
  });

  describe('Public Verification Endpoint (GET /verify/:credentialId)', () => {
    let issuedCred;

    beforeEach(async () => {
      issuedCred = await credentialService.issueCredential(approvedReview._id);
    });

    it('should verify a valid credential and return status valid without exposing learner email', async () => {
      const res = await request(app).get(`/verify/${issuedCred.credentialId}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.status).toBe('valid');
      expect(res.body.data.checks.hashMatch).toBe(true);
      expect(res.body.data.checks.signatureValid).toBe(true);
      expect(res.body.data.checks.notRevoked).toBe(true);

      const publicData = res.body.data.safePublicData;
      expect(publicData.credentialId).toBe(issuedCred.credentialId);
      expect(publicData.learnerName).toBe(learnerUser.name);
      expect(publicData.score).toBe(95);
      expect(publicData.level).toBe('expert');
      expect(publicData.skill).toBe(skill.name);

      // Privacy: must not expose learner email or internal password fields
      expect(publicData.learnerEmail).toBeUndefined();
      expect(publicData.email).toBeUndefined();
      expect(JSON.stringify(publicData)).not.toContain(learnerUser.email);
    });

    it('should return not_found for an invalid or non-existent credentialId', async () => {
      const res = await request(app).get('/verify/CRED-NONEXISTENT1');

      expect(res.status).toBe(404);
      expect(res.body.error.status).toBe('not_found');
      expect(res.body.error.checks.hashMatch).toBe(false);
    });

    it('should detect a tampered payload and report status tampered', async () => {
      // Tamper with the score in the stored payload in DB
      await Credential.updateOne(
        { credentialId: issuedCred.credentialId },
        { $set: { 'payload.score': 100 } }
      );

      const res = await request(app).get(`/verify/${issuedCred.credentialId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('tampered');
      expect(res.body.data.checks.hashMatch).toBe(false);
      expect(res.body.data.checks.signatureValid).toBe(false);
    });

    it('should detect a tampered signature and report status tampered', async () => {
      // Tamper with the signature in DB
      await Credential.updateOne(
        { credentialId: issuedCred.credentialId },
        { $set: { signature: 'dGFtcGVyZWRfc2lnbmF0dXJlX2Zha2U=' } }
      );

      const res = await request(app).get(`/verify/${issuedCred.credentialId}`);

      expect(res.status).toBe(200);
      expect(res.body.data.status).toBe('tampered');
      expect(res.body.data.checks.signatureValid).toBe(false);
    });
  });

  describe('Cryptographic Proof Endpoint (GET /api/v1/credentials/:id/proof)', () => {
    let issuedCred;

    beforeEach(async () => {
      issuedCred = await credentialService.issueCredential(approvedReview._id);
    });

    it('should return the cryptographic proof bundle for offline verification', async () => {
      const res = await request(app).get(`/api/v1/credentials/${issuedCred.credentialId}/proof`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);

      const proof = res.body.data.proof;
      expect(proof.algorithm).toBe('Ed25519');
      expect(proof.credentialId).toBe(issuedCred.credentialId);
      expect(proof.hash).toBe(issuedCred.hash);
      expect(proof.canonicalPayload).toBe(issuedCred.canonicalPayload);
      expect(proof.signature).toBe(issuedCred.signature);
      expect(proof.publicKey).toContain('BEGIN PUBLIC KEY');
    });
  });

  describe('Revocation Flow (POST /api/v1/credentials/:id/revoke)', () => {
    let issuedCred;

    beforeEach(async () => {
      issuedCred = await credentialService.issueCredential(approvedReview._id);
    });

    it('should reject revocation requests from non-admin users with 403', async () => {
      const res = await request(app)
        .post(`/api/v1/credentials/${issuedCred.credentialId}/revoke`)
        .set('Authorization', `Bearer ${learnerToken}`)
        .send({ reason: 'Fraudulent work' });

      expect(res.status).toBe(403);
    });

    it('should allow admin to revoke credential with reason, record AuditLog, and update verification status', async () => {
      const reason = 'Plagiarism discovered in submitted code';

      const res = await request(app)
        .post(`/api/v1/credentials/${issuedCred.credentialId}/revoke`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.credential.status).toBe('revoked');
      expect(res.body.data.credential.revokedReason).toBe(reason);

      // Verify AuditLog was recorded
      const auditEntry = await AuditLog.findOne({
        action: 'CREDENTIAL_REVOKED',
        entityId: issuedCred._id,
      });
      expect(auditEntry).not.toBeNull();
      expect(auditEntry.meta.reason).toBe(reason);

      // Verify public verification now reflects revoked status
      const verifyRes = await request(app).get(`/verify/${issuedCred.credentialId}`);
      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.status).toBe('revoked');
      expect(verifyRes.body.data.checks.notRevoked).toBe(false);
      expect(verifyRes.body.data.checks.hashMatch).toBe(true);
      expect(verifyRes.body.data.checks.signatureValid).toBe(true);
    });

    it('should reject revoking an already revoked credential with 400', async () => {
      await credentialService.revokeCredential(
        issuedCred.credentialId,
        adminUser,
        'Initial revocation'
      );

      const res = await request(app)
        .post(`/api/v1/credentials/${issuedCred.credentialId}/revoke`)
        .set('Authorization', `Bearer ${adminToken}`)
        .send({ reason: 'Second revocation' });

      expect(res.status).toBe(400);
      expect(res.body.message).toContain('already revoked');
    });
  });

  describe('GET /api/v1/credentials/:id (Access Control & Ownership)', () => {
    let issuedCred;

    beforeEach(async () => {
      issuedCred = await credentialService.issueCredential(approvedReview._id);
    });

    it('should allow learner owner to read full credential', async () => {
      const res = await request(app)
        .get(`/api/v1/credentials/${issuedCred.credentialId}`)
        .set('Authorization', `Bearer ${learnerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.credential.credentialId).toBe(issuedCred.credentialId);
      expect(res.body.data.credential.learner._id.toString()).toBe(learnerUser._id.toString());
    });

    it('should allow admin to read full credential', async () => {
      const res = await request(app)
        .get(`/api/v1/credentials/${issuedCred.credentialId}`)
        .set('Authorization', `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.credential.credentialId).toBe(issuedCred.credentialId);
    });

    it('should return sanitized safe public data for unauthenticated or unrelated users', async () => {
      const res = await request(app)
        .get(`/api/v1/credentials/${issuedCred.credentialId}`)
        .set('Authorization', `Bearer ${otherLearnerToken}`);

      expect(res.status).toBe(200);
      expect(res.body.data.credential.credentialId).toBe(issuedCred.credentialId);
      // Unrelated user must not receive full private documents or email
      expect(res.body.data.credential.email).toBeUndefined();
    });
  });
});
