import slugify from 'slugify';
import mongoose from 'mongoose';
import { Portfolio } from '../models/portfolio.model.js';
import { Credential } from '../models/credential.model.js';
import { AppError } from '../utils/appError.js';
import credentialService from './credential.service.js';

const usernameFor = (user) => slugify(user.name || user.email.split('@')[0], { lower: true, strict: true }).slice(0, 40) || `learner-${String(user._id).slice(-8)}`;
export const getMyPortfolio = async (user) => {
  let portfolio = await Portfolio.findOne({ user: user._id });
  if (!portfolio) {
    const base = usernameFor(user);
    let username = base;
    for (let i = 1; await Portfolio.exists({ username }); i += 1) username = `${base}-${i}`;
    portfolio = await Portfolio.create({ user: user._id, username });
  }
  return portfolio;
};

export const updateMyPortfolio = async (user, changes) => {
  const portfolio = await getMyPortfolio(user);
  const allowed = ['username', 'headline', 'bio', 'location', 'links', 'privacy', 'openToWork', 'featuredCredentials'];
  for (const key of allowed) if (changes[key] !== undefined) portfolio[key] = changes[key];
  if (changes.username !== undefined) portfolio.username = slugify(changes.username, { lower: true, strict: true });
  await portfolio.save();
  return portfolio;
};

export const addProject = async (user, project) => {
  const portfolio = await getMyPortfolio(user);
  if (project.credential && !(await Credential.exists({ _id: project.credential, learner: user._id }))) throw new AppError('Credential must belong to your account.', 400);
  portfolio.projects.push(project);
  await portfolio.save();
  return portfolio.projects.at(-1);
};

export const deleteProject = async (user, projectId) => {
  const portfolio = await getMyPortfolio(user);
  const project = portfolio.projects.id(projectId);
  if (!project) throw new AppError('Project not found.', 404);
  project.deleteOne();
  await portfolio.save();
};

export const getPublicPortfolio = async (username) => {
  const portfolio = await Portfolio.findOne({ username: username.toLowerCase() }).populate('user', 'name email avatarUrl').populate('featuredCredentials');
  if (!portfolio || !portfolio.privacy.isPublic) throw new AppError('Portfolio not found.', 404);
  const hidden = new Set((portfolio.privacy.hiddenCredentialIds || []).map(String));
  const credentials = await Credential.find({ learner: portfolio.user._id, status: 'active', _id: { $nin: [...hidden, ...portfolio.featuredCredentials.filter((c) => c.status !== 'active').map((c) => c._id)] } })
    .populate('skill', 'name').populate('challenge', 'title');
  const verifyUrl = (credential) => `/api/v1/verify/${encodeURIComponent(credential.credentialId)}`;
  const verifiedCredentials = await Promise.all(credentials.map(async (credential) => {
    const verification = await credentialService.verifyCredential(credential.credentialId);
    if (verification.status !== 'valid') return null;
    return {
      credentialId: credential.credentialId, skill: credential.skill?.name || '', challenge: credential.challenge?.title || '',
      issuedAt: credential.issuedAt, status: verification.status, verificationUrl: verifyUrl(credential),
      ...(portfolio.privacy.showScores ? { score: credential.score, level: credential.level } : {}),
      ...(portfolio.privacy.showEvidence ? { evidence: credential.evidence } : {}),
    };
  }));
  const safeCredentials = verifiedCredentials.filter(Boolean);
  return {
    username: portfolio.username, headline: portfolio.headline, bio: portfolio.bio, location: portfolio.location,
    links: portfolio.links, projects: portfolio.projects, openToWork: portfolio.openToWork,
    user: { name: portfolio.user.name, avatarUrl: portfolio.user.avatarUrl, ...(portfolio.privacy.showEmail ? { email: portfolio.user.email } : {}) },
    credentials: safeCredentials, featuredCredentials: safeCredentials.filter((credential) => portfolio.featuredCredentials.some((featured) => featured.credentialId === credential.credentialId)),
    updatedAt: portfolio.updatedAt,
  };
};

export const validateProjectId = (id) => mongoose.Types.ObjectId.isValid(id);
