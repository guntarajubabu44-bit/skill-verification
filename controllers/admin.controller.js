import adminService from '../services/admin.service.js';
import disputeService from '../services/dispute.service.js';
import { apiResponse } from '../utils/apiResponse.js';
import { catchAsync } from '../utils/catchAsync.js';

const paged = (fn, filter = (query) => query) => catchAsync(async (req, res) => apiResponse.success(res, { data: await fn(filter(req.query)) }));
export const users = paged(adminService.listUsers);
export const payments = paged(adminService.listPayments);
export const credentials = paged(adminService.listCredentials);
export const auditLogs = paged(adminService.listAuditLogs);
export const disputes = paged(adminService.listDisputes);
export const updateUser = catchAsync(async (req, res) => apiResponse.success(res, { message: 'User updated.', data: await adminService.updateUser(req, req.params.id, req.body) }));
export const approveVerifier = catchAsync(async (req, res) => apiResponse.success(res, { message: 'Verifier approved.', data: await adminService.approveVerifier(req, req.params.id) }));
export const moderateChallenge = catchAsync(async (req, res) => apiResponse.success(res, { message: 'Challenge moderated.', data: await adminService.moderateChallenge(req, req.params.id, req.body) }));
export const analytics = catchAsync(async (req, res) => apiResponse.success(res, { data: await adminService.getAnalytics({ forceRefresh: req.query.refresh === 'true' }) }));
export const resolveDispute = catchAsync(async (req, res) => {
  const dispute = await adminService.resolveDisputeWithAudit(req, req.params.id, req.body, () => disputeService.resolveDispute({ disputeId: req.params.id, admin: req.user, ...req.body }));
  return apiResponse.success(res, { message: 'Dispute resolved.', data: dispute });
});
export default { analytics, approveVerifier, auditLogs, credentials, disputes, moderateChallenge, payments, resolveDispute, updateUser, users };
