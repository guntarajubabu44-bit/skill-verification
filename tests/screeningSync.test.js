import request from 'supertest';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Patient } from '../src/models/Patient.js';
import { Consent } from '../src/models/Consent.js';
import { Screening } from '../src/models/Screening.js';
import { env } from '../src/config/env.js';

describe('Phase 5: VHW Screening, Sharp Image Quality & Offline Batch Sync API', () => {
  let vhwUser;
  let vhwToken;
  let patient;

  // Dynamic Fixture Image Generators
  const generateBlurryImage = async () => {
    // Uniform image has 0 Laplacian variance (completely blurry)
    return sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 120, g: 120, b: 120 } },
    })
      .jpeg()
      .toBuffer();
  };

  const generateDarkImage = async () => {
    // Near-black image has mean luminance ~ 10 (well below 45 threshold)
    return sharp({
      create: { width: 100, height: 100, channels: 3, background: { r: 10, g: 10, b: 10 } },
    })
      .jpeg()
      .toBuffer();
  };

  const generateGlareImage = async () => {
    // Sharp image with high-contrast detail but a significant saturated flash glare hotspot (> 12% pixels >= 250)
    const size = 100;
    const buf = Buffer.alloc(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        // Top-left quadrant has saturated glare hotspot (255)
        if (x < 45 && y < 45) {
          buf[y * size + x] = 255;
        } else {
          // Remainder has sharp high-contrast texture to pass blur check
          buf[y * size + x] = ((x ^ y) & 8) ? 210 : 60;
        }
      }
    }
    // 45*45 = 2025 pixels / 10000 = 20.25% glare ratio (> 0.12)
    return sharp(buf, { raw: { width: size, height: size, channels: 1 } })
      .jpeg()
      .toBuffer();
  };

  const generateSharpGoodImage = async () => {
    // High-contrast alternating pattern with good lighting and high edge variance
    const size = 100;
    const buf = Buffer.alloc(size * size);
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        buf[y * size + x] = ((x ^ y) & 8) ? 200 : 70;
      }
    }
    return sharp(buf, { raw: { width: size, height: size, channels: 1 } })
      .jpeg()
      .toBuffer();
  };

  beforeEach(async () => {
    // 1. Create VHW user
    vhwUser = await User.create({
      username: 'vhw.screen',
      email: 'screen@vhw.in',
      fullName: 'VHW Lakshmi',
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

    // 2. Create Patient
    patient = await Patient.create({
      patientCode: 'AD-GMD-000101',
      name: 'Chitti Babu',
      nameNormalized: 'chitti babu',
      approxAgeYears: 48,
      sex: 'male',
      address: { village: 'G. Madugula', mandal: 'G. Madugula', phc: 'PHC-MADUGULA' },
      registeredBy: vhwUser._id,
      isSynthetic: true,
    });

    // 3. Grant active examination and imaging consent
    await Consent.create([
      {
        patientId: patient._id,
        purpose: 'examination',
        status: 'granted',
        capturedBy: vhwUser._id,
      },
      {
        patientId: patient._id,
        purpose: 'imaging',
        status: 'granted',
        capturedBy: vhwUser._id,
      },
    ]);
  });

  describe('1. Server-Side Image Quality Gating via Sharp', () => {
    let screeningId;

    beforeEach(async () => {
      const screenRes = await request(app)
        .post('/api/v1/screenings')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({
          patientId: patient._id.toString(),
          priorityHint: 'urgent',
          notes: 'Suspected mucosal ulceration',
        });
      screeningId = screenRes.body.data.screening._id;
    });

    it('should detect BLUR and flag with verdict fail', async () => {
      const blurryBuffer = await generateBlurryImage();

      const res = await request(app)
        .post(`/api/v1/screenings/${screeningId}/images`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .field('siteTag', 'cheek')
        .attach('image', blurryBuffer, 'blurry.jpg');

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);

      const assessment = res.body.data.qualityAssessment;
      expect(assessment.isBlurry).toBe(true);
      expect(assessment.verdict).toBe('fail');
      expect(assessment.warnings.some((w) => w.toLowerCase().includes('blurry'))).toBe(true);
    });

    it('should detect DARKNESS and flag with verdict fail', async () => {
      const darkBuffer = await generateDarkImage();

      const res = await request(app)
        .post(`/api/v1/screenings/${screeningId}/images`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .field('siteTag', 'tongue')
        .attach('image', darkBuffer, 'dark.jpg');

      expect(res.status).toBe(201);
      const assessment = res.body.data.qualityAssessment;
      expect(assessment.isDark).toBe(true);
      expect(assessment.verdict).toBe('fail');
      expect(assessment.warnings.some((w) => w.toLowerCase().includes('dark'))).toBe(true);
    });

    it('should detect GLARE and flag with warning', async () => {
      const glareBuffer = await generateGlareImage();

      const res = await request(app)
        .post(`/api/v1/screenings/${screeningId}/images`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .field('siteTag', 'palate')
        .attach('image', glareBuffer, 'glare.jpg');

      expect(res.status).toBe(201);
      const assessment = res.body.data.qualityAssessment;
      expect(assessment.hasGlare).toBe(true);
      expect(assessment.verdict).toBe('warn');
      expect(assessment.warnings.some((w) => w.toLowerCase().includes('glare'))).toBe(true);
    });

    it('should PASS high-quality well-lit sharp oral images', async () => {
      const sharpBuffer = await generateSharpGoodImage();

      const res = await request(app)
        .post(`/api/v1/screenings/${screeningId}/images`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .field('siteTag', 'floor_of_mouth')
        .attach('image', sharpBuffer, 'sharp.jpg');

      expect(res.status).toBe(201);
      const assessment = res.body.data.qualityAssessment;
      expect(assessment.isBlurry).toBe(false);
      expect(assessment.isDark).toBe(false);
      expect(assessment.verdict).toBe('pass');
      expect(res.body.data.signedUrl).toBeDefined();
    });
  });

  describe('2. Private Encrypted Storage & Signed URL Streaming', () => {
    it('should protect clinical media and stream raw decrypted bytes via signed URL', async () => {
      const screenRes = await request(app)
        .post('/api/v1/screenings')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({ patientId: patient._id.toString() });

      const screeningId = screenRes.body.data.screening._id;
      const goodBuffer = await generateSharpGoodImage();

      const uploadRes = await request(app)
        .post(`/api/v1/screenings/${screeningId}/images`)
        .set('Authorization', `Bearer ${vhwToken}`)
        .field('siteTag', 'cheek')
        .attach('image', goodBuffer, 'sample.jpg');

      const imageId = uploadRes.body.data.imageMeta._id;
      const signedUrl = uploadRes.body.data.signedUrl;
      expect(signedUrl).toMatch(/^\/api\/v1\/images\/stream\?token=/);

      // Access image via signed URL stream
      const streamRes = await request(app).get(signedUrl);

      expect(streamRes.status).toBe(200);
      expect(streamRes.headers['content-type']).toContain('image/jpeg');
      expect(streamRes.body).toBeInstanceOf(Buffer);
      expect(streamRes.body.length).toBe(goodBuffer.length);

      // Access without token or with invalid token must be rejected
      const invalidStreamRes = await request(app).get('/api/v1/images/stream?token=invalid.token.here');
      expect(invalidStreamRes.status).toBe(401);
    });
  });

  describe('3. Offline Sync API (Batch Processing, Idempotency & Conflict Handling)', () => {
    it('should apply valid offline records and return per-item status', async () => {
      const batchPayload = {
        items: [
          {
            idempotencyKey: 'offline-uuid-001',
            clientId: 'client-screening-1',
            action: 'create_screening',
            clientVersion: 1,
            payload: {
              patientId: patient._id.toString(),
              priorityHint: 'urgent',
              notes: 'Screened offline at remote hamlet',
            },
          },
        ],
      };

      const res = await request(app)
        .post('/api/v1/sync/batch')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send(batchPayload);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalItems).toBe(1);
      expect(res.body.data.applied).toBe(1);
      expect(res.body.data.results[0].status).toBe('applied');
      expect(res.body.data.results[0].recordId).toBeDefined();

      const count = await Screening.countDocuments({ clientRef: 'offline-uuid-001' });
      expect(count).toBe(1);
    });

    it('should safely REPLAY duplicate sync requests without creating duplicate records', async () => {
      const syncItem = {
        idempotencyKey: 'offline-replay-uuid-999',
        clientId: 'client-replay-1',
        action: 'create_screening',
        clientVersion: 1,
        payload: {
          patientId: patient._id.toString(),
          notes: 'Replayed offline item',
        },
      };

      // 1. Initial Sync
      const firstRes = await request(app)
        .post('/api/v1/sync/batch')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({ items: [syncItem] });

      expect(firstRes.status).toBe(200);
      expect(firstRes.body.data.applied).toBe(1);

      // 2. Exact Replay of the batch
      const replayRes = await request(app)
        .post('/api/v1/sync/batch')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send({ items: [syncItem] });

      expect(replayRes.status).toBe(200);
      expect(replayRes.body.data.applied).toBe(1);
      expect(replayRes.body.data.results[0].isReplay).toBe(true);

      // 3. Guarantee MongoDB has exactly ONE record (NO duplicates)
      const count = await Screening.countDocuments({ clientRef: 'offline-replay-uuid-999' });
      expect(count).toBe(1);
    });

    it('should report partial batch failures honestly without aborting the entire batch', async () => {
      const mixedBatch = {
        items: [
          // Valid item 1
          {
            idempotencyKey: 'partial-valid-001',
            clientId: 'client-item-good',
            action: 'create_screening',
            clientVersion: 1,
            payload: {
              patientId: patient._id.toString(),
              notes: 'Valid item',
            },
          },
          // Invalid item 2 (non-existent patient ID)
          {
            idempotencyKey: 'partial-invalid-002',
            clientId: 'client-item-bad',
            action: 'create_screening',
            clientVersion: 1,
            payload: {
              patientId: '600000000000000000000099', // dummy non-existent ID
              notes: 'Invalid patient item',
            },
          },
        ],
      };

      const res = await request(app)
        .post('/api/v1/sync/batch')
        .set('Authorization', `Bearer ${vhwToken}`)
        .send(mixedBatch);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.totalItems).toBe(2);
      expect(res.body.data.applied).toBe(1);
      expect(res.body.data.rejected).toBe(1);

      const results = res.body.data.results;
      expect(results[0].status).toBe('applied');
      expect(results[1].status).toBe('rejected');
      expect(results[1].error.code).toBe('PATIENT_NOT_FOUND');
    });
  });

  describe('4. VHW Task List Endpoint', () => {
    it('should return pending recaptures and drafts for assigned VHW', async () => {
      // 1. Create a recapture requested screening
      await Screening.create({
        patientId: patient._id,
        vhwId: vhwUser._id,
        phcId: 'PHC-MADUGULA',
        status: 'recapture_requested',
        notes: 'Please retake floor of mouth photo',
      });

      // 2. Create a draft screening
      await Screening.create({
        patientId: patient._id,
        vhwId: vhwUser._id,
        phcId: 'PHC-MADUGULA',
        status: 'draft',
        notes: 'Incomplete field draft',
      });

      const res = await request(app)
        .get('/api/v1/vhw/tasks')
        .set('Authorization', `Bearer ${vhwToken}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.pendingRecaptures.length).toBe(1);
      expect(res.body.data.pendingDrafts.length).toBe(1);
      expect(res.body.data.totalPendingTasks).toBe(2);
    });
  });
});
