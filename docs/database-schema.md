# AAROGYA DRISHTI — Database Schema & Data Dictionary
**Platform:** MongoDB 7.0+ (Mongoose ODM)  
**Security Standard:** DPDP Act 2023 & ISO 27799 Compliant  
**Encryption:** Field-Level AES-256-GCM + SHA-256 Cryptographic Hash Chaining

> **MANDATORY NOTICE:**  
> **NOT FOR CLINICAL USE.** All data models described herein belong to an investigational decision-support research prototype. All patient records, pathology references, and diagnostic conclusions are **synthetic demo artifacts**.

---

## 1. Schema Entity Relationship Architecture

```mermaid
erDiagram
    PATIENT ||--o{ CONSENT : "grants"
    PATIENT ||--o{ SCREENING : "undergoes"
    PATIENT ||--o{ REFERRAL : "receives"
    PATIENT ||--o{ INVESTIGATION : "assigned"
    PATIENT ||--o{ CLINICAL_CONCLUSION : "diagnosed"
    PATIENT ||--o{ TREATMENT_LINKAGE : "linked_to"
    PATIENT ||--o{ FOLLOW_UP_TASK : "tracked_by"

    SCREENING ||--o{ IMAGE_META : "contains"
    SCREENING ||--o| AI_RESULT : "generates"
    SCREENING ||--o{ CLINICAL_REVIEW : "reviewed_by"
    
    CLINICAL_REVIEW ||--o| REFERRAL : "initiates"
    REFERRAL ||--o| APPOINTMENT : "schedules"
    APPOINTMENT ||--o| CONSULTATION_OUTCOME : "produces"
    
    INVESTIGATION ||--o| CLINICAL_CONCLUSION : "verifies"
    CLINICAL_CONCLUSION ||--o| TREATMENT_LINKAGE : "guides"
    
    USER ||--o{ SCREENING : "captures (VHW)"
    USER ||--o{ CLINICAL_REVIEW : "signs (MO)"
    USER ||--o{ APPOINTMENT : "consults (Specialist)"
    USER ||--o{ FOLLOW_UP_TASK : "executes (Navigator)"
```

---

## 2. Core Collections & Field Dictionaries

### 2.1. `users` (User Authentication & RBAC)
Stores system accounts across all 8 operational roles.
- `_id`: `ObjectId` (Primary Key)
- `email`: `String` (Unique, Lowercase, Indexed)
- `passwordHash`: `String` (Bcrypt, Salt Rounds: 10, Select: false)
- `name`: `String` (Encrypted at rest if PII)
- `role`: `String` [Enum: `vhw`, `mo`, `specialist`, `patient`, `hospital_admin`, `diagnostic_staff`, `navigator`, `district_admin`] (Indexed)
- `phone`: `String` (Encrypted)
- `phoneHash`: `String` (SHA-256 Deterministic Hash, Indexed)
- `assignedPhcId`: `String` (e.g., `PHC-GMADUGULA`, Indexed)
- `assignedFacilityId`: `ObjectId` (Ref: `Facility`)
- `mfa`:
  - `enabled`: `Boolean` (Default: false)
  - `secret`: `String` (Encrypted, Select: false)
  - `backupCodes`: `Array<String>` (Hashed, Select: false)
- `status`: `String` [Enum: `active`, `suspended`, `pending_approval`]
- `lastLoginAt`: `Date`
- `timestamps`: `createdAt`, `updatedAt`

---

### 2.2. `patients` (Patient Registry)
Master demographic and exposure record for rural tribal citizens.
- `_id`: `ObjectId` (Primary Key)
- `patientCode`: `String` (Unique Identifier, e.g., `AD-GMD-00461`, Indexed)
- `name`: `String` (Field-Level Encrypted AES-256-GCM)
- `approxAgeYears`: `Number` (Indexed)
- `sex`: `String` [Enum: `male`, `female`, `other`]
- `phone`: `String` (Field-Level Encrypted AES-256-GCM)
- `phoneHash`: `String` (SHA-256 Deterministic Salted Hash, Unique Index)
- `address`:
  - `state`: `String` (Default: 'Andhra Pradesh')
  - `district`: `String` (Default: 'Alluri Sitharama Raju')
  - `mandal`: `String` (e.g., 'G. Madugula', Indexed)
  - `village`: `String` (e.g., 'Nurmati', Indexed)
  - `habitation`: `String`
- `exposures`: `Array` of Objects:
  - `type`: `String` [Enum: `chewing_tobacco`, `smoking_beedi`, `reverse_smoking_chutta`, `areca_nut`, `alcohol`, `other`]
  - `durationYears`: `Number`
  - `frequencyPerDay`: `Number`
  - `current`: `Boolean`
- `symptoms`: `Array` of Objects:
  - `type`: `String` [Enum: `white_patch`, `red_patch`, `non_healing_ulcer`, `growth_mass`, `difficulty_swallowing`, `restricted_mouth_opening`, `pain`, `other`]
  - `site`: `String` (e.g., 'left buccal mucosa')
  - `durationDays`: `Number`
- `registeredBy`: `ObjectId` (Ref: `User`, Indexed)
- `version`: `Number` (Optimistic concurrency control)
- `timestamps`: `createdAt`, `updatedAt`

---

### 2.3. `consents` (Bilingual Informed Consent)
Purpose-bound verifiable consent under Section 6 of DPDP Act 2023.
- `_id`: `ObjectId` (Primary Key)
- `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
- `purpose`: `String` [Enum: `examination`, `imaging`, `ai_analysis`, `telemedicine`, `data_linkage`] (Indexed)
- `scope`: `String`
- `status`: `String` [Enum: `granted`, `revoked`, `expired`]
- `method`: `String` [Enum: `written_paper`, `digital_signature`, `verbal_witnessed`]
- `language`: `String` [Enum: `te`, `en`]
- `grantedAt`: `Date`
- `capturedBy`: `ObjectId` (Ref: `User`)
- `witnessName`: `String`
- `signatureOrThumbprintRef`: `String`
- `version`: `Number`

---

### 2.4. `screenings` (VHW Screening Event)
Clinical encounter captured by community health workers.
- `_id`: `ObjectId` (Primary Key)
- `screeningId`: `String` (Unique, e.g., `SCR-GMD-00461`, Indexed)
- `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
- `capturedBy`: `ObjectId` (Ref: `User`, Indexed)
- `phcId`: `String` (Indexed)
- `status`: `String` [Enum: `draft`, `submitted`, `recapture_requested`, `reviewed`, `referred`, `completed`] (Indexed)
- `riskLevel`: `String` [Enum: `low`, `moderate`, `high`, `urgent`]
- `notes`: `String`
- `offlineSyncId`: `String` (Indexed for idempotent sync replay)
- `timestamps`: `createdAt`, `updatedAt`

---

### 2.5. `image_metas` (Intraoral Clinical Photography)
Media records evaluated by the Sharp image quality gate.
- `_id`: `ObjectId` (Primary Key)
- `screeningId`: `ObjectId` (Ref: `Screening`, Indexed)
- `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
- `siteTag`: `String` [Enum: `cheek`, `tongue`, `lip`, `palate`, `floor_of_mouth`, `gums`]
- `storageKey`: `String` (Encrypted disk path)
- `fileMime`: `String` ('image/jpeg', 'image/png')
- `fileSizeBytes`: `Number`
- `sha256`: `String` (Cryptographic file checksum)
- `qualityAssessment`:
  - `blurScore`: `Number` (Laplacian variance, threshold >= 100)
  - `isBlurry`: `Boolean`
  - `meanLuminance`: `Number` (Standard range 40 - 220)
  - `isDark`: `Boolean`
  - `glareRatio`: `Number` (Threshold < 0.15)
  - `hasGlare`: `Boolean`
  - `verdict`: `String` [Enum: `pass`, `fail`, `warning`]
- `uploadedBy`: `ObjectId` (Ref: `User`)
- `timestamps`: `createdAt`, `updatedAt`

---

### 2.6. `ai_results` (AI Decision Support Inference)
Machine-generated advisory predictions. Decoupled from clinical diagnoses.
- `_id`: `ObjectId` (Primary Key)
- `screeningId`: `ObjectId` (Ref: `Screening`, Unique Index)
- `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
- `modelVersion`: `String` (e.g., 'aarogya-vision-mobilenetv3-v1.4')
- `inferenceLatencyMs`: `Number`
- `prediction`:
  - `suspicionScore`: `Number` (0.0 to 1.0)
  - `riskCategory`: `String` [Enum: `normal`, `low_risk`, `moderate_suspicion`, `high_suspicion`]
  - `detectedLesionType`: `String` [Enum: `leukoplakia`, `erythroplakia`, `oral_submucous_fibrosis`, `lichen_planus`, `ulcer`, `suspicious_mass`]
  - `anatomicalSite`: `String`
  - `boundingBoxes`: `Array` of Coordinates `[ymin, xmin, ymax, xmax]`
- `bannedPhrasesChecked`: `Boolean` (Verified absence of "diagnosed cancer" / "malignancy confirmed")
- `disclaimer`: `String` (Mandatory: 'INVESTIGATIONAL USE ONLY. NOT FOR CLINICAL DIAGNOSIS.')
- `timestamps`: `createdAt`

---

### 2.7. `clinical_reviews` (PHC Doctor Review & Decision)
Primary clinical gatekeeper record signed by the assigned Medical Officer.
- `_id`: `ObjectId` (Primary Key)
- `screeningId`: `ObjectId` (Ref: `Screening`, Indexed)
- `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
- `reviewerId`: `ObjectId` (Ref: `User`, Indexed)
- `phcId`: `String` (Enforces assigned PHC jurisdiction)
- `action`: `String` [Enum: `agree`, `disagree`, `defer`, `request_recapture`, `request_info`]
- `clinicalFindings`: `String`
- `decision`: `String` [Enum: `discharge`, `routine_followup`, `phc_reexamination`, `urgent_referral`, `emergency_referral`]
- `notes`: `String`
- `signedAt`: `Date`
- `signatureHash`: `String` (SHA-256 hash of review payload + doctor key)
- `status`: `String` [Enum: `draft`, `signed`, `amended`]
- `version`: `Number` (Increments on amendments; original remains immutable)
- `previousVersionId`: `ObjectId` (Ref: `ClinicalReview`)
- `timestamps`: `createdAt`, `updatedAt`

---

### 2.8. `slots` & `appointments` (Telemedicine Booking)
Atomic specialist availability and WebRTC consultation lifecycle.
- **`slots` Collection:**
  - `_id`: `ObjectId`
  - `specialistId`: `ObjectId` (Ref: `User`, Indexed)
  - `facilityId`: `ObjectId` (Ref: `Facility`)
  - `scheduledStart`: `Date` (Indexed)
  - `scheduledEnd`: `Date`
  - `status`: `String` [Enum: `available`, `booked`, `cancelled`, `blocked`]
  - `appointmentId`: `ObjectId` (Ref: `Appointment`)
  - **Unique Compound Index:** `{ specialistId: 1, scheduledStart: 1 }`
- **`appointments` Collection:**
  - `_id`: `ObjectId`
  - `appointmentCode`: `String` (Unique, e.g., `APT-GMD-00461`)
  - `referralId`: `ObjectId` (Ref: `Referral`, Indexed)
  - `screeningId`: `ObjectId` (Ref: `Screening`)
  - `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
  - `specialistId`: `ObjectId` (Ref: `User`, Indexed)
  - `slotId`: `ObjectId` (Ref: `Slot`, Unique Index)
  - `type`: `String` [Enum: `video`, `physical`]
  - `status`: `String` [Enum: `booked`, `attended`, `completed`, `cancelled`, `missed`]
  - `videoRoom`:
    - `roomName`: `String`
    - `isRecorded`: `Boolean` (Default: false)
  - `attendance`:
    - `outcome`: `String` [Enum: `attended`, `no_show`, `late_reschedule`]
    - `at`: `Date`
    - `recordedBy`: `ObjectId` (Ref: `User`)

---

### 2.9. `referrals` (Referral State Machine)
Governs patient escalation from PHC to tertiary oncology centres.
- `_id`: `ObjectId` (Primary Key)
- `referralCode`: `String` (Unique, e.g., `REF-GMD-2026-00461`, Indexed)
- `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
- `screeningId`: `ObjectId` (Ref: `Screening`)
- `clinicalReviewId`: `ObjectId` (Ref: `ClinicalReview`)
- `initiatingDoctorId`: `ObjectId` (Ref: `User`)
- `originatingPhc`: `String`
- `designatedHospital`: `ObjectId` (Ref: `Facility`, Indexed)
- `specialtyRequired`: `String` (e.g., 'Head & Neck Oncology')
- `priority`: `String` [Enum: `routine`, `urgent`, `emergency`] (Indexed)
- `reason`: `String`
- `status`: `String` [Enum: `created`, `accepted`, `appointment_booked`, `attended`, `assessed`, `missed`, `cancelled`] (State machine enforced)
- `statusHistory`: `Array` of Objects (`status`, `timestamp`, `updatedBy`, `notes`)
- `slaDeadline`: `Date` (Routine: 14 days, Urgent: 48h, Emergency: 12h)
- `escalationCount`: `Number` (Default: 0)

---

### 2.10. `investigations`, `clinical_conclusions` & `treatment_linkages`
Diagnostic and oncology treatment tracking module.
- **`investigations` Collection:**
  - `type`: `String` [Enum: `clinical_reexam`, `biopsy`, `histopathology`, `ct`, `mri`, `other`]
  - `status`: `String` [Enum: `advised`, `scheduled`, `performed`, `report_pending`, `report_received`, `clinician_reviewed`, `next_action`]
  - `orderedBy`: `ObjectId` (Ref: `User`)
  - `facility`: `ObjectId` (Ref: `Facility`)
  - `report`:
    - `fileStorageKey`: `String` (Encrypted storage path)
    - `summaryText`: `String`
    - `pathologyReportRef`: `String` (e.g., 'KGH-PATH-2026-0892')
    - `isSimulated`: `Boolean` (Default: true)
- **`clinical_conclusions` Collection:**
  - `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
  - `category`: `String` [Enum: `screen_positive_abnormality`, `clinical_suspicion`, `precancer`, `pathology_confirmed_malignancy`]
  - `anatomicalSite`: `String`
  - `clinicalFindings`: `String`
  - `icdCode`: `String` (e.g., 'K13.21')
  - `signedBy`: `ObjectId` (Ref: `User`, Role: mo or specialist)
  - `signedByRole`: `String`
  - `signatureHash`: `String` (Cryptographic verification)
  - `pathologyReportRef`: `String` (Mandatory if `pathology_confirmed_malignancy`)
- **`treatment_linkages` Collection:**
  - `patientId`: `ObjectId` (Ref: `Patient`, Indexed)
  - `conclusionId`: `ObjectId` (Ref: `ClinicalConclusion`)
  - `facility`: `ObjectId` (Ref: `Facility`)
  - `treatmentType`: `String` [Enum: `surgery`, `radiotherapy`, `chemotherapy`, `palliative`, `observation`]
  - `status`: `String` [Enum: `initiated`, `ongoing`, `completed`, `defaulted`, `refused`]
  - `initiationDate`: `Date`
  - `treatingOncologist`: `String`

---

### 2.11. `audit_logs` (Append-Only Cryptographic Chain)
Immutable tamper-evident ledger for all sensitive mutations and reads.
- `_id`: `ObjectId` (Primary Key)
- `userId`: `ObjectId` (Ref: `User`, Indexed)
- `role`: `String`
- `action`: `String` (e.g., 'PATIENT_CREATE', 'CLINICAL_REVIEW_SIGN', 'RECORD_READ')
- `resourceType`: `String`
- `resourceId`: `String` (Indexed)
- `beforeDiff`: `Object` (PII Redacted)
- `afterDiff`: `Object` (PII Redacted)
- `ip`: `String`
- `userAgent`: `String`
- `previousHash`: `String` (Hash of preceding record in the chain)
- `currentHash`: `String` (SHA-256 of payload + previousHash)
- `createdAt`: `Date` (Indexed)
- **Security Rule:** No update (`findByIdAndUpdate`) or delete (`deleteOne`) endpoints exist for this collection.
