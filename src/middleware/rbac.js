import { ApiError } from '../utils/apiError.js';

export const requireRole = (...allowedRoles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('AUTH_REQUIRED', 'Authentication required.', 'ధృవీకరణ అవసరం.'));
    }

    const userRole = req.user.role;
    // Role aliasing for seamless 4-tier dashboard authorization
    const effectiveRoles = new Set([userRole]);
    if (userRole === 'doctor') {
      effectiveRoles.add('mo');
      effectiveRoles.add('specialist');
    }
    if (userRole === 'mo' || userRole === 'specialist') {
      effectiveRoles.add('doctor');
    }
    if (userRole === 'staff') {
      effectiveRoles.add('vhw');
      effectiveRoles.add('diagnostic_staff');
      effectiveRoles.add('navigator');
    }
    if (['vhw', 'diagnostic_staff', 'navigator'].includes(userRole)) {
      effectiveRoles.add('staff');
    }
    if (userRole === 'admin' || userRole === 'district_admin') {
      effectiveRoles.add('admin');
      effectiveRoles.add('district_admin');
    }

    const hasPermission = allowedRoles.some((role) => effectiveRoles.has(role));

    if (!hasPermission) {
      return next(
        ApiError.forbidden(
          'INSUFFICIENT_PERMISSIONS',
          `Access denied. Role '${req.user.role}' is not permitted to perform this action.`,
          `యాక్సెస్ నిరాకరించబడింది. '${req.user.role}' పాత్రకు ఈ చర్య చేయడానికి అనుమతి లేదు.`
        )
      );
    }

    next();
  };
};

export const requireSelfOrAdmin = (paramKey = 'id') => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('AUTH_REQUIRED', 'Authentication required.', 'ధృవీకరణ అవసరం.'));
    }

    const targetId = req.params[paramKey];
    if (req.user.role === 'admin' || req.user._id.toString() === targetId) {
      return next();
    }

    return next(
      ApiError.forbidden(
        'FORBIDDEN_RESOURCE',
        'You can only view or modify your own resource.',
        'మీరు మీ స్వంత వనరును మాత్రమే వీక్షించవచ్చు లేదా సవరించవచ్చు.'
      )
    );
  };
};

export const requirePhcScope = (getPhcIdFromRequest = (req) => req.params.phcId || req.body.phcId) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(ApiError.unauthorized('AUTH_REQUIRED', 'Authentication required.', 'ధృవీకరణ అవసరం.'));
    }

    // Admins and District Admins have district-wide visibility
    if (['admin', 'district_admin'].includes(req.user.role)) {
      return next();
    }

    const requestedPhcId = getPhcIdFromRequest(req);
    if (requestedPhcId && req.user.phcId && req.user.phcId !== requestedPhcId) {
      return next(
        ApiError.forbidden(
          'OUT_OF_PHC_SCOPE',
          `Access denied. You can only access records within your assigned PHC (${req.user.phcId}).`,
          `యాక్సెస్ నిరాకరించబడింది. మీరు మీ కేటాయించిన PHC (${req.user.phcId}) రికార్డులను మాత్రమే యాక్సెస్ చేయగలరు.`
        )
      );
    }

    next();
  };
};
