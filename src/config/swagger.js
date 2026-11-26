/**
 * OpenAPI 3.0 Specification for AAROGYA DRISHTI Backend
 * AAROHAN Inter-Centre Hackathon 2026 (ITDA Paderu, Alluri Sitharama Raju District)
 *
 * MANDATORY DISCLAIMER:
 * NOT FOR CLINICAL USE. This software is an investigational clinical decision-support prototype.
 * All demo records are synthetic. It does not provide clinical diagnosis or treatment authorization.
 */

export const swaggerDocument = {
  openapi: '3.0.0',
  info: {
    title: 'AAROGYA DRISHTI API (ITDA Paderu Oral Health Screening)',
    version: '1.0.0',
    description: `
**MANDATORY CLINICAL & REGULATORY DISCLAIMER:**
> **NOT FOR CLINICAL USE.** This platform is an investigational decision-support prototype engineered for the **AAROHAN Inter-Centre Hackathon 2026**. All clinical observations, AI confidence scores, pathology reports, and patient records are **strictly synthetic demo data**. This software has not received regulatory clearance under the Central Drugs Standard Control Organisation (CDSCO), US FDA, or CE-MDR and must never be used for actual patient diagnosis, treatment planning, or clinical triage.

### Core Architecture & Tribal Health Features:
1. **Tribal Offline-First Architecture**: End-to-end sync engine with idempotent batch replay for remote ASHAs/VHWs operating in zero-connectivity hilly mandals of ITDA Paderu.
2. **Deterministic Pre-Inference Quality Gating**: In-memory Sharp image processing rejecting blurry, dark, or glare-saturated intraoral photos before AI execution.
3. **Clinical Decision Support (Not Automation)**: AI analysis provides non-binding advisory heatmaps and priority flags; AI results can never create clinical conclusions or issue referrals without explicit Medical Officer or Specialist cryptographic sign-off.
4. **Bilingual Telugu/English Operation**: Full bilingual localization across error envelopes, referral slips, SMS alerts, and UI strings.
5. **DPDP Act 2023 Compliance**: Field-level AES-256-GCM encryption for patient identifiers, tamper-evident SHA-256 hash-chained audit trails, purpose-bound consent models, break-glass emergency auditing, and small-cell suppression (<5) on district aggregation dashboards.
`,
    contact: {
      name: 'AAROGYA DRISHTI Engineering & Clinical Architecture Team',
      email: 'clinical-prototype@aarogya-drishti.local',
    },
    license: {
      name: 'Investigational Prototype - Not for Clinical Deployment',
    },
  },
  servers: [
    {
      url: '/api/v1',
      description: 'Local / Staging API Gateway',
    },
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Enter your JWT Access Token obtained from POST /api/v1/auth/login. Swagger UI automatically prepends "Bearer ". Do not type "Bearer " manually.',
      },
    },
    schemas: {
      StandardResponse: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: true },
          data: { type: 'object' },
          error: { type: 'null', example: null },
        },
      },
      StandardError: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          data: { type: 'null', example: null },
          error: {
            type: 'object',
            properties: {
              code: { type: 'string', example: 'RESOURCE_NOT_FOUND' },
              messageEn: { type: 'string', example: 'Resource not found.' },
              messageTe: { type: 'string', example: 'వనరు కనుగొనబడలేదు.' },
            },
          },
        },
      },
      PatientRegistration: {
        type: 'object',
        required: ['name', 'approxAgeYears', 'sex', 'mandal', 'village', 'phone'],
        properties: {
          name: { type: 'string', example: 'Korra Devudu' },
          approxAgeYears: { type: 'integer', example: 46 },
          sex: { type: 'string', enum: ['male', 'female', 'other'], example: 'male' },
          phone: { type: 'string', example: '9490123456' },
          mandal: { type: 'string', example: 'G. Madugula' },
          village: { type: 'string', example: 'Nurmati' },
          phcId: { type: 'string', example: 'PHC-GMADUGULA' },
          exposures: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', example: 'chewing_tobacco' },
                durationYears: { type: 'number', example: 18 },
                frequencyPerDay: { type: 'number', example: 6 },
                current: { type: 'boolean', example: true },
              },
            },
          },
        },
      },
      ScreeningCreate: {
        type: 'object',
        required: ['patientId', 'phcId'],
        properties: {
          patientId: { type: 'string', example: '66e1f0e4b7b3d123456789ab' },
          phcId: { type: 'string', example: 'PHC-GMADUGULA' },
          symptoms: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                type: { type: 'string', example: 'white_patch' },
                site: { type: 'string', example: 'left buccal mucosa' },
              },
            },
          },
          notes: { type: 'string', example: 'White patch on left buccal mucosa, non-scrapable.' },
        },
      },
    },
  },
  security: [
    {
      bearerAuth: [],
    },
  ],
  paths: {
    '/health': {
      get: {
        tags: ['System & Diagnostics'],
        summary: 'Service Health Check',
        description: 'Returns server operational status, uptime, and live MongoDB connection state.',
        security: [],
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/public/stats': {
      get: {
        tags: ['System & Diagnostics'],
        summary: 'Live Public Operational Statistics',
        description: 'Returns real non-PII operational counts computed dynamically from MongoDB (returns 0 when clean).',
        security: [],
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Authentication & RBAC'],
        summary: 'User Login & JWT Generation',
        description: 'Authenticates any of the authorized platform roles (Admin, Doctor, VHW, Specialist, etc.). Returns short-lived access JWT and sets httpOnly refresh cookie. Copy the returned accessToken into the Swagger Authorize button to test protected endpoints.',
        security: [],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['identifier', 'password'],
                properties: {
                  identifier: {
                    type: 'string',
                    description: 'Email or username (e.g. mo.gmadugula@aarogya.gov.in or vhw.gmadugula@aarogya.gov.in)',
                    example: 'mo.gmadugula@aarogya.gov.in',
                  },
                  password: {
                    type: 'string',
                    description: 'Account password (default demo: Pass@12345)',
                    example: 'Pass@12345',
                  },
                  mfaToken: {
                    type: 'string',
                    description: 'Optional 6-digit TOTP code (if MFA is enabled on privileged account)',
                    example: '123456',
                  },
                },
              },
            },
          },
        },
        responses: {
          200: {
            description: 'Authentication successful. Returns user profile and JWT accessToken.',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    success: { type: 'boolean', example: true },
                    data: {
                      type: 'object',
                      properties: {
                        user: {
                          type: 'object',
                          properties: {
                            _id: { type: 'string', example: '66e1f0e4b7b3d123456789aa' },
                            username: { type: 'string', example: 'mo_gmadugula' },
                            email: { type: 'string', example: 'mo.gmadugula@aarogya.gov.in' },
                            fullName: { type: 'string', example: 'Dr. K. Srinivas, MBBS' },
                            role: { type: 'string', example: 'mo' },
                            status: { type: 'string', example: 'active' },
                            phcId: { type: 'string', example: 'PHC-GMADUGULA' },
                          },
                        },
                        accessToken: {
                          type: 'string',
                          description: 'JWT Bearer Access Token (valid for 15 minutes). Copy this token into the Authorize button.',
                          example: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...',
                        },
                      },
                    },
                    error: { type: 'null', example: null },
                  },
                },
              },
            },
          },
          400: { $ref: '#/components/schemas/StandardError' },
          401: { $ref: '#/components/schemas/StandardError' },
        },
      },
    },
    '/patients': {
      post: {
        tags: ['Patient Registration & Longitudinal Records'],
        summary: 'Register New Patient (VHW / MO / Admin)',
        description: 'Registers a rural patient with demographic, risk factor, and habit profiles. Encrypts PII fields at rest. Requires Bearer Token with role: vhw, mo, or admin.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/PatientRegistration' },
            },
          },
        },
        responses: {
          201: { $ref: '#/components/schemas/StandardResponse' },
          409: { $ref: '#/components/schemas/StandardError' },
        },
      },
    },
    '/patients/check-duplicates': {
      post: {
        tags: ['Patient Registration & Longitudinal Records'],
        summary: 'Check for Duplicate Patient',
        description: 'Uses deterministic SHA-256 phone hash to detect pre-existing registrations without exposing plain phone.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['phone'],
                properties: {
                  phone: { type: 'string', example: '9490123456' },
                },
              },
            },
          },
        },
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/patients/{id}/timeline': {
      get: {
        tags: ['Patient Registration & Longitudinal Records'],
        summary: 'Aggregated Longitudinal Patient Clinical Timeline',
        description: 'Role-filtered, chronological aggregation of registrations, consents, screenings, images, reviews, consultations, referrals, investigations, conclusions, and treatments.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
          403: { $ref: '#/components/schemas/StandardError' },
        },
      },
    },
    '/patients/{id}/break-glass': {
      post: {
        tags: ['Patient Registration & Longitudinal Records'],
        summary: 'Emergency Break-Glass Record Access',
        description: 'Allows an authorized Medical Officer to access an unassigned patient record in life-threatening emergencies. Requires mandatory justification and writes an urgent tamper-evident audit log.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: {
                type: 'object',
                required: ['reason'],
                properties: {
                  reason: { type: 'string', example: 'Patient presented in severe acute distress during weekly tribal shandy.' },
                },
              },
            },
          },
        },
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/screenings': {
      post: {
        tags: ['Clinical Screening & Triage'],
        summary: 'Create New Screening Record (VHW)',
        description: 'Creates a screening record linked to an informed consent entry.',
        requestBody: {
          required: true,
          content: {
            'application/json': {
              schema: { $ref: '#/components/schemas/ScreeningCreate' },
            },
          },
        },
        responses: {
          201: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/screenings/{id}/images': {
      post: {
        tags: ['Clinical Screening & Triage'],
        summary: 'Upload Intraoral Clinical Photograph (Pre-Inference Gated)',
        description: 'Processes image through Sharp in-memory quality gate. Detects blur (Laplacian variance), darkness (luminance), and glare. Encrypts and saves to private storage.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          201: { $ref: '#/components/schemas/StandardResponse' },
          422: { $ref: '#/components/schemas/StandardError' },
        },
      },
    },
    '/screenings/{id}/analyze': {
      post: {
        tags: ['AI Decision Support'],
        summary: 'Execute AI Decision Support Inference',
        description: 'Runs MobileNetV3 / EfficientNet-B0 inference on quality-cleared images. Returns advisory risk level, bounding boxes, and banned-phrase-checked clinical findings.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          201: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/ai/provenance': {
      get: {
        tags: ['AI Decision Support'],
        summary: 'AI Model Provenance & Governance Card',
        description: 'Returns model architecture, training provenance, validation benchmarks, and hard clinical guardrails.',
        security: [],
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/reviews/queue': {
      get: {
        tags: ['PHC Medical Officer Review'],
        summary: 'PHC Doctor Review Queue',
        description: 'Lists pending screenings scoped strictly to the authenticated MO’s assigned PHC, with SLA age and risk level.',
        parameters: [
          { name: 'phcId', in: 'query', schema: { type: 'string' } },
        ],
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/screenings/{id}/review': {
      post: {
        tags: ['PHC Medical Officer Review'],
        summary: 'Sign MO Clinical Review Note',
        description: 'Records MO clinical findings and decision (agree/disagree with AI, defer, request recapture, or urgent referral). Signs cryptographically and seals document immutably.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          201: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/appointments/book': {
      post: {
        tags: ['Specialist Telemedicine & Appointments'],
        summary: 'Atomic Specialist Slot Booking',
        description: 'Atomically books specialist slot with MongoDB transaction and unique index to prevent race conditions and double-booking.',
        responses: {
          201: { $ref: '#/components/schemas/StandardResponse' },
          409: { $ref: '#/components/schemas/StandardError' },
        },
      },
    },
    '/appointments/{id}/video-token': {
      get: {
        tags: ['Specialist Telemedicine & Appointments'],
        summary: 'Issue Short-Lived Telemedicine Video Room Token',
        description: 'Generates LiveKit WebRTC JWT token valid only during a 30-minute window around appointment, restricted to verified participants.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
          403: { $ref: '#/components/schemas/StandardError' },
        },
      },
    },
    '/referrals/{id}/slip': {
      get: {
        tags: ['Referral Management & Logistics'],
        summary: 'Bilingual Referral Slip Data (Telugu & English)',
        description: 'Returns full referral data with bilingual instructions for rural tribal patients.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/referrals/{id}/slip/pdf': {
      get: {
        tags: ['Referral Management & Logistics'],
        summary: 'Server-Side PDF Referral Slip Generator',
        description: 'Generates and streams a downloadable PDF referral slip complete with QR verification token.',
        parameters: [
          { name: 'id', in: 'path', required: true, schema: { type: 'string' } },
        ],
        responses: {
          200: { description: 'PDF stream application/pdf' },
        },
      },
    },
    '/investigations': {
      post: {
        tags: ['Diagnostics & Treatment Tracking'],
        summary: 'Order Clinical Diagnostic Investigation (Biopsy / Histopathology / CT / MRI)',
        description: 'Orders an investigation, transitioning state from advised -> scheduled.',
        responses: {
          201: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
    '/conclusions': {
      post: {
        tags: ['Diagnostics & Treatment Tracking'],
        summary: 'Record Clinician Confirmed Conclusion',
        description: 'Records clinician conclusion (precancer, malignancy). Requires signed clinician and valid pathology report for malignancy. AI alone CAN NEVER create this record.',
        responses: {
          201: { $ref: '#/components/schemas/StandardResponse' },
          400: { $ref: '#/components/schemas/StandardError' },
        },
      },
    },
    '/district/aggregates': {
      get: {
        tags: ['District Aggregates & Public Health'],
        summary: 'District Epidemiological Aggregates (Small-Cell Suppressed)',
        description: 'High-performance MongoDB aggregation pipeline returning screening, review, referral, biopsy, and treatment metrics. Suppresses counts < 5 to protect patient privacy under DPDP Act.',
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
          403: { $ref: '#/components/schemas/StandardError' },
        },
      },
    },
    '/audit/logs': {
      get: {
        tags: ['Audit & DPDP Compliance'],
        summary: 'Search Append-Only Audit Logs (Admin Only)',
        description: 'Searches cryptographic SHA-256 hash-chained immutable audit logs with before/after diffs and PII redactions.',
        responses: {
          200: { $ref: '#/components/schemas/StandardResponse' },
        },
      },
    },
  },
};
