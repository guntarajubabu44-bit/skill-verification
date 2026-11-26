# Phase 0 — Architecture Blueprint
**Personal Carbon Footprint Tracker with Marketplace Offsets ("OAsets")**

> Assumption: "OAset" is treated as "Offset" (carbon offset). Code, routes and models use `offset`; UI labels can say "OAset" if you want that branding. Tell me if this is wrong.

---

## 1. Architecture

```
React (Vite) SPA ── Axios (JWT in Authorization header) ──► Express API (/api/*)
                                                              │
        middleware chain: helmet → cors → rateLimit → json → sanitize → auth → role → validate → controller
                                                              │
                 controllers (HTTP only) → services (business logic) → Mongoose models → MongoDB
                                                              │
                                  payment adapter interface ──► Razorpay (default, swappable)
```

Principles
- **Controllers** parse the request and shape the response only. **Services** hold all business logic (emission calc, points, ranking, order totals). React never calculates anything.
- **Modular by feature**: each module owns its routes, controller, service, validators.
- **Consistent envelope**: `{ success, message, data }` / `{ success:false, message, error }`.
- **Stateless API**: JWT only, no server sessions.

### Frontend architecture
- React Router v6 with `ProtectedRoute` and `RoleRoute` wrappers.
- `AuthContext` (user, token, login/logout, bootstrap via `/auth/me`); `ToastContext`.
- `services/` = one Axios instance (base URL from env, auth interceptor, 401 handler) plus one file per module.
- `hooks/` for data fetching (`useFetch`, `usePagination`); `layouts/` for Public, App (navbar+sidebar), Admin.
- React Hook Form for forms; Recharts for charts; plain CSS with design tokens (the palette from your spec as CSS variables).

### Backend architecture
- Express app split into `app.js` (middleware, routes) and `server.js` (DB connect, listen) so tests can import the app.
- Central `errorHandler`, `notFound`, `asyncHandler`, `ApiError` class.
- Config validated at boot (fail fast if env vars are missing).

---

## 2. Folder structure

```
carbon-footprint-tracker/
├── client/
│   ├── src/
│   │   ├── components/   (ui/, charts/, forms/, common/)
│   │   ├── pages/        (one folder per route)
│   │   ├── layouts/
│   │   ├── hooks/
│   │   ├── context/
│   │   ├── services/     (api.js + per-module files)
│   │   ├── utils/
│   │   ├── routes/       (ProtectedRoute, RoleRoute, index)
│   │   └── assets/
│   ├── .env.example
│   └── package.json
├── server/
│   ├── config/           (env.js, db.js, emissionFactors.js)
│   ├── controllers/
│   ├── middleware/       (auth, authorize, validate, error, rateLimit, upload)
│   ├── models/
│   ├── routes/
│   ├── services/         (+ services/payment/{index,razorpayProvider}.js)
│   ├── utils/            (ApiError, asyncHandler, response, pagination)
│   ├── validators/
│   ├── tests/
│   ├── .env.example
│   ├── app.js
│   └── server.js
├── README.md
└── .gitignore
```

Naming: files `camelCase.js` (components `PascalCase.jsx`); routes plural nouns; enums UPPER_SNAKE; Mongo collections plural of model name.

---

## 3. Database models (19, no duplicates)

| Model | Key fields | Relationships / indexes |
|---|---|---|
| **User** | name, email(unique), password(select:false), phone, profileImage, role[USER/PROVIDER/ADMIN], location, preferences, carbonGoal, totalCarbonSaved, isActive | idx email |
| **Activity** | userId, category[7], activityType, quantity, unit, date, description, calculatedEmission | idx (userId,date), (userId,category) |
| **CarbonCalculation** | userId, activityId, category, emissionValue, calculationMethod, calculationDate | one per activity; idx (userId,calculationDate) |
| **Challenge** | title, description, category, targetValue, durationDays, points, badge, startDate, endDate, status, createdBy | |
| **ChallengeParticipation** | challengeId, userId, progress, status, pointsEarned, completedAt | unique (challengeId,userId) |
| **Leaderboard** | *Computed*, not a stored collection by default: aggregated from ChallengeParticipation/User. (Add a cached snapshot only in Phase 20 if needed.) | |
| **OffsetProject** | providerId→User, projectName, description, projectType[6], location, verificationStatus, price, availableQuantity, minimumPurchase, certificate, images, impactMetrics, status[DRAFT/PENDING/APPROVED/REJECTED/INACTIVE] | idx (status,projectType), text idx on name/desc |
| **OffsetOrder** | userId, items[{offsetId,providerId,quantity,unitPrice}], totalAmount, status[PENDING/PAID/FAILED/CANCELLED/COMPLETED], receiptNo | idx userId, providerId |
| **Payment** | orderId, gateway, gatewayOrderId, gatewayPaymentId(unique sparse), amount, currency, status, signatureVerified, rawEvent | unique gatewayPaymentId (idempotency) |
| **ProviderProfile** | userId(unique), organizationName, contact, address, description, status[NOT_APPLIED/PENDING/APPROVED/REJECTED], rejectionReason | |
| **ProviderVerification** | providerId, documents[{type,url,uploadedAt}], reviewedBy, reviewedAt, decision, notes | |
| **CommunityPost** | userId, content, images, likeCount, commentCount, status | idx createdAt |
| **CommunityComment** | postId, userId, content | |
| **CommunityLike** | postId, userId | unique (postId,userId) |
| **CorporateTeam** | name, organization, ownerId, inviteCode, carbonReduced, status | |
| **TeamMember** | teamId, userId, role[OWNER/MEMBER] | unique (teamId,userId) |
| **TeamChallenge** | teamId/challengeId, target, progress, status | |
| **Notification** | userId, type, title, message, link, read | idx (userId,read,createdAt) |
| **Report** | reporterId, targetType, targetId, reason, status, resolvedBy | |
| **AdminAction** | adminId, action, targetType, targetId, metadata | audit log |

Notes
- Order `items[]` snapshots price at purchase so later listing edits don't change history.
- Provider "is verified" is derived from `ProviderProfile.status === APPROVED`, never from a client flag.
- Quantity unit for offsets: **kg CO2e** (price per kg), stated explicitly everywhere.

---

## 4. API module structure (54 core APIs)

| Module | Count | Endpoints |
|---|---|---|
| Activity | 7 | POST/GET `/activities`, GET/PUT/DELETE `/activities/:id`, GET `/activities/summary`, GET `/activities/category/:category` |
| Carbon | 5 | POST `/carbon/calculate`, GET `/carbon/summary`, `/history`, `/monthly`, `/category-breakdown` |
| Challenges | 6 | POST/GET `/challenges`, GET `/challenges/:id`, POST `/:id/join`, PUT `/:id/progress`, GET `/leaderboard` |
| Offsets | 6 | GET/POST `/offsets`, GET/PUT/DELETE `/offsets/:id`, GET `/offsets/provider/:providerId` |
| Payment | 5 | POST/GET `/orders`, GET `/orders/:id`, POST `/payments/create`, `/payments/verify` |
| Provider | 5 | POST `/providers/apply`, GET `/profile`, GET `/status`, PUT `/profile`, POST `/documents` |
| Community | 5 | POST/GET `/community/posts`, PUT/DELETE `/posts/:id`, POST `/posts/:id/report` |
| Analytics | 5 | GET `/analytics/overview`, `/monthly`, `/category`, `/trends`, `/goals` |
| Corporate | 5 | POST/GET `/corporate/teams`, GET `/teams/:id`, POST `/teams/:id/join`, GET `/corporate/leaderboard` |
| Admin | 5 | GET `/admin/users`, `/providers`, `/offsets`, `/orders`, `/analytics` |

**Supporting endpoints (outside the 54)** — your spec requires them, so the real total will be higher (~85):
- Auth/users: register, login, logout, me, PUT `/users/profile` (5)
- Community: like/unlike, comments list/create/delete
- Admin actions: approve/reject provider, approve/reject offset, suspend/activate user, resolve report, manage challenges, view payments
- Notifications: list, mark read
- Payments: webhook endpoint `POST /payments/webhook`

I'll keep the 54 as the "core" count and track supporting endpoints separately.

---

## 5. Authentication flow

1. **Register**: validate → reject duplicate email (409) → bcrypt hash (cost 12) → create user. Role accepted from client **only** as `USER` or `PROVIDER`; `ADMIN` can never be self-registered (seeded via script).
2. **Login**: find by email (+password) → bcrypt compare → generic "invalid credentials" message for both unknown email and wrong password → sign JWT `{sub, role}` (expiry 1h–7d via env) → return token + user.
3. **Requests**: `Authorization: Bearer <token>` → `protect` verifies signature/expiry → loads user from DB (so suspended/deleted users are rejected immediately) → `req.user`.
4. **Logout**: client discards token; API endpoint exists for symmetry (optional token denylist later).
5. **Token storage decision (to confirm)**: default is `localStorage` + Bearer header (simple, matches Axios plan). The more secure alternative is an httpOnly cookie with CSRF protection. I'll go with Bearer unless you prefer cookies.
6. Tokens are not refreshed in v1 (short expiry → re-login). Refresh tokens can be added in Phase 15 if wanted.

## 6. Authorization flow

```
protect (valid JWT, user active)
  → authorize(...roles)                 role gate
  → loadAndCheckOwnership(Model)        resource.userId/providerId === req.user.id (ADMIN bypass where defined)
  → business-rule check in service      e.g. provider.status === APPROVED to publish
```

Key rules: users only see their own activities/orders/calculations; providers only edit their own offsets and see orders containing their offsets; **only APPROVED provider + APPROVED offset** is publicly visible/purchasable; `/admin/*` is ADMIN-only at router level; return 404 (not 403) for other users' private resources to avoid leaking existence.

---

## 7. Security plan

- Helmet; CORS allowlist from env; `express-rate-limit` (strict on `/auth/*` and `/payments/*`, general elsewhere).
- `express-validator` on every route; unknown fields stripped; `mongoose` strict mode.
- NoSQL injection: `express-mongo-sanitize` (or equivalent custom sanitizer, **dependency to be justified in Phase 15**); never pass `req.body` directly to queries.
- Body size limits; file uploads (Multer) with MIME/size allowlist, random filenames, stored outside web root (local in dev, S3-compatible in prod).
- Secrets only in `.env` (`.env.example` committed, `.env` git-ignored); passwords `select:false`; errors never leak stack traces in production.
- **Payments**: price always recomputed server-side from DB; gateway signature verified server-side; webhook as source of truth; idempotency via unique `gatewayPaymentId`; order moves to PAID only inside verify/webhook; stock decremented atomically (`findOneAndUpdate` with `availableQuantity >= qty`).
- Audit trail through `AdminAction` for every admin mutation.
- Pagination caps (max page size) to prevent data dumps.

### Payment provider abstraction
`services/payment/index.js` exports `createOrder`, `verifyPayment`, `handleWebhook` using an interface; `razorpayProvider.js` is the first implementation (suitable for India: UPI/cards/netbanking). Swapping to Cashfree/PayU = new adapter file + `PAYMENT_PROVIDER` env var. Amounts stored in **paise** (integers).

### Emission calculation design
`config/emissionFactors.js` holds a versioned factor table (e.g. kg CO2e per km by transport mode, per kWh with an India grid factor, per kg of food type). `carbonService.calculate(activity)` looks up the factor, stores `calculationMethod` including the factor version so results are reproducible. Factor values will be cited from public sources (e.g. IPCC/DEFRA/CEA India) in Phase 4; I'll flag them as estimates.

---

## 8. Phase implementation plan

| Phase | Deliverable | Gate to pass |
|---|---|---|
| 1 | Vite + Express skeleton, layouts, routing, design tokens | app boots, routes work, no console errors |
| 2 | Auth, JWT, role routes, profile | auth test matrix incl. role restriction |
| 3 | Activity CRUD + filters | full CRUD + ownership tests |
| 4 | Calculation engine + carbon APIs | unit tests vs hand-calculated values |
| 5 | Dashboard (real API data) | no hard-coded numbers |
| 6 | Challenges + leaderboard | join/progress/points/rank |
| 8 → 7 | **Provider verification before marketplace** (marketplace depends on it) | I suggest swapping 7 and 8 |
| 9 | Orders + payments | sandbox success/fail/duplicate/invalid signature |
| 10–13 | Community, analytics, corporate, admin | per-phase tests |
| 14–15 | Notifications, security hardening | security checklist |
| 16–18 | API + E2E testing | 3 user journeys pass |
| 19–21 | Polish, performance, docs | Lighthouse/pagination/docs |

Suggested adjustment: do **Phase 8 (provider verification) before Phase 7 (marketplace)** because publishing depends on provider approval. Notifications (Phase 14) hooks are cheap to add early, so I'd define a `notificationService.notify()` stub in Phase 2.

## 9. Testing strategy

- **Backend**: Jest + Supertest against an in-memory MongoDB (`mongodb-memory-server`) for service and route tests (dev dependencies, justified at Phase 2).
- **Calculation**: table-driven unit tests with hand-computed expectations.
- **Payments**: gateway test mode plus mocked adapter for failure/duplicate/invalid-signature cases.
- **API**: Postman collection per module checking 200/201/400/401/403/404/409.
- **Frontend**: manual responsive checks (mobile/tablet/desktop) and console-error checks; optional Vitest + React Testing Library for forms/guards.
- **E2E**: the three journeys in your Phase 18, scripted in Playwright if you want automation.
- **Architecture check (done)**: 7+5+6+6+5+5+5+5+5+5 = **54** core endpoints, each mapped to a module, controller/service pair and model above, so the design supports all 54 (plus ~30 supporting ones).

---

## Open questions for you
1. Confirm "OAset" = "Offset" naming.
2. Bearer token in localStorage (default) or httpOnly cookie?
3. Payment gateway: Razorpay as default OK?
4. File storage: local disk in dev is fine; do you have a preferred cloud store for production?
5. OK to swap Phase 7 and Phase 8?
