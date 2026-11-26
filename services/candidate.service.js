import mongoose from 'mongoose';
import { Portfolio } from '../models/portfolio.model.js';
import { Credential } from '../models/credential.model.js';
import { Skill } from '../models/skill.model.js';
import { AppError } from '../utils/appError.js';

const levelRank = { proficient: 1, advanced: 2, expert: 3 };
export const searchCandidates = async ({ skills = [], level, minScore = 0, location, page = 1, limit = 20 } = {}) => {
  let skillIds = [];
  if (skills.length) {
    const clauses = skills.map((value) => mongoose.Types.ObjectId.isValid(value) ? { _id: value } : { slug: value.toLowerCase() });
    skillIds = (await Skill.find({ $or: clauses }).select('_id')).map((skill) => skill._id);
    if (!skillIds.length) return { candidates: [], total: 0, page, limit };
  }
  const credentialFilter = { status: 'active', score: { $gte: minScore } };
  if (skillIds.length) credentialFilter.skill = { $in: skillIds };
  if (level) credentialFilter.level = { $in: Object.keys(levelRank).filter((candidateLevel) => levelRank[candidateLevel] >= levelRank[level]) };
  const credentials = await Credential.find(credentialFilter).populate('skill', 'name slug').select('learner skill score level issuedAt credentialId');
  const byLearner = new Map();
  for (const credential of credentials) {
    const key = String(credential.learner);
    if (!byLearner.has(key)) byLearner.set(key, []);
    byLearner.get(key).push(credential);
  }
  const learnerIds = [...byLearner.keys()];
  const portfolioFilter = { user: { $in: learnerIds }, $or: [{ openToWork: true }, { 'privacy.isPublic': true }] };
  if (location) portfolioFilter.location = new RegExp(location.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i');
  const portfolios = await Portfolio.find(portfolioFilter).populate('user', 'name avatarUrl').sort({ updatedAt: -1 }).lean();
  const candidates = portfolios.filter((portfolio) => portfolio.user).map((portfolio) => ({
    learner: { id: portfolio.user._id, name: portfolio.user.name, avatarUrl: portfolio.user.avatarUrl },
    portfolio: { username: portfolio.username, headline: portfolio.headline, location: portfolio.location, openToWork: portfolio.openToWork },
    credentials: (byLearner.get(String(portfolio.user._id)) || []).map((credential) => ({ skill: credential.skill, score: credential.score, level: credential.level, issuedAt: credential.issuedAt, credentialId: credential.credentialId })),
  }));
  const total = candidates.length;
  return { candidates: candidates.slice((page - 1) * limit, page * limit), total, page, limit };
};

export const verifyForEmployer = async (credentialId) => {
  const { default: credentialService } = await import('./credential.service.js');
  const verification = await credentialService.verifyCredential(credentialId);
  if (verification.status === 'not_found') throw new AppError('Credential not found.', 404);
  return verification;
};

export default { searchCandidates, verifyForEmployer };
