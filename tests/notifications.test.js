import request from 'supertest';
import jwt from 'jsonwebtoken';
import app from '../app.js';
import { env } from '../src/config/env.js';
import { Notification } from '../src/models/Notification.js';
import { User } from '../src/models/User.js';

describe('Authenticated in-app notifications', () => {
  let user;
  let otherUser;
  let token;

  beforeEach(async () => {
    user = await User.create({
      username: 'notification.user',
      email: 'notification.user@example.test',
      fullName: 'Notification User',
      passwordHash: 'not-used-in-this-test',
      role: 'patient',
    });
    otherUser = await User.create({
      username: 'other.notification.user',
      email: 'other.notification.user@example.test',
      fullName: 'Other User',
      passwordHash: 'not-used-in-this-test',
      role: 'patient',
    });
    token = jwt.sign(
      { userId: user._id.toString(), role: user.role, tokenVersion: user.tokenVersion },
      env.JWT_SECRET,
      { expiresIn: '15m' }
    );
  });

  it('requires authentication and only lists the current user notifications', async () => {
    await Notification.create([
      {
        recipientId: user._id,
        title: 'Your update',
        messageEn: 'An update for you.',
        messageTe: 'మీ కోసం ఒక నవీకరణ.',
      },
      {
        recipientId: otherUser._id,
        title: 'Private update',
        messageEn: 'An update for another user.',
        messageTe: 'మరొక వినియోగదారుకు నవీకరణ.',
      },
    ]);

    const unauthenticated = await request(app).get('/api/v1/notifications');
    expect(unauthenticated.status).toBe(401);

    const response = await request(app)
      .get('/api/v1/notifications')
      .set('Authorization', `Bearer ${token}`);

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].title).toBe('Your update');
  });

  it('marks only notifications belonging to the current user as read', async () => {
    const [ownNotification, otherNotification] = await Notification.create([
      {
        recipientId: user._id,
        title: 'Your update',
        messageEn: 'An update for you.',
        messageTe: 'మీ కోసం ఒక నవీకరణ.',
      },
      {
        recipientId: otherUser._id,
        title: 'Private update',
        messageEn: 'An update for another user.',
        messageTe: 'మరొక వినియోగదారుకు నవీకరణ.',
      },
    ]);

    const ownResponse = await request(app)
      .patch(`/api/v1/notifications/${ownNotification._id}/read`)
      .set('Authorization', `Bearer ${token}`);
    const otherResponse = await request(app)
      .patch(`/api/v1/notifications/${otherNotification._id}/read`)
      .set('Authorization', `Bearer ${token}`);

    expect(ownResponse.status).toBe(200);
    expect(ownResponse.body.data.isRead).toBe(true);
    expect(otherResponse.status).toBe(404);
  });
});