import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { User } from '../src/models/User.js';
import { Session } from '../src/models/Session.js';
import { env } from '../src/config/env.js';
import { generateMfaToken } from '../src/utils/mfaUtils.js';

describe('Phase 3: Auth, RBAC, MFA, Sessions API', () => {
  let adminUser;
  let adminToken;

  beforeEach(async () => {
    // Create an initial admin user for staff creation tests
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({
        username: 'superadmin',
        email: 'admin@aarogya.gov.in',
        password: 'Password@123',
        fullName: 'Super Administrator',
      });

    // Manually elevate to admin in DB for test bootstrap
    adminUser = await User.findOneAndUpdate(
      { email: 'admin@aarogya.gov.in' },
      { role: 'admin' },
      { new: true }
    );

    // Re-issue admin token with role: 'admin'
    adminToken = jwt.sign(
      { userId: adminUser._id.toString(), role: 'admin', tokenVersion: 0 },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );
  });

  describe('1. Registration and Privilege Escalation Prevention', () => {
    it('should register a new patient successfully', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'ramu.patient',
          email: 'ramu@village.in',
          password: 'Password@123',
          fullName: 'Ramu K',
          preferredLanguage: 'te',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('patient');
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.headers['set-cookie']).toBeDefined();
    });

    it('should BLOCK self-registration for privileged roles with 403 Forbidden', async () => {
      const privilegedRoles = ['mo', 'specialist', 'district_admin', 'admin', 'vhw', 'diagnostic_staff'];

      for (const targetRole of privilegedRoles) {
        const res = await request(app)
          .post('/api/v1/auth/register')
          .send({
            username: `hacker.${targetRole}`,
            email: `hacker.${targetRole}@malicious.in`,
            password: 'Password@123',
            fullName: 'Malicious Actor',
            role: targetRole,
          });

        expect(res.status).toBe(403);
        expect(res.body.success).toBe(false);
        expect(res.body.error.code).toBe('PRIVILEGE_ESCALATION_BLOCKED');
      }
    });
  });

  describe('2. Admin Staff Creation and RBAC', () => {
    it('should reject non-admin users attempting to create staff', async () => {
      // Register a regular patient
      const patientRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'normalpatient',
          email: 'patient@village.in',
          password: 'Password@123',
          fullName: 'Normal Patient',
        });

      const token = patientRes.body.data.accessToken;

      const res = await request(app)
        .post('/api/v1/auth/admin-create-staff')
        .set('Authorization', `Bearer ${token}`)
        .send({
          username: 'dr.smith',
          email: 'smith@phc.in',
          password: 'Password@123',
          fullName: 'Dr. Smith',
          role: 'mo',
        });

      expect(res.status).toBe(403);
      expect(res.body.error.code).toBe('INSUFFICIENT_PERMISSIONS');
    });

    it('should allow admin to create privileged staff with pending_mfa status', async () => {
      const res = await request(app)
        .post('/api/v1/auth/admin-create-staff')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          username: 'dr.rao.mo',
          email: 'rao@phc-madugula.gov.in',
          password: 'Password@123',
          fullName: 'Dr. K. Rao (MO)',
          role: 'mo',
          phcId: 'PHC-MADUGULA-01',
        });

      expect(res.status).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.role).toBe('mo');
      expect(res.body.data.user.status).toBe('pending_mfa');
      expect(res.body.data.user.phcId).toBe('PHC-MADUGULA-01');
    });
  });

  describe('3. Login, Lockout Protection & Token Verification', () => {
    beforeEach(async () => {
      await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'john.lockout',
          email: 'john@lockout.com',
          password: 'Password@123',
          fullName: 'John Lockout',
        });
    });

    it('should authenticate patient with valid credentials', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: 'john.lockout',
          password: 'Password@123',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.email).toBe('john@lockout.com');
    });

    it('should authenticate when sending email field (Swagger UI compatibility)', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'john@lockout.com',
          password: 'Password@123',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
      expect(res.body.data.user.email).toBe('john@lockout.com');
    });

    it('should authenticate when sending username field', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          username: 'john.lockout',
          password: 'Password@123',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.accessToken).toBeDefined();
    });

    it('should reject with 400 when identifier, email, and username are all missing', async () => {
      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          password: 'Password@123',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

    it('should lock account after 5 consecutive failed login attempts', async () => {
      // 5 consecutive failed attempts
      for (let i = 1; i <= 5; i++) {
        const failRes = await request(app)
          .post('/api/v1/auth/login')
          .send({
            identifier: 'john.lockout',
            password: 'WrongPassword@999',
          });
        expect(failRes.status).toBe(401);
        expect(failRes.body.error.code).toBe('INVALID_CREDENTIALS');
      }

      // 6th attempt must be locked out with 403 ACCOUNT_LOCKED
      const lockedRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: 'john.lockout',
          password: 'Password@123', // even with correct password!
        });

      expect(lockedRes.status).toBe(403);
      expect(lockedRes.body.error.code).toBe('ACCOUNT_LOCKED');
    });

    it('should reject requests with expired tokens', async () => {
      // Sign an expired token
      const expiredToken = jwt.sign(
        { userId: adminUser._id.toString(), role: 'admin' },
        env.JWT_SECRET,
        { expiresIn: '-1s' }
      );

      const res = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${expiredToken}`);

      expect(res.status).toBe(401);
      expect(res.body.error.code).toBe('TOKEN_EXPIRED');
    });
  });

  describe('4. Mandatory MFA Flow for Privileged Roles', () => {
    let moUser;

    beforeEach(async () => {
      const createRes = await request(app)
        .post('/api/v1/auth/admin-create-staff')
        .set('Authorization', `Bearer ${adminToken}`)
        .send({
          username: 'mo.officer',
          email: 'mo.officer@phc.in',
          password: 'Password@123',
          fullName: 'Dr. Officer',
          role: 'mo',
        });
      moUser = createRes.body.data.user;
    });

    it('should require MFA setup when privileged role logs in first time', async () => {
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: 'mo.officer',
          password: 'Password@123',
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.data.requiresMfaSetup).toBe(true);
      expect(loginRes.body.data.tempToken).toBeDefined();

      const tempToken = loginRes.body.data.tempToken;

      // 1. Setup MFA with tempToken
      const setupRes = await request(app)
        .post('/api/v1/auth/mfa/setup')
        .set('Authorization', `Bearer ${tempToken}`);

      expect(setupRes.status).toBe(200);
      expect(setupRes.body.data.secret).toBeDefined();
      expect(setupRes.body.data.qrCodeDataUrl).toBeDefined();

      const secret = setupRes.body.data.secret;

      // 2. Reject invalid MFA code
      const invalidVerifyRes = await request(app)
        .post('/api/v1/auth/mfa/verify')
        .set('Authorization', `Bearer ${tempToken}`)
        .send({ token: '000000' });

      expect(invalidVerifyRes.status).toBe(400);
      expect(invalidVerifyRes.body.error.code).toBe('INVALID_MFA_TOKEN');

      // 3. Verify with real valid TOTP code
      const validCode = generateMfaToken(secret);
      const verifyRes = await request(app)
        .post('/api/v1/auth/mfa/verify')
        .set('Authorization', `Bearer ${tempToken}`)
        .send({ token: validCode });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.data.accessToken).toBeDefined();
      expect(verifyRes.body.data.user.status).toBe('active');

      // 4. Subsequent login requires MFA token
      const nextLoginNoMfa = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: 'mo.officer',
          password: 'Password@123',
        });

      expect(nextLoginNoMfa.status).toBe(200);
      expect(nextLoginNoMfa.body.data.requiresMfa).toBe(true);

      // Login with valid TOTP
      const nextCode = generateMfaToken(secret);
      const nextLoginWithMfa = await request(app)
        .post('/api/v1/auth/login')
        .send({
          identifier: 'mo.officer',
          password: 'Password@123',
          mfaToken: nextCode,
        });

      expect(nextLoginWithMfa.status).toBe(200);
      expect(nextLoginWithMfa.body.data.accessToken).toBeDefined();
    });
  });

  describe('5. Refresh Token Rotation and Revocation', () => {
    it('should rotate refresh token and block replay of old token', async () => {
      // Register user
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'refresh.user',
          email: 'refresh@rotate.in',
          password: 'Password@123',
          fullName: 'Rotate User',
        });

      const cookies = regRes.headers['set-cookie'];
      expect(cookies).toBeDefined();

      // Extract the refresh token cookie
      const refreshCookie = cookies[0];

      // Call refresh endpoint with cookie
      const refreshRes1 = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', [refreshCookie]);

      expect(refreshRes1.status).toBe(200);
      expect(refreshRes1.body.data.accessToken).toBeDefined();
      const newCookies = refreshRes1.headers['set-cookie'];
      expect(newCookies).toBeDefined();

      // Replaying the old refresh token MUST fail with 401
      const replayRes = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', [refreshCookie]);

      expect(replayRes.status).toBe(401);
      expect(replayRes.body.error.code).toBe('SESSION_EXPIRED');
    });

    it('should revoke all active sessions on logout-all', async () => {
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send({
          username: 'logout.user',
          email: 'logout@all.in',
          password: 'Password@123',
          fullName: 'Logout User',
        });

      const token = regRes.body.data.accessToken;

      // Verify token works
      const meResBefore = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meResBefore.status).toBe(200);

      // Perform logout-all
      const logoutAllRes = await request(app)
        .post('/api/v1/auth/logout-all')
        .set('Authorization', `Bearer ${token}`);
      expect(logoutAllRes.status).toBe(200);

      // Subsequent request with old token must be rejected because tokenVersion changed
      const meResAfter = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${token}`);
      expect(meResAfter.status).toBe(401);
      expect(meResAfter.body.error.code).toBe('SESSION_REVOKED');
    });
  });
});
