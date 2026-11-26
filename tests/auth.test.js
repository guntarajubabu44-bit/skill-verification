import request from 'supertest';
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
        });

      expect(res.status).toBe(400);
      expect(res.body.success).toBe(false);
    });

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
    });
  });
});
