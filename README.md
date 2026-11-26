<<<<<<< HEAD
# AAROGYA DRISHTI (ఆరోగ్య దృష్టి)
## Community AI-Assisted Oral Cancer Screening & Tele-Oncology Platform
### AAROHAN Inter-Centre Hackathon 2026 | ITDA Paderu, Alluri Sitharama Raju District, Andhra Pradesh

---

## Front-End Telemedicine & Video Consultation Deployment Requirements

The video teleconsultation module integrates encrypted WebRTC audio/video consultations linking Primary Health Centres (PHCs) in tribal agency tracts to tertiary cancer specialists at King George Hospital (KGH) Visakhapatnam.

### 1. Mandatory HTTPS & Secure Context
* **W3C Security Constraint:** The browser API `navigator.mediaDevices.getUserMedia` requires a Secure Context (`https://` or `http://localhost` for development).
* **Production Reverse Proxy:** Must terminate TLS 1.3 on NGINX or Cloudflare with modern cipher suites. Insecure HTTP origins will fail camera/mic initialization immediately.

### 2. Browser Camera & Microphone Permissions
* **Permission Gate:** The platform implements a dedicated **Pre-Join Device Check (`DevicePreCheck.jsx`)** verifying camera self-view and live microphone volume levels before granting room entry.
* **Permission Recovery:** If the user denies hardware permissions, the system displays an alert with explicit browser unblocking guidance and allows one-click fallback to **Low-Bandwidth Audio-Only Mode**.

### 3. WebRTC NAT Traversal (STUN / TURN Infrastructure)
* **Challenge:** Rural tribal health centers (PHC G. Madugula, CHC Chintapalli) frequently operate behind Carrier-Grade NAT (CGNAT) on cellular links (BSNL, Airtel).
* **Configuration:**
  - **STUN:** Standard Google STUN (`stun:stun.l.google.com:19302`) for open NAT discovery.
  - **Coturn / Jitsi TURN Server:** Highly recommended production deployment of `coturn` over TCP port 443 with TLS (`turns://turn.aarogyadrishti.in:443`) to guarantee connectivity even through restrictive enterprise or hospital firewalls.

### 4. Bandwidth Requirements & Adaptive Fallback
To ensure accessibility in low-connectivity tribal hamlets:
| Mode | Downlink | Uplink | Audio/Video Codec | Use Case |
| :--- | :--- | :--- | :--- | :--- |
| **High-Definition 720p** | $\ge 1.2$ Mbps | $\ge 800$ kbps | VP9 / Opus 48kbps | High-speed fiber/4G PHC connections |
| **Standard 360p** | $500$ kbps | $350$ kbps | VP8 / Opus 32kbps | Variable 4G rural mobile connections |
| **Audio-Only Fallback** | $\ge 24$ kbps | $\ge 24$ kbps | Opus Wideband 24kbps | 2G/3G tribal hill terrain (Paderu agency) |

### 5. Teleconsultation Privacy & Token Security
* **Short-Lived Room Tokens:** Teleconsultation room JWT tokens expire within 30 minutes and are issued only to authenticated clinicians, patients, and assigned frontline health workers.
* **URL Sanitization:** Meeting tokens are **never** embedded in shareable query parameters or persistent browser history; URLs are purged upon room initialization.
* **Statutory Privacy:** Meeting recording is **disabled by default** (`recordingEnabled: false`), and a persistent, high-contrast privacy indicator (`Recording: OFF (Privacy Active)`) is rendered during all active consultations.
=======
# Skill Verification & Carbon Footprint Platform - Backend

Robust, scalable, production-grade Express.js & MongoDB backend foundation built with ES Modules, Mongoose, centralized error handling, complete authentication, challenge catalog, and submission engine.

---

## 📁 Architecture & Folder Structure

```
skill-verification-project/
├── config/                  # Configuration & Infrastructure Setup
│   ├── db.js                # Mongoose connection with exponential backoff & graceful shutdown
│   └── env.js               # Strict environment variable validation using Zod (fails fast)
├── controllers/             # Feature controllers (HTTP req/res handlers)
│   ├── auth.controller.js   # Register, login, refresh, logout, forgot/reset password, verify email
│   ├── challenge.controller.js # Challenge catalog CRUD & listing with permission filters
│   ├── skill.controller.js  # Skill taxonomy list & creation
│   ├── submission.controller.js # Submissions creation, file uploads, updates, retrieval
│   └── user.controller.js   # Get me, update me, change password
├── middleware/              # Reusable Express middlewares
│   ├── auth.middleware.js   # Protect middleware: verifies Bearer access token & attaches req.user
│   ├── error.middleware.js  # Centralized error handler (AppError, Mongoose, JWT)
│   ├── notFound.middleware.js # 404 handler for unmatched routes
│   ├── optionalAuth.middleware.js # Optional auth for semi-public routes
│   ├── rateLimit.middleware.js # Strict rate limiting for sensitive endpoints
│   ├── role.middleware.js   # Role-based authorization: authorize(...roles)
│   ├── upload.middleware.js # Multer file upload (memory storage, max 5 files, 10MB limit, mime/ext check)
│   └── validate.middleware.js # Request validator (Zod/Joi) for body, query, and params
├── models/                  # Mongoose domain models & schemas
│   ├── auditLog.model.js    # Audit trail model
│   ├── challenge.model.js   # Challenge model with rubric weights validation & indexes
│   ├── skill.model.js       # Skill taxonomy model
│   ├── submission.model.js  # Submission model with attempt tracking, files & revision history
│   └── user.model.js        # User model with role enum, refreshTokens, and verification fields
├── routes/                  # Express route definitions mounted under /api/v1
│   ├── auth.routes.js       # Auth endpoints (/api/v1/auth/*)
│   ├── challenge.routes.js  # Challenge catalog endpoints (/api/v1/challenges/*)
│   ├── health.routes.js     # Health check endpoint (/api/v1/health)
│   ├── skill.routes.js      # Skill taxonomy endpoints (/api/v1/skills/*)
│   ├── submission.routes.js # Submission endpoints (/api/v1/submissions/*)
│   ├── user.routes.js       # User profile endpoints (/api/v1/users/*)
│   └── index.js             # Central router aggregator
├── scripts/                 # Maintenance and seeding scripts
│   └── seedAdmin.js         # Initial administrator account seeder
├── services/                # Core business logic & external integrations
│   ├── auth.service.js      # Password hashing (bcrypt cost 12), registration, login, rotation
│   ├── challenge.service.js # Challenge business logic, rubric weights check, visibility rules
│   ├── skill.service.js     # Taxonomy management
│   ├── submission.service.js# Submission attempts, revision snapshots, access control
│   ├── token.service.js     # Access and refresh token generation, verification, and SHA-256 hashing
│   ├── upload.service.js    # Cloudinary buffer upload with test/offline fallback
│   └── payment/             # Payment provider adapters (e.g. Razorpay)
├── utils/                   # Shared utility modules
│   ├── apiResponse.js       # Standardized response envelopes (success/error)
│   ├── appError.js          # Custom operational error class
│   ├── audit.js             # logAudit helper for recording audit events
│   ├── catchAsync.js        # Async wrapper to catch controller rejections
│   ├── logger.js            # Structured logger with timestamps and levels
│   ├── pagination.js        # Pagination parser and metadata builder
│   └── index.js             # Re-export barrel file
├── validators/              # Input validation schemas (Zod/Joi)
│   ├── auth.validator.js    # Validation schemas for authentication
│   ├── challenge.validator.js # Validation schemas for challenge creation and updates
│   ├── skill.validator.js   # Validation schemas for skill taxonomy
│   ├── submission.validator.js # Validation schemas for submissions
│   └── user.validator.js    # Validation schemas for user profile
├── tests/                   # Automated tests with Jest & Supertest
│   ├── auth.test.js         # Complete auth flow & token rotation tests
│   ├── challenge_submission.test.js # Challenge catalog, upload, submission & ownership tests
│   ├── error.test.js        # Error handling tests
│   ├── health.test.js       # Health check API tests
│   ├── setup.js             # In-memory MongoDB setup (mongodb-memory-server)
│   ├── utils.test.js        # Unit tests for pagination, AppError, apiResponse
│   └── validate.test.js     # Validation middleware tests
├── .env.example             # Template for environment variables
├── .gitignore               # Git ignore patterns
├── .prettierrc              # Code formatting rules
├── eslint.config.js         # ESLint flat configuration (ESLint 10)
├── jest.config.js           # Jest configuration with ES Modules support
├── package.json             # ES Modules project manifest & scripts
├── app.js                   # Express application setup & middleware stack
└── server.js                # HTTP server bootstrap, DB connection & graceful shutdown
```

---

## 🔒 Security & Domain Rules

1. **Rubric Weight Total**: Rubric criterion weights must sum up to exactly 100%. Validated at Zod schema layer, Mongoose model layer, and service layer.
2. **Submission Limits**: Maximum 3 attempts per challenge (`env.MAX_SUBMISSION_ATTEMPTS`). Attempt 4 is rejected with an operational error.
3. **Upload Constraints**: Multer in-memory storage, 10MB file limit, max 5 files. Permitted extensions: `pdf`, `png`, `jpg`, `zip`, `md`, `txt`. Both MIME types and file extensions are strictly validated.
4. **Submission Editing**: A submission can only be edited when in status `draft` or `revision_requested`.
5. **Ownership & Access Control**:
   - Learners can only read and edit their own submissions.
   - Verifiers can only read submissions that have been explicitly assigned to them (`assignedVerifier`).
   - Admins can read all submissions.
6. **Token Rotation & Reuse Detection (RFC 6819)**: Refresh tokens rotate on every `/auth/refresh`. Reuse of consumed tokens immediately revokes all sessions.

---

## 📡 API Endpoints (Mounted under `/api/v1`)

### Health
- `GET /api/v1/health` - Uptime, database connection state, timestamp

### Authentication
- `POST /api/v1/auth/register` - Public registration (`learner` or `employer`)
- `POST /api/v1/auth/login` - Login, returns access token & sets httpOnly refresh cookie
- `POST /api/v1/auth/refresh` - Rotate refresh token & issue new access token
- `POST /api/v1/auth/logout` - Invalidate refresh session and clear cookie
- `POST /api/v1/auth/forgot-password` - Request password reset token
- `POST /api/v1/auth/reset-password` - Reset password using reset token
- `POST /api/v1/auth/verify-email` - Verify email address with token

### User Profiles
- `GET /api/v1/users/me` - Get current user profile (requires Bearer token)
- `PATCH /api/v1/users/me` - Update user profile (`name`, `avatarUrl`)
- `PATCH /api/v1/users/me/password` - Change password (requires `currentPassword`)

### Skills Taxonomy
- `GET /api/v1/skills` - List active skills (supports filtering by category, search, pagination)
- `POST /api/v1/skills` - Create skill (admin or verifier)

### Challenge Catalog
- `GET /api/v1/challenges` - List challenges (filtered by difficulty, skill, search; public sees only published)
- `GET /api/v1/challenges/:id` - Get challenge details by ID or slug
- `POST /api/v1/challenges` - Create challenge (admin or verifier; validates rubric weights total 100)
- `PATCH /api/v1/challenges/:id` - Update challenge (creator or admin)

### Submission Engine
- `POST /api/v1/challenges/:id/submissions` - Start/retrieve a submission attempt (learner)
- `POST /api/v1/submissions/:id/files` - Upload deliverables to submission (max 5 files, 10MB each)
- `PUT /api/v1/submissions/:id` - Edit submission or finalize submit (snapshots to `revisionHistory`)
- `GET /api/v1/submissions` - List learner's own submissions
- `GET /api/v1/submissions/:id` - Read submission details (strictly enforced ownership rules)

## Production operations

- OpenAPI 3 reference and interactive Swagger UI: `/api/docs`; raw specification: `/api/openapi.json`.
- Liveness is available at `/health`; dependency readiness (MongoDB and Redis) is `/ready`.
- Configure `MONGO_URI`, `REDIS_URL`, `JWT_ACCESS_SECRET`, `JWT_REFRESH_SECRET`, `CORS_ORIGINS`, and `TRUST_PROXY` for the deployment. Set SMTP variables to enable queued email; configure `ERROR_TRACKER_URL` to forward server errors to a compatible error collector.
- Run `npm run start` for the API and `npm run start:worker` for BullMQ processors. Set up development services with `docker compose up --build` after creating `.env` from `.env.example` and replacing every sample secret.
- Seed data with `npm run seed:admin`, `npm run seed:skills`, `npm run seed:badges`, `npm run seed:sample-challenges`, and `npm run seed:sample-verifiers`.
- Route coverage and test mapping: [`docs/ENDPOINT_TEST_MATRIX.md`](docs/ENDPOINT_TEST_MATRIX.md).
- Checks: `npm run lint`, `npm test -- --coverage`, and `npm audit --omit=dev`.
>>>>>>> f9abdb1eaefba5b9275ef3731f7537372d658294
