import { Job } from '../models/job.model.js';
import { JobMatch } from '../models/jobMatch.model.js';
import { Credential } from '../models/credential.model.js';
import { Portfolio } from '../models/portfolio.model.js';
import { Notification } from '../models/notification.model.js';

const levelRank = { proficient: 1, advanced: 2, expert: 3 };
const levelFactor = { proficient: 0.7, advanced: 0.85, expert: 1 };

export const scoreLearner = async (job, learnerId) => {
  const credentials = await Credential.find({ learner: learnerId, status: 'active' }).select('skill score level issuedAt');
  const bySkill = new Map();
  for (const credential of credentials) {
    const key = String(credential.skill);
    const previous = bySkill.get(key);
    if (!previous || credential.issuedAt > previous.issuedAt || (credential.issuedAt.getTime() === previous.issuedAt.getTime() && credential.score > previous.score)) bySkill.set(key, credential);
  }
  let possible = 0;
  let earned = 0;
  let missingMandatory = false;
  const breakdown = [];
  for (const required of job.requiredSkills) {
    const weight = Number(required.weight) || 1;
    possible += weight;
    const credential = bySkill.get(String(required.skill));
    const matched = Boolean(credential && levelRank[credential.level] >= levelRank[required.minLevel]);
    if (required.mandatory && !matched) missingMandatory = true;
    const contribution = matched ? weight * (credential.score / 100) * levelFactor[credential.level] : 0;
    earned += contribution;
    breakdown.push({ skill: required.skill, matched, level: matched ? credential.level : null, contribution: Math.round(contribution * 100) / 100 });
  }
  if (missingMandatory) return null;
  const score = possible ? Math.min(100, Math.round((earned / possible) * 100)) : 0;
  return { score, breakdown, mostRecentCredentialAt: credentials.reduce((latest, item) => !latest || item.issuedAt > latest ? item.issuedAt : latest, null) };
};

export const matchLearnerToJob = async (job, learnerId) => {
  const result = await scoreLearner(job, learnerId);
  if (!result || result.score <= 0) {
    await JobMatch.deleteOne({ job: job._id, learner: learnerId, status: 'suggested' });
    return null;
  }
  const profile = await Portfolio.findOne({ user: learnerId }).select('openToWork');
  const previous = await JobMatch.findOneAndUpdate(
    { job: job._id, learner: learnerId },
    { $set: { score: result.score, breakdown: result.breakdown, updatedAt: new Date() }, $setOnInsert: { status: 'suggested', learnerOptIn: false } },
    { upsert: true, new: false }
  );
  if (profile?.openToWork && result.score >= 70 && (!previous || previous.score < 70)) {
    await Notification.create({ user: learnerId, type: 'job_match', title: 'A job matches your skills', message: `You may be a strong match for ${job.title} at ${job.company}.`, link: `/jobs/${job._id}`, meta: { jobId: job._id, score: result.score } });
  }
  return result;
};

export const matchJob = async (jobId) => {
  const job = await Job.findById(jobId);
  if (!job) return 0;
  const learners = await Credential.distinct('learner', { status: 'active' });
  let count = 0;
  for (const learnerId of learners) if (await matchLearnerToJob(job, learnerId)) count += 1;
  return count;
};

export const updateLearnerMatches = async (learnerId) => {
  const jobs = await Job.find({ status: 'open' });
  for (const job of jobs) await matchLearnerToJob(job, learnerId);
};

export const listJobMatches = async (jobId) => {
  const matches = await JobMatch.find({ job: jobId, score: { $gt: 0 }, status: { $in: ['suggested', 'shortlisted', 'applied', 'hired'] } })
    .sort({ score: -1, updatedAt: -1 }).populate('breakdown.skill', 'name slug').populate('learner', 'name avatarUrl');
  return matches.map((match) => ({
    id: match._id, score: match.score, breakdown: match.breakdown, status: match.status, learnerOptIn: match.learnerOptIn,
    candidate: match.learnerOptIn || match.status === 'applied' || match.status === 'hired'
      ? { id: match.learner._id, name: match.learner.name, avatarUrl: match.learner.avatarUrl }
      : null,
    updatedAt: match.updatedAt,
  }));
};

export const setMatchStatus = async (jobId, learnerId, status, learnerOptIn) => JobMatch.findOneAndUpdate({ job: jobId, learner: learnerId }, { status, ...(learnerOptIn !== undefined ? { learnerOptIn } : {}), updatedAt: new Date() }, { new: true });
export const listMyMatches = async (learnerId) => JobMatch.find({ learner: learnerId, score: { $gt: 0 }, status: { $in: ['suggested', 'shortlisted', 'applied'] } }).sort({ score: -1, updatedAt: -1 }).populate({ path: 'job', select: 'title company location remote type status', match: { status: 'open' } }).then((matches) => matches.filter((match) => match.job));

export default { listJobMatches, listMyMatches, matchJob, matchLearnerToJob, scoreLearner, setMatchStatus, updateLearnerMatches };
