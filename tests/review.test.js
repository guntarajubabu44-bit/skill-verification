import request from 'supertest';
import app from '../app.js';
import { User } from '../models/user.model.js';
import { Skill } from '../models/skill.model.js';
import { Challenge } from '../models/challenge.model.js';
import { Submission } from '../models/submission.model.js';
import { Review } from '../models/review.model.js';
import { signAccessToken } from '../services/token.service.js';

describe('verifier review lifecycle', () => {
  it('requires acceptance, then completes a rejected review and updates its submission', async () => {
    const verifier = await User.create({ name: 'Review Verifier', email: 'review-verifier@example.test', passwordHash: 'test', role: 'verifier', isActive: true });
    const learner = await User.create({ name: 'Review Learner', email: 'review-learner@example.test', passwordHash: 'test', role: 'learner', isActive: true });
    const skill = await Skill.create({ name: 'Review Skill', slug: 'review-skill', category: 'Engineering', isActive: true });
    const challenge = await Challenge.create({ title: 'Review Challenge', slug: 'review-challenge', description: 'A challenge to exercise review workflow.', skill: skill._id, difficulty: 'beginner', estimatedHours: 1, requirements: ['Submit work'], rubric: [{ criterion: 'Quality', description: 'Quality', weight: 100, maxScore: 100 }], status: 'published', createdBy: verifier._id });
    const submission = await Submission.create({ learner: learner._id, challenge: challenge._id, status: 'under_review', assignedVerifier: verifier._id, submittedAt: new Date() });
    const review = await Review.create({ submission: submission._id, challenge: challenge._id, learner: learner._id, verifier: verifier._id, decision: 'pending', score: 0, status: 'assigned' });
    const token = signAccessToken(verifier);

    const premature = await request(app).patch(`/api/v1/reviews/${review._id}/complete`).set('Authorization', `Bearer ${token}`).send({ decision: 'rejected', score: 40, feedback: 'Needs more evidence.' });
    expect(premature.status).toBe(409);
    const accepted = await request(app).post(`/api/v1/reviews/${review._id}/accept`).set('Authorization', `Bearer ${token}`);
    expect(accepted.status).toBe(200);
    const completed = await request(app).patch(`/api/v1/reviews/${review._id}/complete`).set('Authorization', `Bearer ${token}`).send({ decision: 'rejected', score: 40, feedback: 'Needs more evidence.' });
    expect(completed.status).toBe(200);
    expect(completed.body.data.review.status).toBe('completed');
    expect((await Submission.findById(submission._id)).status).toBe('rejected');
  });
});
