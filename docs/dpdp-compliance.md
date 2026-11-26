# Digital Personal Data Protection (DPDP) Act 2023 Compliance Architecture

**Project:** AAROGYA DRISHTI (AAROHAN Inter-Centre Hackathon 2026)  
**Target Region:** Integrated Tribal Development Agency (ITDA) Paderu, Alluri Sitharama Raju District, Andhra Pradesh.

---

## 1. Statutory Context & Principles

The Digital Personal Data Protection Act, 2023 (DPDP Act) governs the processing of digital personal data in India. In tribal healthcare contexts where oral cancer screening involves vulnerable communities, AAROGYA DRISHTI embeds DPDP principles directly into the software architecture:

| DPDP Principle | Statutory Mandate | AAROGYA DRISHTI Technical Implementation |
|---|---|---|
| **1. Lawful & Informed Consent** | Section 6 | Bilingual (English/Telugu) consent artifacts. Verifiable timestamp, method (`written_paper`, `digital_signature`, `verbal_witnessed`), and granular withdrawal mechanism (`POST /patients/:id/consent/withdraw`). |
| **2. Purpose Limitation** | Section 5 | Data processed exclusively for early oral cancer screening, triage, telemedicine, diagnostic investigation, and clinical navigation. Secondary use/commercial processing strictly prohibited. |
| **3. Data Minimization** | Section 6(1) | Only clinically relevant exposures and oral cavity images captured. Zero-PII QR codes (contain only UUID, zero patient identity). District admins have aggregate views only. |
| **4. Storage Limitation** | Section 8(7) | Automated soft-delete with cryptographic shredding capability (`isDeleted: true`). Explicit retention periods with audit log hash preservation. |
| **5. Integrity & Confidentiality** | Section 8(5) | Field-level AES-256-GCM encryption for patient phone numbers (`phoneEnc`), SHA-256 phone hash for indexing without decryption, cryptographic audit hash chains. |
| **6. Accuracy & Principal Rights** | Section 12 | Right to access longitudinal timeline (`GET /patients/:id/timeline`), right to correction (`PUT /patients/:id`), and transparent version history (`GET /patients/:id/versions`). |
| **7. Security Safeguards & Breach Response** | Section 8(6) | Small-cell suppression ($< 5$ counts masked), signed URL HMAC expiration (15 minutes), rate limiting, role-based access control, incident logging. |

---

## 2. Technical Safeguards by Architectural Layer

### 2.1 Zero-PII Patient QR Code
- The QR code generated via `GET /api/v1/patients/:id/qr` contains **strictly** the system UUID and routing token.
- No name, phone number, Aadhaar number, village, or clinical diagnosis is ever encoded into the physical or printed QR code. If a printed slip is misplaced in a village, a stranger scanning the code obtains zero personal or medical data.

### 2.2 Field-Level Encryption & Hash Indexing
- **Sensitive Identifiers:** Phone numbers are encrypted using AES-256-GCM with a 96-bit random IV and authentication tag (`phoneEnc`).
- **Blind Indexing:** A SHA-256 cryptographic digest (`phoneHash`) is generated from normalized digits to enable fast duplicate detection during screening intake without ever decrypting the database or loading plaintext numbers into memory.

### 2.3 Strict District Role Privacy Boundary
- The `district_admin` role is an administrative monitoring role for resource allocation (biopsy supplies, oncologist slots).
- **Hard Enforcement:** The `district_admin` role is programmatically barred from all patient-level endpoints (`GET /patients/:id`, `/timeline`, `/screenings/:id`, `/images/:id`).
- Attempting to query patient-level data as a `district_admin` returns `403 Forbidden` (`DISTRICT_ROLE_NO_PATIENT_ACCESS`).

### 2.4 Small-Cell Suppression ($< 5$ Rule)
- In small tribal hamlets with populations under 100, displaying exact low counts (e.g., 1 cancer case in a named hamlet) enables cross-referencing and re-identification of patients.
- All aggregate endpoints (`GET /api/v1/district/aggregates` and `GET /api/v1/district/export`) automatically suppress counts strictly between 1 and 4 as `"< 5"`.

### 2.5 Break-Glass Auditing
- Cross-PHC emergency access by non-assigned clinicians requires an explicit "break-glass" declaration with a mandatory clinical reason.
- Every read, update, and break-glass event is logged in an append-only, SHA-256 hash-chained `AuditLog` table.

---

## 3. Data Breach Protocol & CERT-In / Data Protection Board Alignment

In accordance with DPDP Section 8(6) and CERT-In directions:
1. **Automated Anomaly Detection:** Suspicious activities (e.g. repeated unauthorized patient ID queries, hash chain mismatches) trigger high-severity alerts (`logger.error`).
2. **Hash-Chain Tamper Detection:** The audit log chain can be verified on-demand via `GET /api/v1/audit/verify-chain`. Any unauthorized record alteration or deletion immediately breaks the chain.
3. **Mandatory Notification:** On confirmed security breach, notifications are dispatched to the Data Protection Board of India (DPB) and affected individuals within 72 hours with details of affected scopes and remedial measures.
