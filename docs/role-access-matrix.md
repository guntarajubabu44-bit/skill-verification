# AAROGYA DRISHTI — Role-Based Access Control (RBAC) Matrix
**Platform Version:** 1.0.0 (AAROHAN Inter-Centre Hackathon 2026)  
**Security Standard:** DPDP Act 2023 Principles of Purpose Limitation & Data Minimization

> **MANDATORY CLINICAL NOTICE:**  
> **NOT FOR CLINICAL USE.** All accounts, permissions, and roles outlined below govern an investigational research prototype. All patient records and clinical workflows represent **synthetic demo data**.

---

## 1. System Role Definitions

| Role Code | Title | Operational Scope | Geographic Scope |
| :--- | :--- | :--- | :--- |
| `vhw` | **Village Health Worker** (ASHA / ANM) | Patient intake, habit logging, intraoral clinical photo capture, offline batch sync | Assigned Village / Mandal |
| `mo` | **PHC Medical Officer** | Clinical review, AI concordance/override, referral initiation, emergency break-glass | Assigned PHC Jurisdiction |
| `specialist` | **Head & Neck Specialist** | Telemedicine consults, biopsy ordering, pathology confirmation, treatment plans | Empaneled Tertiary Hospital |
| `patient` | **Patient / Caregiver** | View own screening status, bilingual referral slip, confirm appointments | Self Only |
| `hospital_admin` | **Hospital Reception / Desk** | Facility service management, slot allocation, attendance logging | Assigned Hospital Facility |
| `diagnostic_staff` | **Pathology / Radiology Tech** | Sample logistics, histopathology report PDF upload (No diagnostic rights) | Diagnostic Laboratory |
| `navigator` | **Tribal Patient Navigator** | Patient escorting, transport logistics, counseling, closeout verification | Assigned ITDA Mandals |
| `district_admin` | **District Health Officer** | Public health KPIs, small-cell suppressed epidemiological monitoring, audit search | Entire District (Alluri Sitharama Raju) |

---

## 2. Granular Permissions & Route Access Matrix

Legend:
- **`C`**: Create
- **`R`**: Read
- **`U`**: Update
- **`D`**: Delete (Disabled for clinical & audit records)
- **`S`**: Scoped (Restricted to assigned PHC, assigned patient, or aggregate-only)
- **`-`**: Strictly Prohibited (403 Forbidden)

| API Resource / Endpoint | `vhw` | `mo` | `specialist` | `patient` | `hospital_admin` | `diagnostic_staff` | `navigator` | `district_admin` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Check Duplicate (`POST /patients/check-duplicates`)** | **C** | **C** | **C** | - | **C** | - | **C** | - |
| **Register Patient (`POST /patients`)** | **C** | **C** | - | - | **C** | - | **C** | - |
| **View Patient Details (`GET /patients/:id`)** | **R (S)** | **R (S)** | **R (S)** | **R (Self)** | **R (S)** | - | **R (S)** | **- (Blocked)** |
| **Aggregated Timeline (`GET /patients/:id/timeline`)** | **R (S)** | **R (S)** | **R (S)** | **R (Self)** | - | - | **R (S)** | **- (Blocked)** |
| **Emergency Break-Glass (`POST /patients/:id/break-glass`)** | - | **C** | - | - | - | - | - | - |
| **Informed Consent (`POST /patients/:id/consent`)** | **C** | **C** | - | - | - | - | **C** | - |
| **Create Screening (`POST /screenings`)** | **C** | **C** | - | - | - | - | - | - |
| **Upload Clinical Photos (`POST /screenings/:id/images`)** | **C** | **C** | - | - | - | - | - | - |
| **AI Inference (`POST /screenings/:id/analyze`)** | **C** | **C** | **C** | - | - | - | - | - |
| **Review Queue (`GET /reviews/queue`)** | - | **R (S)** | - | - | - | - | - | - |
| **Sign Clinical Review Note (`POST /screenings/:id/review`)** | - | **C (S)** | - | - | - | - | - | - |
| **Create Referral (`POST /screenings/:id/create-referral`)** | - | **C (S)** | **C** | - | - | - | - | - |
| **Define Availability Slots (`POST /specialist/slots`)** | - | - | **C** | - | **C** | - | - | - |
| **Book Appointment (`POST /appointments/book`)** | **C** | **C** | **C** | **C (Self)** | **C** | - | **C** | - |
| **Video Room Token (`GET /appointments/:id/video-token`)** | **R (S)** | **R (S)** | **R (S)** | **R (Self)** | - | - | - | - |
| **Consultation Outcome (`POST /specialist/consultation-outcomes`)**| - | - | **C** | - | - | - | - | - |
| **Referral Slip Data (`GET /referrals/:id/slip`)** | **R** | **R** | **R** | **R (Self)** | **R** | - | **R** | - |
| **Server-Side PDF Slip (`GET /referrals/:id/slip/pdf`)** | **R** | **R** | **R** | **R (Self)** | **R** | - | **R** | - |
| **Order Investigation (`POST /investigations`)** | - | **C** | **C** | - | - | - | - | - |
| **Upload Pathology Report (`POST /investigations/:id/report`)** | - | - | - | - | - | **C** | - | - |
| **Record Clinical Conclusion (`POST /conclusions`)** | - | **C** | **C** | - | - | **- (Blocked)** | - | - |
| **Treatment Linkage (`POST /treatments`)** | - | - | **C** | - | **C** | - | - | - |
| **Navigator Worklists (`GET /navigator/worklists`)** | - | - | - | - | - | - | **R** | - |
| **Transport Support (`POST /navigator/transport-support`)** | - | - | - | - | - | - | **C** | - |
| **Pathway Closeout (`POST /navigator/closeout`)** | - | **C** | **C** | - | - | - | **C** | - |
| **District Aggregates (`GET /district/aggregates`)** | - | - | - | - | - | - | - | **R (Suppressed)** |
| **Export Aggregates CSV/XLSX (`GET /district/export/*`)** | - | - | - | - | - | - | - | **R (Non-PII)** |
| **Search Audit Trail (`GET /audit/logs`)** | - | - | - | - | - | - | - | **R (Audit Only)**|

---

## 3. Strict Boundary Rules & Enforcement Mechanics

1. **Diagnostic Staff Boundary**:
   Diagnostic laboratory personnel (`diagnostic_staff`) possess write access to upload PDF histopathology reports and update specimen logistics (`report_pending` $\rightarrow$ `report_received`). They are **architecturally prevented** from recording a `ClinicalConclusion` or altering clinical diagnostic categories (returns `403 Forbidden`).

2. **District Administrator Privacy Guard (DPDP Act Minimization)**:
   District officials (`district_admin`) monitor district health KPIs, operational bottlenecks, and cancer registries. They have **zero read access** to identifiable patient routes (`/patients/:id` and `/patients/:id/timeline` return `403 Forbidden`). Aggregation endpoints strictly redact cells with counts $< 5$ to prevent re-identification of rural patients in small hamlets.

3. **PHC Jurisdiction & Break-Glass Protocol**:
   Medical Officers (`mo`) are scoped strictly to screenings originating from their assigned Primary Health Centre. Attempting to review or sign a note for a patient from another PHC produces `403 Forbidden`. In acute emergency scenarios, an MO may execute a Break-Glass action (`POST /patients/:id/break-glass`), which temporarily grants emergency read access while appending a high-priority, tamper-evident entry to the permanent audit ledger.
