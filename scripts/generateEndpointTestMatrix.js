import { writeFile } from 'node:fs/promises';
import endpointManifest from '../docs/endpointManifest.js';

const groupTests = {
  Health: 'tests/health.test.js', Documentation: 'tests/openapi.test.js', Auth: 'tests/auth.test.js',
  Users: 'tests/auth.test.js', Skills: 'tests/validate.test.js', Challenges: 'tests/challenge_submission.test.js',
  Submissions: 'tests/challenge_submission.test.js', Reviews: 'tests/review.test.js',
  Credentials: 'tests/credential.test.js', Payments: 'tests/payment.test.js', Portfolio: 'tests/rbac.matrix.test.js',
  Leaderboard: 'tests/rbac.matrix.test.js', Badges: 'tests/rbac.matrix.test.js',
  Employer: 'tests/rbac.matrix.test.js', Integrations: 'tests/rbac.matrix.test.js',
  Jobs: 'tests/rbac.matrix.test.js', Disputes: 'tests/rbac.matrix.test.js',
  Admin: 'tests/rbac.matrix.test.js', Verification: 'tests/credential.test.js',
};
const lines = [
  '# Endpoint to test matrix', '',
  `Generated from \`docs/endpointManifest.js\` (${endpointManifest.length} registered operations).`, '',
  'Every protected operation has unauthenticated and wrong-role cases in `tests/rbac.matrix.test.js`; API-key operations have missing-key cases there. Endpoint paths and auth schemes are checked by `tests/openapi.test.js`. Group tests cover behavior where present.', '',
  '| Method | Endpoint | Access | Test |', '|---|---|---|---|',
  ...endpointManifest.map((entry) => {
    const access = entry.access === 'roles' ? `JWT: ${entry.roles.join(', ')}` : entry.access === 'apiKey' ? `API key: ${entry.scope}` : entry.access;
    let test = groupTests[entry.group] || 'tests/openapi.test.js';
    if (!test.includes('tests/openapi.test.js')) test += '; tests/openapi.test.js';
    if (entry.access === 'jwt' || entry.access === 'roles') test = 'tests/rbac.matrix.test.js; ' + test;
    if (entry.access === 'apiKey') test = 'tests/rbac.matrix.test.js; tests/openapi.test.js';
    return `| ${entry.method.toUpperCase()} | \`${entry.path}\` | ${access} | ${test} |`;
  }),
  '', '## Test coverage summary', '',
  '- OpenAPI path and security-scheme contract: `tests/openapi.test.js`.',
  '- Authentication and role rejection for every protected manifest operation: `tests/rbac.matrix.test.js`.',
  '- HTTP security headers, request ID propagation, and text input sanitation: `tests/security.middleware.test.js`.',
  '- Liveness/readiness behavior: `tests/health.test.js`.',
  '- `tests/payment.test.js` covers payment verification → assignment → verifier accept/review → credential issuance → public and employer verification. Registration and challenge/submission creation are seeded in that test rather than exercised end-to-end; employer candidate search still lacks workflow coverage.',
  '',
];
await writeFile(new URL('../docs/ENDPOINT_TEST_MATRIX.md', import.meta.url), lines.join('\n'));
