import endpointManifest from './endpointManifest.js';

const schema = (type, properties = {}, required = []) => ({ type, ...(Object.keys(properties).length ? { properties } : {}), ...(required.length ? { required } : {}) });
const string = (description, example = 'example') => ({ type: 'string', description, example });
const jsonBody = (ref, example) => ({ required: true, content: { 'application/json': { schema: { $ref: `#/components/schemas/${ref}` }, ...(example ? { example } : {}) } } });

const schemas = {
  ApiEnvelope: schema('object', { success: { type: 'boolean', example: true }, message: string('Human-readable result.', 'Success'), data: { type: 'object', additionalProperties: true }, meta: { type: 'object', additionalProperties: true } }, ['success', 'message']),
  ErrorEnvelope: schema('object', { success: { type: 'boolean', example: false }, message: string('Error summary.', 'Validation failed'), error: { oneOf: [{ type: 'array', items: { type: 'object' } }, { type: 'object' }] }, requestId: string('Request correlation identifier.', 'uuid') }, ['success', 'message']),
  RegisterRequest: schema('object', { name: string('Display name.', 'Alex Learner'), email: { type: 'string', format: 'email', example: 'alex@example.com' }, password: { type: 'string', format: 'password', minLength: 8, example: 'ChangeMe123!' }, role: { type: 'string', enum: ['learner', 'employer'], default: 'learner' } }, ['name', 'email', 'password']),
  LoginRequest: schema('object', { email: { type: 'string', format: 'email', example: 'alex@example.com' }, password: { type: 'string', format: 'password', example: 'ChangeMe123!' } }, ['email', 'password']),
  ApiKeyCreateRequest: schema('object', { name: string('A label for this key.', 'Hiring integration'), scopes: { type: 'array', items: { type: 'string', enum: ['search', 'verify'] }, example: ['search', 'verify'] }, rateLimitPerMin: { type: 'integer', minimum: 1, maximum: 600, example: 60 }, expiresAt: { type: 'string', format: 'date-time', nullable: true } }, ['name']),
  JobCreateRequest: schema('object', { title: string('Job title.', 'Backend Engineer'), company: string('Company name.', 'Example Co'), description: string('Role description.', 'Build reliable APIs.'), requiredSkills: { type: 'array', minItems: 1, items: schema('object', { skill: { type: 'string', format: 'objectId' }, minLevel: { type: 'string', enum: ['proficient', 'advanced', 'expert'] }, weight: { type: 'number', minimum: 0, maximum: 100 }, mandatory: { type: 'boolean' } }, ['skill']) }, location: string('Location.', 'Remote'), remote: { type: 'boolean', example: true }, type: { type: 'string', enum: ['full-time', 'part-time', 'contract', 'internship', 'temporary'] }, status: { type: 'string', enum: ['draft', 'open', 'closed'] } }, ['title', 'company', 'description', 'requiredSkills']),
  JobUpdateRequest: schema('object', { title: string('Job title.'), company: string('Company name.'), description: string('Role description.'), requiredSkills: { type: 'array', items: schema('object', { skill: { type: 'string', format: 'objectId' }, minLevel: { type: 'string', enum: ['proficient', 'advanced', 'expert'] }, weight: { type: 'number' }, mandatory: { type: 'boolean' } }) }, location: string('Location.'), remote: { type: 'boolean' }, type: { type: 'string' }, status: { type: 'string', enum: ['draft', 'open', 'closed'] } }),
  ApiKeyAuthInfo: schema('object', { prefix: string('First 8 characters; the full key is only returned at creation.', 'a1b2c3d4'), key: string('Copy once; never stored in plaintext.', 'full-api-key') }),
  GenericRequest: schema('object', {
    name: string('Name or label.'), email: { type: 'string', format: 'email' }, password: { type: 'string', format: 'password' }, token: string('One-time verification or reset token.'),
    reason: string('Reason or explanation.'), note: string('Administrative or timeline note.'), action: string('Action key.'), reviewId: { type: 'string', format: 'objectId' },
    submissionId: { type: 'string', format: 'objectId' }, learnerId: { type: 'string', format: 'objectId' }, matchId: { type: 'string', format: 'objectId' },
    title: string('Title.'), company: string('Company.'), description: string('Description.'), status: string('Status.'), category: string('Category.'),
    repoUrl: { type: 'string', format: 'uri' }, liveUrl: { type: 'string', format: 'uri' }, writeup: string('Text content.'),
    actionType: string('Operation action.'), verifierId: { type: 'string', format: 'objectId' },
    razorpayOrderId: string('Razorpay order identifier.'), razorpayPaymentId: string('Razorpay payment identifier.'), razorpaySignature: string('Razorpay signature.'),
  }, []),
  DisputeCreateRequest: schema('object', { reviewId: { type: 'string', format: 'objectId' }, reason: { type: 'string', minLength: 10, maxLength: 3000 }, category: { type: 'string', enum: ['unfair_rejection', 'verifier_misconduct', 'payment', 'technical', 'other'] }, evidence: { type: 'array', items: schema('object', { url: { type: 'string', format: 'uri' }, name: string('Evidence label.') }, ['url', 'name']) } }, ['reviewId', 'reason', 'category']),
  ResolveDisputeRequest: schema('object', { action: { type: 'string', enum: ['uphold_review', 'reassign_verifier', 'override_approve', 'refund', 'dismiss'] }, note: string('Resolution note.'), verifierId: { type: 'string', format: 'objectId' } }, ['action', 'note']),
  ModerateChallengeRequest: schema('object', { status: { type: 'string', enum: ['draft', 'published', 'archived', 'flagged'] }, note: string('Moderation reason.') }, ['status', 'note']),
  ShortlistRequest: schema('object', { matchId: { type: 'string', format: 'objectId' } }, ['matchId']),
  PortfolioProjectRequest: schema('object', { title: string('Project title.'), description: string('Project summary.'), repoUrl: { type: 'string', format: 'uri' }, liveUrl: { type: 'string', format: 'uri' }, tags: { type: 'array', items: { type: 'string' } } }, ['title']),
  AdminUserUpdateRequest: schema('object', { name: string('Display name.'), isActive: { type: 'boolean' }, emailVerified: { type: 'boolean' }, role: { type: 'string', enum: ['learner', 'verifier', 'employer', 'admin'] } }),
  CompleteReviewRequest: schema('object', { decision: { type: 'string', enum: ['approved', 'rejected', 'revision_requested'] }, score: { type: 'integer', minimum: 0, maximum: 100 }, feedback: { type: 'string', minLength: 1, maxLength: 5000 }, rubricScores: { type: 'array', items: schema('object', { criterion: string('Rubric criterion.'), score: { type: 'number', minimum: 0 }, maxScore: { type: 'number', exclusiveMinimum: 0 }, comments: string('Criterion feedback.') }, ['criterion', 'score', 'maxScore']) } }, ['decision', 'score', 'feedback']),
};

const safeName = (value) => value.replace(/[^a-zA-Z0-9]+/g, ' ').trim();
const pathParameters = (entry) => (entry.params || []).map((name) => ({ name, in: 'path', required: true, schema: { type: 'string' }, example: name.toLowerCase().includes('username') ? 'alex-learner' : '507f1f77bcf86cd799439011' }));
const operationFor = (entry) => {
  const operation = {
    operationId: `${entry.method}_${entry.path.split('/').filter(Boolean).map((part) => part.startsWith('{') ? `by_${part.slice(1, -1)}` : part).join('_')}`,
    tags: [entry.group], summary: `${entry.method.toUpperCase()} ${entry.path}`,
    description: entry.access === 'roles' ? `Requires Bearer JWT with role: ${entry.roles.join(' or ')}.` : entry.access === 'apiKey' ? `Requires x-api-key with the ${entry.scope} scope.` : entry.access === 'jwt' ? 'Requires a valid Bearer JWT.' : entry.access === 'optional' ? 'Public endpoint; an optional Bearer JWT may enable additional visibility.' : 'Public endpoint.',
    parameters: pathParameters(entry),
    responses: {
      '200': { description: 'Request completed.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ApiEnvelope' }, example: { success: true, message: 'Success', data: {} } } } },
      '400': { description: 'Invalid request.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } } },
      '401': { description: 'Authentication is missing or invalid.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } } },
      '403': { description: 'The caller does not have the required role or scope.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } } },
      '404': { description: 'Resource not found.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } } },
      '429': { description: 'Rate limit exceeded.' },
      '500': { description: 'Unexpected server error.', content: { 'application/json': { schema: { $ref: '#/components/schemas/ErrorEnvelope' } } } },
    },
  };
  if (entry.access === 'jwt') operation.security = [{ BearerJWT: [] }];
  else if (entry.access === 'roles') operation.security = [{ BearerJWT: [] }];
  else if (entry.access === 'apiKey') operation.security = [{ EmployerApiKey: [] }];
  else if (entry.access === 'optional') operation.security = [{}, { BearerJWT: [] }];
  if (entry.body) {
    if (entry.body === 'multipart/form-data') {
      operation.requestBody = { required: true, content: { 'multipart/form-data': { schema: schema('object', { files: { type: 'array', items: { type: 'string', format: 'binary' }, maxItems: 5 } }, ['files']) } } };
    } else {
      let ref = entry.body;
      if (entry.method === 'patch' && entry.path === '/api/v1/jobs/{id}') ref = 'JobUpdateRequest';
      if (ref === 'GenericRequest') {
        if (entry.path === '/api/v1/employer/api-keys') ref = 'ApiKeyCreateRequest';
        else if (entry.path === '/api/v1/jobs/{id}/shortlist') ref = 'ShortlistRequest';
        else if (entry.path === '/api/v1/portfolio/projects') ref = 'PortfolioProjectRequest';
        else if (entry.path === '/api/v1/disputes') ref = 'DisputeCreateRequest';
        else if (entry.path === '/api/v1/admin/disputes/{id}/resolve') ref = 'ResolveDisputeRequest';
        else if (entry.path === '/api/v1/admin/challenges/{id}/moderate') ref = 'ModerateChallengeRequest';
        else if (entry.path === '/api/v1/admin/users/{id}') ref = 'AdminUserUpdateRequest';
        else if (entry.path === '/api/v1/reviews/{id}/complete') ref = 'CompleteReviewRequest';
        else ref = 'GenericRequest';
      }
      const examples = ref === 'RegisterRequest' ? { name: 'Alex Learner', email: 'alex@example.com', password: 'ChangeMe123!', role: 'learner' } : ref === 'LoginRequest' ? { email: 'alex@example.com', password: 'ChangeMe123!' } : ref === 'ApiKeyCreateRequest' ? { name: 'Hiring integration', scopes: ['search', 'verify'], rateLimitPerMin: 60 } : ref === 'JobCreateRequest' ? { title: 'Backend Engineer', company: 'Example Co', description: 'Build reliable APIs.', requiredSkills: [{ skill: '507f1f77bcf86cd799439011', minLevel: 'advanced', weight: 1, mandatory: true }], remote: true, status: 'open' } : undefined;
      operation.requestBody = jsonBody(ref, examples);
    }
  }
  if (['get', 'delete'].includes(entry.method)) {
    operation.parameters.push({ name: 'page', in: 'query', schema: { type: 'integer', minimum: 1, default: 1 }, required: false }, { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 100, default: 20 }, required: false });
  }
  if (entry.server) operation.servers = [{ url: entry.server, description: 'Root-level public verification route' }];
  if (entry.method === 'post' && ['/api/v1/auth/register', '/api/v1/challenges/{id}/submissions', '/api/v1/portfolio/projects', '/api/v1/employer/api-keys', '/api/v1/jobs', '/api/v1/disputes'].includes(entry.path)) {
    operation.responses['201'] = operation.responses['200'];
    delete operation.responses['200'];
  }
  return operation;
};

const paths = {};
for (const entry of endpointManifest) {
  const path = entry.server ? entry.path.replace('/api/v1', '') : entry.path.replace('/api/v1', '');
  paths[path] ||= {};
  if (paths[path][entry.method]) {
    const operation = paths[path][entry.method];
    const servers = operation.servers || [{ url: '/api/v1', description: 'Version 1 API' }];
    const newServer = { url: entry.server || '/api/v1', description: entry.server ? 'Root-level public verification route' : 'Version 1 API' };
    if (!servers.some((server) => server.url === newServer.url)) servers.push(newServer);
    operation.servers = servers;
  } else {
    paths[path][entry.method] = operationFor(entry);
  }
}

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Skill Verification API', version: '1.0.0',
    description: `OpenAPI reference for all ${endpointManifest.length} registered business operations.`,
  },
  servers: [{ url: '/api/v1', description: 'Version 1 API' }],
  tags: [...new Set(endpointManifest.map((entry) => entry.group))].map((name) => ({ name, description: `${safeName(name)} operations.` })),
  paths,
  components: {
    securitySchemes: {
      BearerJWT: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT', description: 'Access token returned by /auth/login.' },
      EmployerApiKey: { type: 'apiKey', in: 'header', name: 'x-api-key', description: 'Employer API key. Required scope depends on endpoint.' },
    },
    schemas,
  },
};

export { endpointManifest };
export default openApiSpec;
