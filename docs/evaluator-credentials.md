# AAROGYA DRISHTI — Evaluator Test Accounts & Quickstart Guide
**Platform Version:** 1.0.0 (AAROHAN Inter-Centre Hackathon 2026)  
**Seeding Script:** `npm run seed` (`node scripts/seedPaderu.js`)

> **MANDATORY CLINICAL & DEMO NOTICE:**  
> **NOT FOR CLINICAL USE.** All credentials and patient profiles described below are **synthetic test data** intended strictly for hackathon evaluation and technical verification.

---

## 1. Evaluator Role Credentials Table

All evaluator test accounts share the universal evaluation password:  
**`Pass@12345`**

| Role | Email | Password | Assigned Location / Facility | Primary Capabilities for Hackathon Demo |
| :--- | :--- | :--- | :--- | :--- |
| **`vhw`** (Village Health Worker) | `vhw.gmadugula@aarogya.gov.in` | `Pass@12345` | Nurmati Village, G. Madugula | Patient intake, habit logging, photo capture, offline batch sync |
| **`mo`** (PHC Medical Officer) | `mo.gmadugula@aarogya.gov.in` | `Pass@12345` | PHC G. Madugula (`PHC-GMADUGULA`) | Review queue, AI agreement/override, signed notes, referral creation |
| **`specialist`** (Head & Neck Oncologist)| `specialist.kgh@aarogya.gov.in` | `Pass@12345` | King George Hospital (`FAC-KGH-VIZAG`) | Slot management, WebRTC consult, biopsy ordering, conclusion sign-off |
| **`patient`** (Rural Tribal Citizen) | `patient.korra@aarogya.gov.in` | `Pass@12345` | Nurmati Village (`AD-GMD-00461`) | View screening result, Telugu referral slip, video appointment access |
| **`hospital_admin`** (KGH Hospital Desk)| `admin.kgh@aarogya.gov.in` | `Pass@12345` | King George Hospital Reception | Facility search, slot allocation, attendance & no-show logging |
| **`diagnostic_staff`** (Pathology Tech) | `lab.kgh@aarogya.gov.in` | `Pass@12345` | KGH Histopathology Laboratory | Upload biopsy report PDF, specimen status tracking (No diagnostic edits) |
| **`navigator`** (Tribal Patient Navigator)| `navigator.paderu@aarogya.gov.in` | `Pass@12345` | ITDA Paderu Agency Division | Dedicated worklists, transport coordination (ambulance van), closeout |
| **`district_admin`** (District Officer) | `district.asr@aarogya.gov.in` | `Pass@12345` | Alluri Sitharama Raju District | Aggregates only, small-cell suppression (<5), CSV export, audit search |

---

## 2. Seeded Clinical Persona: Korra Devudu (46yo Male)

- **Patient Code:** `AD-GMD-00461`
- **Age / Sex:** 46 years / Male
- **Residence:** Nurmati Village, G. Madugula Mandal, Alluri Sitharama Raju District
- **Habit History:** 18-year continuous history of chewing tobacco (*khaini* / *gutkha*, 6 packets/day) and areca-nut (4 nuts/day).
- **Clinical Presentation:** Solitary $2.5 \times 1.5\text{ cm}$ thick, non-scrapable, granular white patch on left buccal mucosa with surrounding mild mucosal induration.
- **Workflow State in Seeded DB:**
  - Screened by ASHA worker with bilingual Telugu consent.
  - Image verified and cleared by Sharp quality gate (`blurScore: 82.4`, `meanLuminance: 128.5`).
  - MobileNetV3 AI advisory: High suspicion of oral leukoplakia (Score: 0.88).
  - MO Dr. S. K. Naidu signed clinical review: Agreed with AI, ordered urgent KGH referral.
  - Telemedicine consultation completed with Specialist Dr. A. V. Rao.
  - Incisional punch biopsy performed at KGH (`KGH-PATH-2026-0892`): Moderate-to-severe dysplasia verified.
  - Clinical conclusion signed (`precancer`).
  - Treatment linkage initiated: Elective wide local excision scheduled.
  - Navigator Chittibabu arranged ITDA tribal ambulance transport (`INR 650` stipend).

---

## 3. Quick-Start Verification (cURL Commands)

### Step 1: Log In as PHC Medical Officer
```bash
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "mo.gmadugula@aarogya.gov.in",
    "password": "Pass@12345"
  }'
```
*Response returns `{ "token": "eyJhbGciOiJIUzI1Ni...", "user": { "role": "mo", ... } }`.*

### Step 2: Fetch Doctor Review Queue
```bash
curl -X GET "http://localhost:5000/api/v1/reviews/queue?phcId=PHC-GMADUGULA" \
  -H "Authorization: Bearer <TOKEN>"
```

### Step 3: Inspect Longitudinal Patient Timeline
```bash
curl -X GET "http://localhost:5000/api/v1/patients/<PATIENT_OBJECT_ID>/timeline" \
  -H "Authorization: Bearer <TOKEN>"
```

### Step 4: Verify Small-Cell Suppressed District Aggregates
```bash
# Log in as district admin
curl -X POST http://localhost:5000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "district.asr@aarogya.gov.in",
    "password": "Pass@12345"
  }'

# Request district summary (counts < 5 are suppressed to protect privacy)
curl -X GET "http://localhost:5000/api/v1/district/aggregates?mandal=G.%20Madugula" \
  -H "Authorization: Bearer <DISTRICT_TOKEN>"
```

### Step 5: Verify That District Admin CANNOT Access Patient Records
```bash
curl -X GET "http://localhost:5000/api/v1/patients/<PATIENT_OBJECT_ID>" \
  -H "Authorization: Bearer <DISTRICT_TOKEN>"
```
*Expected Result: `HTTP 403 Forbidden` (`INSUFFICIENT_PERMISSIONS`)*
