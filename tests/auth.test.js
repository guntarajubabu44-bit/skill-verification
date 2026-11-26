import request from 'supertest';
<<<<<<< HEAD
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
=======
import bcrypt from 'bcrypt';
import app from '../app.js';
import { User } from '../models/user.model.js';
import { AuditLog } from '../models/auditLog.model.js';

describe('Authentication & Authorization Module', () => {
  const learnerData = {
    name: 'Alice Learner',
    email: 'alice@example.com',
    password: 'Password@123',
    role: 'learner',
  };

  describe('Full Authentication Lifecycle Flow', () => {
    it('should successfully execute the complete register -> verify -> login -> refresh -> logout flow with rotation & reuse detection', async () => {
      // 1. REGISTER
      const regRes = await request(app)
        .post('/api/v1/auth/register')
        .send(learnerData);

      expect(regRes.status).toBe(201);
      expect(regRes.body.success).toBe(true);
      expect(regRes.body.data.user).toHaveProperty('email', learnerData.email);
      expect(regRes.body.data.user.role).toBe('learner');
      expect(regRes.body.data.user.emailVerified).toBe(false);
      expect(regRes.body.data).toHaveProperty('verificationToken');

      const verificationToken = regRes.body.data.verificationToken;

      // Verify AuditLog entry was recorded
      const regAudit = await AuditLog.findOne({ action: 'AUTH_REGISTER' });
      expect(regAudit).not.toBeNull();
      expect(regAudit.meta.email).toBe(learnerData.email);

      // Verify duplicate registration rejection
      const dupRes = await request(app)
        .post('/api/v1/auth/register')
        .send(learnerData);
      expect(dupRes.status).toBe(409);
      expect(dupRes.body.success).toBe(false);

      // 2. VERIFY EMAIL
      const verifyRes = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({ token: verificationToken });

      expect(verifyRes.status).toBe(200);
      expect(verifyRes.body.success).toBe(true);

      const verifiedUser = await User.findOne({ email: learnerData.email });
      expect(verifiedUser.emailVerified).toBe(true);

      // 3. LOGIN
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: learnerData.email,
          password: learnerData.password,
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
      expect(loginRes.body.data).toHaveProperty('accessToken');
      expect(loginRes.body.data.user.email).toBe(learnerData.email);

      const accessToken = loginRes.body.data.accessToken;

      // Check httpOnly refresh token cookie
      const cookies = loginRes.headers['set-cookie'];
      expect(cookies).toBeDefined();
      const refCookie = cookies.find((c) => c.startsWith('refreshToken='));
      expect(refCookie).toBeDefined();
      expect(refCookie).toContain('HttpOnly');

      const initialRefreshCookie = refCookie.split(';')[0];

      // 4. ACCESS PROTECTED ROUTE (/users/me)
      const meRes = await request(app)
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${accessToken}`);

      expect(meRes.status).toBe(200);
      expect(meRes.body.success).toBe(true);
      expect(meRes.body.data.user.email).toBe(learnerData.email);

      // 5. REFRESH TOKEN (ROTATION)
      const refreshRes = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', [initialRefreshCookie]);

      expect(refreshRes.status).toBe(200);
      expect(refreshRes.body.success).toBe(true);
      expect(refreshRes.body.data).toHaveProperty('accessToken');
      expect(refreshRes.body.data.accessToken).not.toBe(accessToken);

      const newCookies = refreshRes.headers['set-cookie'];
      expect(newCookies).toBeDefined();
      const newRefCookie = newCookies.find((c) => c.startsWith('refreshToken='));
      expect(newRefCookie).toBeDefined();

      // 6. TOKEN REUSE DETECTION
      // Re-using the consumed initialRefreshCookie must trigger reuse detection and revoke ALL sessions!
      const reuseRes = await request(app)
        .post('/api/v1/auth/refresh')
        .set('Cookie', [initialRefreshCookie]);

      expect(reuseRes.status).toBe(403);
      expect(reuseRes.body.success).toBe(false);
      expect(reuseRes.body.message).toContain('Refresh token reuse detected');

      // Verify all refresh tokens for this user have been cleared in database
      const userAfterReuse = await User.findOne({ email: learnerData.email }).select('+refreshTokens');
      expect(userAfterReuse.refreshTokens.length).toBe(0);

      // 7. LOGOUT
      // Login again to get a fresh session
      const freshLogin = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: learnerData.email,
          password: learnerData.password,
        });

      const sessionCookie = freshLogin.headers['set-cookie'].find((c) =>
        c.startsWith('refreshToken=')
      );

      const logoutRes = await request(app)
        .post('/api/v1/auth/logout')
        .set('Cookie', [sessionCookie.split(';')[0]]);

      expect(logoutRes.status).toBe(200);
      expect(logoutRes.body.success).toBe(true);

      // Verify cookie is cleared
      const logoutCookies = logoutRes.headers['set-cookie'];
      expect(logoutCookies).toBeDefined();
    });

    it('should reject registration when requesting admin role', async () => {
      const res = await request(app)
        .post('/api/v1/auth/register')
        .send({
          name: 'Hacker',
          email: 'hacker@example.com',
          password: 'Password@123',
          role: 'admin',
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

<<<<<<< HEAD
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
=======
    it('should reject verification with an invalid token', async () => {
      const res = await request(app)
        .post('/api/v1/auth/verify-email')
        .send({ token: 'invalid-token-value-123' });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('invalid or has expired');
    });

    it('should reject login with wrong password', async () => {
      await User.create({
        name: 'Login Tester',
        email: 'logintester@example.com',
        passwordHash: await bcrypt.hash('CorrectPass@123', 12),
        role: 'learner',
        isActive: true,
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'logintester@example.com',
          password: 'WrongPassword@999',
        });

      expect(res.status).toBe(401);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Invalid email or password.');
    });

    it('should reject login for deactivated user', async () => {
      await User.create({
        name: 'Inactive User',
        email: 'inactive@example.com',
        passwordHash: await bcrypt.hash('CorrectPass@123', 12),
        role: 'learner',
        isActive: false,
      });

      const res = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email: 'inactive@example.com',
          password: 'CorrectPass@123',
        });

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('deactivated');
    });
  });

  describe('User Profile & Password Management', () => {
    let token;
    let userId;

    beforeEach(async () => {
      const email = `profile_${Date.now()}@example.com`;
      const user = await User.create({
        name: 'Profile User',
        email,
        passwordHash: await bcrypt.hash('Secret@123', 12),
        role: 'learner',
        isActive: true,
      });
      userId = user._id;

      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({ email, password: 'Secret@123' });

      token = loginRes.body.data.accessToken;
    });

    it('PATCH /api/v1/users/me should update profile name and avatarUrl', async () => {
      const res = await request(app)
        .patch('/api/v1/users/me')
        .set('Authorization', `Bearer ${token}`)
        .send({
          name: 'Updated Name',
          avatarUrl: 'https://example.com/avatar.png',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data.user.name).toBe('Updated Name');
      expect(res.body.data.user.avatarUrl).toBe('https://example.com/avatar.png');

      const audit = await AuditLog.findOne({ action: 'USER_PROFILE_UPDATE', actor: userId });
      expect(audit).not.toBeNull();
    });

    it('PATCH /api/v1/users/me/password should change password when current password is valid', async () => {
      const res = await request(app)
        .patch('/api/v1/users/me/password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: 'Secret@123',
          newPassword: 'BrandNewPassword@456',
        });

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toContain('Password changed successfully');
    });

    it('PATCH /api/v1/users/me/password should reject when current password is wrong', async () => {
      const res = await request(app)
        .patch('/api/v1/users/me/password')
        .set('Authorization', `Bearer ${token}`)
        .send({
          currentPassword: 'IncorrectOldPassword',
          newPassword: 'BrandNewPassword@456',
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Incorrect current password');
    });
  });

  describe('Forgot and Reset Password Flow', () => {
    it('should complete forgot password and reset password flow', async () => {
      const email = 'forgot_flow@example.com';
      await User.create({
        name: 'Forgot User',
        email,
        passwordHash: await bcrypt.hash('OldPassword@123', 12),
        role: 'learner',
        isActive: true,
      });

      // 1. Request forgot password
      const forgotRes = await request(app)
        .post('/api/v1/auth/forgot-password')
        .send({ email });

      expect(forgotRes.status).toBe(200);
      expect(forgotRes.body.success).toBe(true);
      expect(forgotRes.body.data).toHaveProperty('resetToken');

      const resetToken = forgotRes.body.data.resetToken;

      // 2. Reset password
      const resetRes = await request(app)
        .post('/api/v1/auth/reset-password')
        .send({
          token: resetToken,
          password: 'CompletelyNewPassword@789',
        });

      expect(resetRes.status).toBe(200);
      expect(resetRes.body.success).toBe(true);

      // 3. Login with new password
      const loginRes = await request(app)
        .post('/api/v1/auth/login')
        .send({
          email,
          password: 'CompletelyNewPassword@789',
        });

      expect(loginRes.status).toBe(200);
      expect(loginRes.body.success).toBe(true);
    });
  });

  describe('Role-based Authorization Middleware', () => {
    it('should reject learner from accessing admin-only endpoint', async () => {
      const express = (await import('express')).default;
      const { authorize } = await import('../middleware/role.middleware.js');
      const { protect } = await import('../middleware/auth.middleware.js');
      const { errorHandler } = await import('../middleware/error.middleware.js');

      const testApp = express();
      testApp.use(express.json());
      testApp.get('/admin-only', protect, authorize('admin'), (req, res) => {
        res.json({ success: true });
      });
      testApp.use(errorHandler);

      const learner = await User.create({
        name: 'Ordinary Learner',
        email: 'ordinary@example.com',
        passwordHash: 'dummy',
        role: 'learner',
        isActive: true,
      });

      const { signAccessToken } = await import('../services/token.service.js');
      const token = signAccessToken(learner);

      const res = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(403);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toContain('Access denied');
    });

    it('should allow admin to access admin-only endpoint', async () => {
      const express = (await import('express')).default;
      const { authorize } = await import('../middleware/role.middleware.js');
      const { protect } = await import('../middleware/auth.middleware.js');
      const { errorHandler } = await import('../middleware/error.middleware.js');

      const testApp = express();
      testApp.use(express.json());
      testApp.get('/admin-only', protect, authorize('admin'), (req, res) => {
        res.json({ success: true });
      });
      testApp.use(errorHandler);

      const admin = await User.create({
        name: 'Admin User',
        email: 'superadmin@example.com',
        passwordHash: 'dummy',
        role: 'admin',
        isActive: true,
      });

      const { signAccessToken } = await import('../services/token.service.js');
      const token = signAccessToken(admin);

      const res = await request(testApp)
        .get('/admin-only')
        .set('Authorization', `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.success).toBe(true);
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
    });
  });
});
