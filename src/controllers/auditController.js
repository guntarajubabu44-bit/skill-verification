import * as auditService from '../services/auditService.js';
import { sendSuccess } from '../utils/apiResponse.js';

export const searchAuditLogsHandler = async (req, res, next) => {
  try {
    const result = await auditService.searchAuditLogs(req.query);
    return sendSuccess(res, result, 200);
  } catch (error) {
    next(error);
  }
};

export const verifyAuditChainHandler = async (_req, res, next) => {
  try {
    const verification = await auditService.verifyAuditChain();
    return sendSuccess(res, verification, 200);
  } catch (error) {
    next(error);
  }
};
