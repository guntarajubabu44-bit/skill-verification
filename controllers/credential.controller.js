import credentialService from '../services/credential.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';
import { logAudit } from '../utils/audit.js';

/**
 * Issue a new evidence-based credential for an approved review
 * POST /api/v1/credentials/issue
 */
export const issue = catchAsync(async (req, res) => {
  const { reviewId } = req.body;
  const credential = await credentialService.issueCredential(reviewId);

  await logAudit(req, 'CREDENTIAL_ISSUE_REQUEST', 'Credential', credential._id, {
    credentialId: credential.credentialId,
    reviewId,
  });

  return apiResponse.success(res, {
    statusCode: 201,
    message: 'Credential issued successfully',
    data: { credential },
  });
});

/**
 * Retrieve a credential by ID or public credentialId
 * GET /api/v1/credentials/:id
 */
export const getById = catchAsync(async (req, res) => {
  const credential = await credentialService.getCredentialById(req.params.id);

  // If unauthenticated or third-party without ownership, sanitize output
  const isOwner = req.user && credential.learner?._id?.toString() === req.user._id?.toString();
  const isAdmin = req.user?.role === 'admin';
  const isIssuer = req.user && credential.verifier?._id?.toString() === req.user._id?.toString();

  if (!req.user || (!isOwner && !isAdmin && !isIssuer)) {
    const verified = await credentialService.verifyCredential(credential.credentialId);
    return apiResponse.success(res, {
      statusCode: 200,
      message: 'Public credential details retrieved',
      data: {
        credential: verified.safePublicData,
        status: verified.status,
      },
    });
  }

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Credential retrieved successfully',
    data: { credential },
  });
});

export const listMine = catchAsync(async (req, res) => apiResponse.success(res, {
  message: 'Learner credentials retrieved successfully',
  data: { credentials: await credentialService.listMyCredentials(req.user._id) },
}));

/**
 * Publicly verify a credential by its unique credential ID
 * GET /verify/:credentialId or GET /api/v1/verify/:credentialId
 */
export const verify = catchAsync(async (req, res) => {
  const result = await credentialService.verifyCredential(req.params.credentialId);

  if (result.status === 'not_found') {
    return apiResponse.error(res, {
      statusCode: 404,
      message: 'Credential not found or invalid identifier',
      error: result,
    });
  }

  return apiResponse.success(res, {
    statusCode: 200,
    message: `Credential status evaluated as ${result.status}`,
    data: result,
  });
});

/**
 * Revoke an existing credential (Admin only)
 * POST /api/v1/credentials/:id/revoke
 */
export const revoke = catchAsync(async (req, res) => {
  const { reason } = req.body;
  const credential = await credentialService.revokeCredential(
    req.params.id,
    req.user,
    reason
  );

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Credential revoked successfully',
    data: { credential },
  });
});

/**
 * Retrieve cryptographic proof bundle for external offline/on-chain verification
 * GET /api/v1/credentials/:id/proof
 */
export const getProof = catchAsync(async (req, res) => {
  const proof = await credentialService.getProof(req.params.id);

  return apiResponse.success(res, {
    statusCode: 200,
    message: 'Cryptographic proof packet retrieved',
    data: { proof },
  });
});

export default {
  getById,
  listMine,
  getProof,
  issue,
  revoke,
  verify,
};
