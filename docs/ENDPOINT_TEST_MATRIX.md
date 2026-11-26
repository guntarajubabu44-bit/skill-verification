# Endpoint to test matrix

Generated from `docs/endpointManifest.js` (75 registered operations).

Every protected operation has unauthenticated and wrong-role cases in `tests/rbac.matrix.test.js`; API-key operations have missing-key cases there. Endpoint paths and auth schemes are checked by `tests/openapi.test.js`. Group tests cover behavior where present.

| Method | Endpoint | Access | Test |
|---|---|---|---|
| GET | `/api/v1/health` | public | tests/health.test.js; tests/openapi.test.js |
| GET | `/health` | public | tests/health.test.js; tests/openapi.test.js |
| GET | `/ready` | public | tests/health.test.js; tests/openapi.test.js |
| GET | `/api/docs` | public | tests/openapi.test.js |
| GET | `/api/openapi.json` | public | tests/openapi.test.js |
| POST | `/api/v1/auth/register` | public | tests/auth.test.js; tests/openapi.test.js |
| POST | `/api/v1/auth/login` | public | tests/auth.test.js; tests/openapi.test.js |
| POST | `/api/v1/auth/refresh` | public | tests/auth.test.js; tests/openapi.test.js |
| POST | `/api/v1/auth/logout` | optional | tests/auth.test.js; tests/openapi.test.js |
| POST | `/api/v1/auth/forgot-password` | public | tests/auth.test.js; tests/openapi.test.js |
| POST | `/api/v1/auth/reset-password` | public | tests/auth.test.js; tests/openapi.test.js |
| POST | `/api/v1/auth/verify-email` | public | tests/auth.test.js; tests/openapi.test.js |
| GET | `/api/v1/users/me` | jwt | tests/rbac.matrix.test.js; tests/auth.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/users/me` | jwt | tests/rbac.matrix.test.js; tests/auth.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/users/me/password` | jwt | tests/rbac.matrix.test.js; tests/auth.test.js; tests/openapi.test.js |
| GET | `/api/v1/skills` | public | tests/validate.test.js; tests/openapi.test.js |
| POST | `/api/v1/skills` | JWT: admin, verifier | tests/rbac.matrix.test.js; tests/validate.test.js; tests/openapi.test.js |
| GET | `/api/v1/challenges` | optional | tests/challenge_submission.test.js; tests/openapi.test.js |
| GET | `/api/v1/challenges/{id}` | optional | tests/challenge_submission.test.js; tests/openapi.test.js |
| POST | `/api/v1/challenges` | JWT: admin, verifier | tests/rbac.matrix.test.js; tests/challenge_submission.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/challenges/{id}` | JWT: admin, verifier | tests/rbac.matrix.test.js; tests/challenge_submission.test.js; tests/openapi.test.js |
| POST | `/api/v1/challenges/{id}/submissions` | JWT: learner, admin | tests/rbac.matrix.test.js; tests/challenge_submission.test.js; tests/openapi.test.js |
| GET | `/api/v1/submissions` | JWT: learner, verifier, admin | tests/rbac.matrix.test.js; tests/challenge_submission.test.js; tests/openapi.test.js |
| GET | `/api/v1/reviews/assigned` | JWT: verifier | tests/rbac.matrix.test.js; tests/review.test.js; tests/openapi.test.js |
| POST | `/api/v1/reviews/{id}/accept` | JWT: verifier | tests/rbac.matrix.test.js; tests/review.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/reviews/{id}/complete` | JWT: verifier | tests/rbac.matrix.test.js; tests/review.test.js; tests/openapi.test.js |
| GET | `/api/v1/submissions/{id}` | JWT: learner, verifier, admin | tests/rbac.matrix.test.js; tests/challenge_submission.test.js; tests/openapi.test.js |
| POST | `/api/v1/submissions/{id}/files` | JWT: learner | tests/rbac.matrix.test.js; tests/challenge_submission.test.js; tests/openapi.test.js |
| PUT | `/api/v1/submissions/{id}` | JWT: learner | tests/rbac.matrix.test.js; tests/challenge_submission.test.js; tests/openapi.test.js |
| POST | `/api/v1/credentials/issue` | JWT: verifier, admin | tests/rbac.matrix.test.js; tests/credential.test.js; tests/openapi.test.js |
| GET | `/api/v1/credentials/{id}/proof` | public | tests/credential.test.js; tests/openapi.test.js |
| POST | `/api/v1/credentials/{id}/revoke` | JWT: admin | tests/rbac.matrix.test.js; tests/credential.test.js; tests/openapi.test.js |
| GET | `/api/v1/credentials/{id}` | optional | tests/credential.test.js; tests/openapi.test.js |
| POST | `/api/v1/payments/orders` | JWT: learner, admin | tests/rbac.matrix.test.js; tests/payment.test.js; tests/openapi.test.js |
| POST | `/api/v1/payments/verify` | JWT: learner, admin | tests/rbac.matrix.test.js; tests/payment.test.js; tests/openapi.test.js |
| POST | `/api/v1/payments/webhook` | public | tests/payment.test.js; tests/openapi.test.js |
| POST | `/api/v1/payments/payouts/release` | JWT: admin, verifier | tests/rbac.matrix.test.js; tests/payment.test.js; tests/openapi.test.js |
| POST | `/api/v1/payments/{id}/refund` | JWT: learner, admin | tests/rbac.matrix.test.js; tests/payment.test.js; tests/openapi.test.js |
| GET | `/api/v1/payments/history` | JWT: learner, verifier, admin | tests/rbac.matrix.test.js; tests/payment.test.js; tests/openapi.test.js |
| GET | `/api/v1/portfolio/public/{username}` | public | tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/portfolio/me` | JWT: learner | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/portfolio/me` | JWT: learner | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| POST | `/api/v1/portfolio/projects` | JWT: learner | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| DELETE | `/api/v1/portfolio/projects/{id}` | JWT: learner | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/leaderboard` | public | tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/leaderboard/{skillId}` | public | tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/badges` | public | tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/badges/me` | JWT: learner | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| POST | `/api/v1/employer/api-keys` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| DELETE | `/api/v1/employer/api-keys/{id}` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/employer/candidates/search` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/employer/verify/{credentialId}` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/employer/usage` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/integrations/search` | API key: search | tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/integrations/verify/{credentialId}` | API key: verify | tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/jobs/matches/me` | JWT: learner | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| POST | `/api/v1/jobs` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/jobs/{id}` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/jobs/{id}/matches` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| POST | `/api/v1/jobs/{id}/shortlist` | JWT: employer | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| POST | `/api/v1/jobs/{id}/apply` | JWT: learner | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| POST | `/api/v1/disputes` | JWT: learner | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/disputes/{id}` | JWT: learner, verifier, admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/admin/users` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/admin/users/{id}` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/admin/verifiers/{id}/approve` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/admin/challenges/{id}/moderate` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/admin/disputes` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| PATCH | `/api/v1/admin/disputes/{id}/resolve` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/admin/analytics` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/admin/payments` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/admin/credentials` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/admin/audit-logs` | JWT: admin | tests/rbac.matrix.test.js; tests/rbac.matrix.test.js; tests/openapi.test.js |
| GET | `/api/v1/verify/{credentialId}` | public | tests/credential.test.js; tests/openapi.test.js |
| GET | `/verify/{credentialId}` | public | tests/credential.test.js; tests/openapi.test.js |

## Test coverage summary

- OpenAPI path and security-scheme contract: `tests/openapi.test.js`.
- Authentication and role rejection for every protected manifest operation: `tests/rbac.matrix.test.js`.
- HTTP security headers, request ID propagation, and text input sanitation: `tests/security.middleware.test.js`.
- Liveness/readiness behavior: `tests/health.test.js`.
- `tests/payment.test.js` covers payment verification → assignment → verifier accept/review → credential issuance → public and employer verification. Registration and challenge/submission creation are seeded in that test rather than exercised end-to-end; employer candidate search still lacks workflow coverage.
