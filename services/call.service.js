import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Call } from '../models/call.model.js';
import { Submission } from '../models/submission.model.js';
import { Review } from '../models/review.model.js';
import { Notification } from '../models/notification.model.js';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';
import { domainEvents } from '../utils/events.js';
import { hashToken } from './token.service.js';

const idOf = (value) => value?._id?.toString() || value?.toString();
const JOIN_EARLY_MS = 10 * 60 * 1000;
const JOIN_LATE_MS = 10 * 60 * 1000;

function publicCall(call) {
  const value = call.toObject ? call.toObject() : call;
  return {
    ...value,
    participants: value.participants.map((participant) => {
      const safe = { ...participant };
      delete safe.joinTokenHash;
      delete safe.tokenExpiresAt;
      return safe;
    }),
  };
}

function participantFor(call, userId) {
  return call.participants.find((participant) => idOf(participant.user) === idOf(userId));
}

async function authorizedCall(callId, userId) {
  if (!mongoose.isValidObjectId(callId)) throw new AppError('Call not found.', 404);
  const call = await Call.findById(callId)
    .populate({
      path: 'submission',
      select: 'attempt challenge learner',
      populate: { path: 'challenge', select: 'title' },
    })
    .populate('review', 'status')
    .populate('host', 'name avatarUrl')
    .populate('participants.user', 'name avatarUrl');
  if (!call) throw new AppError('Call not found.', 404);
  if (!participantFor(call, userId))
    throw new AppError('You are not a participant in this call.', 403);
  return call;
}

export const scheduleCall = async ({
  user,
  submissionId,
  reviewId,
  scheduledAt,
  durationMinutes = 60,
}) => {
  let linkedReviewId = reviewId;
  let submission;
  let learnerId;
  let verifierId;
  if (reviewId) {
    const review = await Review.findById(reviewId).populate('submission');
    if (!review) throw new AppError('Review not found.', 404);
    submission = review.submission;
    learnerId = idOf(review.learner);
    verifierId = idOf(review.verifier);
    if (idOf(user._id) !== idOf(review.learner) && idOf(user._id) !== idOf(review.verifier)) {
      throw new AppError('You are not a participant in this review.', 403);
    }
  } else {
    if (!mongoose.isValidObjectId(submissionId))
      throw new AppError('A valid submissionId or reviewId is required.', 400);
    submission = await Submission.findById(submissionId);
    if (!submission) throw new AppError('Submission not found.', 404);
    if (
      idOf(user._id) !== idOf(submission.learner) &&
      idOf(user._id) !== idOf(submission.assignedVerifier)
    ) {
      throw new AppError('You are not a participant in this submission.', 403);
    }
    const latestReview = await Review.findOne({ submission: submission._id }).sort({
      createdAt: -1,
    });
    linkedReviewId = latestReview?._id;
    learnerId = idOf(submission.learner);
    verifierId = idOf(submission.assignedVerifier);
  }
  if (!verifierId)
    throw new AppError('A call can be scheduled after a verifier has been assigned.', 409);
  if (![learnerId, verifierId].includes(idOf(user._id)))
    throw new AppError('You are not a participant in this review.', 403);
  const start = new Date(scheduledAt);
  if (Number.isNaN(start.getTime()) || start.getTime() < Date.now() + 60_000) {
    throw new AppError('Choose a call time at least one minute in the future.', 400);
  }
  const call = await Call.create({
    submission: submission._id,
    review: linkedReviewId || null,
    host: user._id,
    participants: [{ user: learnerId }, { user: verifierId }],
    roomId: crypto.randomUUID(),
    scheduledAt: start,
    durationMinutes,
  });
  const recipientId = idOf(user._id) === learnerId ? verifierId : learnerId;
  await Notification.create({
    user: recipientId,
    type: 'call_scheduled',
    title: 'Review call scheduled',
    message: `A review call was scheduled for ${start.toLocaleString()}.`,
    link: `/calls/${call._id}/lobby`,
    meta: { callId: idOf(call._id), submissionId: idOf(submission._id) },
  });
  return getCall(call._id, user._id);
};

export const listCalls = async (userId) => {
  const calls = await Call.find({ 'participants.user': userId })
    .populate({
      path: 'submission',
      select: 'attempt challenge',
      populate: { path: 'challenge', select: 'title' },
    })
    .populate('participants.user', 'name avatarUrl')
    .sort({ scheduledAt: -1 });
  return calls.map(publicCall);
};

export const getCall = async (callId, userId) => publicCall(await authorizedCall(callId, userId));

export const getIceServers = () => ({
  iceServers: [
    { urls: ['stun:stun.l.google.com:19302', 'stun:stun1.l.google.com:19302'] },
    {
      urls: env.TURN_URL.split(',')
        .map((url) => url.trim())
        .filter(Boolean),
      username: env.TURN_USERNAME,
      credential: env.TURN_CREDENTIAL,
    },
  ],
});

export const joinCall = async (callId, userId) => {
  const call = await authorizedCall(callId, userId);
  if (['completed', 'cancelled'].includes(call.status))
    throw new AppError('This call has ended.', 409);
  const now = Date.now();
  const start = new Date(call.scheduledAt).getTime();
  const allowedUntil = start + call.durationMinutes * 60_000 + JOIN_LATE_MS;
  if (now < start - JOIN_EARLY_MS || now > allowedUntil) {
    throw new AppError(
      'Joining is available from ten minutes before the scheduled time until ten minutes after its duration.',
      400
    );
  }
  const participant = participantFor(call, userId);
  const token = crypto.randomBytes(32).toString('base64url');
  const tokenExpiresAt = new Date(Math.max(allowedUntil, now + 60_000));
  participant.joinTokenHash = hashToken(token);
  participant.tokenExpiresAt = tokenExpiresAt;
  participant.joinedAt = participant.joinedAt || new Date();
  participant.leftAt = null;
  call.status = 'live';
  call.startedAt = call.startedAt || new Date();
  await call.save();
  const remote = call.participants.find((item) => idOf(item.user) !== idOf(userId));
  return {
    token,
    tokenExpiresAt,
    room: call.roomId,
    remoteParticipantId: idOf(remote.user),
    call: publicCall(call),
  };
};

export const authorizeSocketJoin = async ({ callId, userId, token }) => {
  const call = await Call.findById(callId);
  if (!call || call.status !== 'live') throw new AppError('Call is not active.', 404);
  const participant = participantFor(call, userId);
  if (
    !participant ||
    !participant.joinTokenHash ||
    !participant.tokenExpiresAt ||
    participant.tokenExpiresAt < new Date()
  ) {
    throw new AppError('Call token expired or invalid.', 401);
  }
  const supplied = Buffer.from(hashToken(token || ''));
  const expected = Buffer.from(participant.joinTokenHash);
  if (supplied.length !== expected.length || !crypto.timingSafeEqual(supplied, expected)) {
    throw new AppError('Call token expired or invalid.', 401);
  }
  return {
    room: call.roomId,
    participants: call.participants
      .filter((item) => idOf(item.user) !== idOf(userId) && item.joinedAt && !item.leftAt)
      .map((item) => ({
        userId: idOf(item.user),
        micEnabled: item.micEnabled,
        cameraEnabled: item.cameraEnabled,
      })),
  };
};

export const updateMediaState = async ({ callId, userId, media }) => {
  const call = await Call.findById(callId);
  if (!call || call.status !== 'live') throw new AppError('Call is not active.', 404);
  const participant = participantFor(call, userId);
  if (!participant) throw new AppError('You are not a participant in this call.', 403);
  for (const key of ['micEnabled', 'cameraEnabled', 'screenSharing']) {
    if (typeof media[key] === 'boolean') participant[key] = media[key];
  }
  await call.save();
  return {
    userId: idOf(userId),
    micEnabled: participant.micEnabled,
    cameraEnabled: participant.cameraEnabled,
    screenSharing: participant.screenSharing,
  };
};

export const leaveCall = async (callId, userId) => {
  const call = await authorizedCall(callId, userId);
  const participant = participantFor(call, userId);
  participant.leftAt = new Date();
  participant.joinTokenHash = '';
  participant.tokenExpiresAt = null;
  if (call.participants.every((item) => item.leftAt)) {
    call.status = 'completed';
    call.endedAt = call.endedAt || new Date();
  }
  await call.save();
  const result = { callId: idOf(call._id), room: call.roomId, userId: idOf(userId) };
  domainEvents.emit('call:participant-left', result);
  return result;
};

export const endCall = async (callId, userId, hostNotes = '') => {
  const call = await authorizedCall(callId, userId);
  if (idOf(call.host) !== idOf(userId))
    throw new AppError('Only the call host can end this call.', 403);
  if (call.status !== 'completed') {
    call.status = 'completed';
    call.endedAt = call.endedAt || new Date();
    call.hostNotes = hostNotes;
    await call.save();
  }
  const result = { callId: idOf(call._id), room: call.roomId };
  domainEvents.emit('call:ended', result);
  return getCall(callId, userId);
};

export default {
  scheduleCall,
  listCalls,
  getCall,
  getIceServers,
  joinCall,
  authorizeSocketJoin,
  updateMediaState,
  leaveCall,
  endCall,
};
