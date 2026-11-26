import { Job } from '../models/job.model.js';
import { JobMatch } from '../models/jobMatch.model.js';
import { Skill } from '../models/skill.model.js';
import { AppError } from '../utils/appError.js';
import { enqueueJobMatch } from './matchQueue.service.js';
import { listJobMatches } from './match.service.js';

const validateSkills = async (requiredSkills = []) => {
  if (!requiredSkills.length) throw new AppError('At least one required skill is needed.', 400);
  const ids = requiredSkills.map((item) => item.skill);
  if (new Set(ids.map(String)).size !== ids.length) throw new AppError('Required skills must be unique.', 400);
  if ((await Skill.countDocuments({ _id: { $in: ids } })) !== ids.length) throw new AppError('One or more required skills do not exist.', 400);
};

export const createJob = async (employerId, data) => {
  await validateSkills(data.requiredSkills);
  const job = await Job.create({ ...data, employer: employerId });
  if (job.status === 'open') await enqueueJobMatch(job._id);
  return job;
};

export const updateJob = async (employerId, id, changes) => {
  const job = await Job.findOne({ _id: id, employer: employerId });
  if (!job) throw new AppError('Job not found.', 404);
  if (changes.requiredSkills) await validateSkills(changes.requiredSkills);
  const wasOpen = job.status === 'open';
  for (const [key, value] of Object.entries(changes)) job[key] = value;
  await job.save();
  if (job.status === 'open' && (!wasOpen || Object.keys(changes).length)) await enqueueJobMatch(job._id);
  return job;
};

export const getOwnedJob = async (employerId, jobId) => {
  const job = await Job.findOne({ _id: jobId, employer: employerId });
  if (!job) throw new AppError('Job not found.', 404);
  return job;
};

export const getJobMatches = async (employerId, jobId) => {
  const job = await getOwnedJob(employerId, jobId);
  return listJobMatches(job._id);
};

export const shortlist = async (employerId, jobId, matchId) => {
  const job = await getOwnedJob(employerId, jobId);
  const match = await JobMatch.findOneAndUpdate({ _id: matchId, job: job._id, status: { $in: ['suggested', 'shortlisted'] } }, { status: 'shortlisted', updatedAt: new Date() }, { new: true }).select('score status learnerOptIn updatedAt');
  if (!match) throw new AppError('Eligible job match not found.', 404);
  return match;
};

export const applyToJob = async (learnerId, jobId) => {
  const job = await Job.findOne({ _id: jobId, status: 'open' });
  if (!job) throw new AppError('Open job not found.', 404);
  let match = await JobMatch.findOne({ job: job._id, learner: learnerId, status: { $in: ['suggested', 'shortlisted', 'applied'] } });
  if (!match) {
    const { matchLearnerToJob } = await import('./match.service.js');
    if (!(await matchLearnerToJob(job, learnerId))) throw new AppError('Your credentials do not meet this job’s requirements.', 403);
  }
  match = await JobMatch.findOneAndUpdate({ job: job._id, learner: learnerId, status: { $in: ['suggested', 'shortlisted', 'applied'] } }, { status: 'applied', learnerOptIn: true, updatedAt: new Date() }, { new: true });
  if (!match) throw new AppError('You are not currently matched to this job.', 404);
  return match;
};

export default { applyToJob, createJob, getJobMatches, getOwnedJob, shortlist, updateJob };
