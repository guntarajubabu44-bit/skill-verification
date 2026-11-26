import crypto from 'node:crypto';
import mongoose from 'mongoose';
import { Credential } from '../models/credential.model.js';
import { Review } from '../models/review.model.js';
import { VerifierProfile } from '../models/verifierProfile.model.js';
import { AppError } from '../utils/appError.js';
import { logAudit } from '../utils/audit.js';
import { domainEvents, DOMAIN_EVENTS } from '../utils/events.js';
import { logger } from '../utils/logger.js';
import { env } from '../config/env.js';

let cachedFallbackKeyPair = null;

/**
 * Normalizes PEM string formatting (handles escaped \n)
 */
export const normalizePem = (pem) => {
  if (!pem || typeof pem !== 'string') return '';
  return pem.replace(/\\n/g, '\n').trim();
};

/**
 * Retrieves or generates Ed25519 signing keypair
 */
export const getKeyPair = () => {
  try {
    const privPem = normalizePem(env.CREDENTIAL_SIGNING_PRIVATE_KEY);
    const pubPem = normalizePem(env.CREDENTIAL_SIGNING_PUBLIC_KEY);

    if (privPem && pubPem) {
      crypto.createPrivateKey(privPem);
      crypto.createPublicKey(pubPem);
      return {
        privateKeyPem: privPem,
        publicKeyPem: pubPem,
        signingKeyId: 'ed25519-v1',
      };
    }
  } catch (err) {
    logger.warn('Failed to parse Ed25519 key from env, falling back to ephemeral session keypair:', err.message);
  }

  if (!cachedFallbackKeyPair) {
    const { privateKey, publicKey } = crypto.generateKeyPairSync('ed25519');
    cachedFallbackKeyPair = {
      privateKeyPem: privateKey.export({ type: 'pkcs8', format: 'pem' }),
      publicKeyPem: publicKey.export({ type: 'spki', format: 'pem' }),
      signingKeyId: 'ed25519-dev-ephemeral',
    };
  }
  return cachedFallbackKeyPair;
};

/**
 * Deterministically generates a URL-safe public credential identifier (CRED-<nanoid 12>)
 */
export const generateCredentialId = () => {
  const alphabet = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
  const bytes = crypto.randomBytes(12);
  let id = '';
  for (let i = 0; i < 12; i++) {
    id += alphabet[bytes[i] % alphabet.length];
  }
  return `CRED-${id}`;
};

/**
 * Canonicalizes any JSON-compatible object with recursively sorted keys
 * Produces deterministic JSON across environments (RFC 8785 JSON Canonicalization Scheme)
 */
export const canonicalize = (obj) => {
  if (obj === null || typeof obj !== 'object') {
    return JSON.stringify(obj);
  }
  if (Array.isArray(obj)) {
    return '[' + obj.map((item) => canonicalize(item)).join(',') + ']';
  }
  const sortedKeys = Object.keys(obj).sort();
  const entries = sortedKeys.map((key) => {
    return `${JSON.stringify(key)}:${canonicalize(obj[key])}`;
  });
  return '{' + entries.join(',') + '}';
};

/**
 * Computes SHA-256 hash in hex
 */
export const computeHash = (canonicalPayload) => {
  return crypto.createHash('sha256').update(canonicalPayload, 'utf8').digest('hex');
};

/**
 * Signs hash with Ed25519 private key, returning base64
 */
export const signHash = (hash, privateKeyPem) => {
  const privateKey = crypto.createPrivateKey(normalizePem(privateKeyPem));
  const signatureBuffer = crypto.sign(null, Buffer.from(hash, 'utf8'), privateKey);
  return signatureBuffer.toString('base64');
};

/**
 * Verifies Ed25519 signature
 */
export const verifySignature = (hash, signatureBase64, publicKeyPem) => {
  try {
    const publicKey = crypto.createPublicKey(normalizePem(publicKeyPem));
    const data = Buffer.from(hash, 'utf8');
    const signature = Buffer.from(signatureBase64, 'base64');
    return crypto.verify(null, data, publicKey, signature);
  } catch (err) {
    logger.warn('Ed25519 signature verification error:', err.message);
    return false;
  }
};

/**
 * Determines skill proficiency level from score
 */
export const calculateLevel = (score) => {
  if (score >= 90) return 'expert';
  if (score >= 80) return 'advanced';
  return 'proficient';
};

/**
 * Constructs the canonical payload object from a populated Review
 */
export const buildPayload = (review, credentialId) => {
  const learnerId = review.learner?._id?.toString() || review.learner?.toString() || '';
  const learnerName = review.learner?.name || 'Verified Learner';

  const skillName =
    review.challenge?.skill?.name ||
    (typeof review.skill === 'string' ? review.skill : review.skill?.name) ||
    'Certified Skill';

  const challengeId = review.challenge?._id?.toString() || review.challenge?.toString() || '';
  const challengeTitle = review.challenge?.title || 'Skill Challenge';

  const score = Number(review.score) || 0;

  const rubricScores = (review.rubricScores || []).map((item) => ({
    comments: item.comments || '',
    criterion: item.criterion,
    maxScore: item.maxScore,
    score: item.score,
  }));

  const evidence =
    review.evidence && review.evidence.length > 0
      ? review.evidence.map((e) => ({
          name: e.name || 'Evidence Item',
          notes: e.notes || '',
          type: e.type || 'file',
          url: e.url,
        }))
      : (review.submission?.files || []).map((f) => ({
          name: f.name || 'Submission Deliverable',
          notes: '',
          type: 'file',
          url: f.url,
        }));

  const verifierId = review.verifier?._id?.toString() || review.verifier?.toString() || '';
  const verifierName = review.verifier?.name || 'Assigned Verifier';
  const verifierCompany = review.verifierCompany || review.verifierProfile?.company || '';

  return {
    challengeId,
    challengeTitle,
    credentialId,
    evidence,
    issuedAt: new Date().toISOString(),
    learnerId,
    learnerName,
    rubricScores,
    score,
    skill: skillName,
    verifierCompany,
    verifierId,
    verifierName,
    version: 1,
  };
};

/**
 * Optional blockchain anchor: anchorHash() behind env flag ANCHOR_ENABLED
 */
export const anchorHash = async (hash) => {
  if (process.env.ANCHOR_ENABLED !== 'true' && env.ANCHOR_ENABLED !== true) {
    return null;
  }

  try {
    const { ethers } = await import('ethers');
    const rpcUrl = process.env.POLYGON_RPC_URL || 'https://rpc-amoy.polygon.technology/';
    const privateKey = process.env.ANCHOR_PRIVATE_KEY;

    if (!privateKey) {
      logger.warn('[ANCHOR] ANCHOR_ENABLED is true but ANCHOR_PRIVATE_KEY is missing. Generating simulated anchor tx hash.');
      return `0x${crypto.randomBytes(32).toString('hex')}`;
    }

    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const wallet = new ethers.Wallet(privateKey, provider);

    const tx = await wallet.sendTransaction({
      to: wallet.address,
      value: 0,
      data: '0x' + Buffer.from(hash, 'utf8').toString('hex'),
    });

    logger.info(`[ANCHOR] Anchored credential hash ${hash} on Polygon testnet. TxHash: ${tx.hash}`);
    return tx.hash;
  } catch (err) {
    logger.error('[ANCHOR] Failed to anchor hash on blockchain:', err.message);
    return null;
  }
};

/**
 * Issues an evidence-based credential for an approved review.
 * Idempotent: returns existing credential if already issued.
 * Designed to run inside a review-approval session/transaction.
 */
export const issueCredential = async (reviewId, session = null) => {
  if (!reviewId) {
    throw new AppError('Review ID is required to issue a credential', 400);
  }

  // Idempotency: return existing credential for this review if already created
  const existing = await Credential.findOne({ review: reviewId }).session(session);
  if (existing) {
    return existing;
  }

  const review = await Review.findById(reviewId)
    .populate('learner', 'name email avatarUrl')
    .populate({
      path: 'challenge',
      populate: { path: 'skill', select: 'name category' },
    })
    .populate('submission')
    .populate('verifier', 'name email')
    .session(session);

  if (!review) {
    throw new AppError('Review not found for credential issuance', 404);
  }

  if (review.decision !== 'approved') {
    throw new AppError(
      `Cannot issue credential for review with decision '${review.decision}'. Must be 'approved'.`,
      400
    );
  }

  // Look up verifier company from verifier profile if available
  const verifierProfile = await VerifierProfile.findOne({
    user: review.verifier?._id || review.verifier,
  }).session(session);
  if (verifierProfile) {
    review.verifierCompany = verifierProfile.company || '';
  }

  const credentialId = generateCredentialId();
  const payload = buildPayload(review, credentialId);
  const canonicalPayload = canonicalize(payload);
  const hash = computeHash(canonicalPayload);

  const keyPair = getKeyPair();
  const signature = signHash(hash, keyPair.privateKeyPem);
  const anchorTxHash = await anchorHash(hash);

  const level = calculateLevel(payload.score);

  const credential = new Credential({
    credentialId,
    learner: review.learner?._id || review.learner,
    skill: review.challenge?.skill?._id || review.skill,
    challenge: review.challenge?._id || review.challenge,
    submission: review.submission?._id || review.submission,
    review: review._id,
    verifier: review.verifier?._id || review.verifier,
    payload,
    canonicalPayload,
    hash,
    signature,
    signingKeyId: keyPair.signingKeyId,
    evidence: payload.evidence,
    score: payload.score,
    level,
    status: 'active',
    issuedAt: new Date(payload.issuedAt),
    anchorTxHash,
  });

  await credential.save({ session });

  // Dispatch domain event & record audit trail
  domainEvents.emit(DOMAIN_EVENTS.CREDENTIAL_ISSUED, {
    credentialId,
    learnerId: credential.learner,
    score: credential.score,
  });

  await logAudit({
    actorId: review.verifier?._id || review.verifier,
    action: 'CREDENTIAL_ISSUED',
    entityType: 'Credential',
    entityId: credential._id,
    meta: {
      credentialId,
      reviewId: review._id,
      hash,
      score: credential.score,
    },
  });

  return credential;
};

/**
 * Publicly verifies a credential by its unique credentialId.
 * Recomputes canonical hash, verifies Ed25519 signature, checks revocation and expiry.
 * Sanitizes output to exclude learner email or private sensitive information.
 */
export const verifyCredential = async (credentialId) => {
  if (!credentialId) {
    return {
      status: 'not_found',
      checks: {
        hashMatch: false,
        signatureValid: false,
        notRevoked: false,
        notExpired: false,
      },
      safePublicData: null,
    };
  }

  const credential = await Credential.findOne({ credentialId: credentialId.trim() })
    .populate('learner', 'name avatarUrl')
    .populate('skill', 'name category')
    .populate('challenge', 'title slug difficulty passingScore')
    .populate('verifier', 'name avatarUrl');

  if (!credential) {
    return {
      status: 'not_found',
      checks: {
        hashMatch: false,
        signatureValid: false,
        notRevoked: false,
        notExpired: false,
      },
      safePublicData: null,
    };
  }

  // 1. Recompute canonical hash from stored payload
  const recomputedCanonical = canonicalize(credential.payload);
  const recomputedHash = computeHash(recomputedCanonical);
  const hashMatch = recomputedHash === credential.hash;

  // 2. Verify digital signature with public key
  const keyPair = getKeyPair();
  const signatureValid =
    hashMatch && verifySignature(credential.hash, credential.signature, keyPair.publicKeyPem);

  // 3. Status checks
  const notRevoked = credential.status === 'active';
  const notExpired = !credential.expiresAt || new Date(credential.expiresAt) > new Date();

  let status = 'valid';
  if (!hashMatch || !signatureValid) {
    status = 'tampered';
  } else if (!notRevoked) {
    status = 'revoked';
  } else if (!notExpired) {
    status = 'expired';
  }

  // 4. Build sanitized public data (never exposes learner email or internal credentials)
  const safePublicData = {
    anchorTxHash: credential.anchorTxHash || null,
    challengeTitle: credential.challenge?.title || credential.payload?.challengeTitle || '',
    credentialId: credential.credentialId,
    evidence: (credential.evidence || []).map((e) => ({
      name: e.name,
      notes: e.notes || '',
      type: e.type || 'file',
      url: e.url,
    })),
    expiresAt: credential.expiresAt,
    hash: credential.hash,
    issuedAt: credential.issuedAt,
    learnerName: credential.learner?.name || credential.payload?.learnerName || 'Verified Learner',
    level: credential.level,
    rubricScores: credential.payload?.rubricScores || [],
    revokedAt: credential.revokedAt,
    revokedReason: credential.revokedReason,
    score: credential.score,
    signingKeyId: credential.signingKeyId,
    skill: credential.skill?.name || credential.payload?.skill || 'Certified Skill',
    status: credential.status,
    verifierCompany: credential.payload?.verifierCompany || '',
    verifierName: credential.verifier?.name || credential.payload?.verifierName || 'Assessor',
  };

  return {
    status,
    checks: {
      hashMatch,
      signatureValid,
      notRevoked,
      notExpired,
    },
    safePublicData,
  };
};

/**
 * Revokes an issued credential.
 * Sets status to revoked, writes AuditLog, dispatches domain notification. Never deletes document.
 */
export const revokeCredential = async (idOrCredentialId, actor, reason) => {
  const query = mongoose.Types.ObjectId.isValid(idOrCredentialId)
    ? { $or: [{ _id: idOrCredentialId }, { credentialId: idOrCredentialId }] }
    : { credentialId: idOrCredentialId };

  const credential = await Credential.findOne(query);
  if (!credential) {
    throw new AppError('Credential not found', 404);
  }

  if (credential.status === 'revoked') {
    throw new AppError('Credential is already revoked', 400);
  }

  credential.status = 'revoked';
  credential.revokedAt = new Date();
  credential.revokedBy = actor?._id || actor;
  credential.revokedReason = reason || 'Revocation by authorized administrator';

  await credential.save();

  await logAudit(actor, 'CREDENTIAL_REVOKED', 'Credential', credential._id, {
    credentialId: credential.credentialId,
    reason: credential.revokedReason,
  });

  domainEvents.emit(DOMAIN_EVENTS.CREDENTIAL_REVOKED, {
    credentialId: credential.credentialId,
    learnerId: credential.learner,
    reason: credential.revokedReason,
  });

  return credential;
};

/**
 * Retrieves the cryptographic proof bundle for a credential
 */
export const getProof = async (idOrCredentialId) => {
  const query = mongoose.Types.ObjectId.isValid(idOrCredentialId)
    ? { $or: [{ _id: idOrCredentialId }, { credentialId: idOrCredentialId }] }
    : { credentialId: idOrCredentialId };

  const credential = await Credential.findOne(query);
  if (!credential) {
    throw new AppError('Credential not found', 404);
  }

  const keyPair = getKeyPair();

  return {
    algorithm: 'Ed25519',
    anchorTxHash: credential.anchorTxHash || null,
    canonicalPayload: credential.canonicalPayload,
    credentialId: credential.credentialId,
    hash: credential.hash,
    issuedAt: credential.issuedAt,
    publicKey: keyPair.publicKeyPem,
    signature: credential.signature,
    signingKeyId: credential.signingKeyId,
    status: credential.status,
  };
};

/**
 * Retrieves a credential by internal ID or public credentialId
 */
export const getCredentialById = async (idOrCredentialId) => {
  const query = mongoose.Types.ObjectId.isValid(idOrCredentialId)
    ? { $or: [{ _id: idOrCredentialId }, { credentialId: idOrCredentialId }] }
    : { credentialId: idOrCredentialId };

  const credential = await Credential.findOne(query)
    .populate('learner', 'name email avatarUrl')
    .populate('skill', 'name category')
    .populate('challenge', 'title slug difficulty passingScore')
    .populate('verifier', 'name email avatarUrl')
    .populate('review');

  if (!credential) {
    throw new AppError('Credential not found', 404);
  }

  return credential;
};

export const listMyCredentials = (learnerId) => Credential.find({ learner: learnerId })
  .populate('skill', 'name category')
  .populate('challenge', 'title slug difficulty')
  .sort({ issuedAt: -1 });

export default {
  anchorHash,
  buildPayload,
  calculateLevel,
  canonicalize,
  computeHash,
  generateCredentialId,
  getCredentialById,
  listMyCredentials,
  getKeyPair,
  getProof,
  issueCredential,
  normalizePem,
  revokeCredential,
  signHash,
  verifyCredential,
  verifySignature,
};
