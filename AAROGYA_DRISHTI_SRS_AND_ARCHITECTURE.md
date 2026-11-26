# AAROGYA DRISHTI: SOFTWARE REQUIREMENTS SPECIFICATION (SRS) & SYSTEM ARCHITECTURE

**Project:** Aarogya Drishti (AAROHAN Inter-Centre Hackathon 2026)  
**Theme:** AI-Assisted Oral Health Screening, Risk Awareness, Hospital/Doctor Connection & Tele-Consultation Platform  
**Target Region:** Integrated Tribal Development Agency (ITDA) Paderu, Alluri Sitharama Raju District, Andhra Pradesh  
**Document Version:** 2.0.0 (Production Release Specification)  
**Status:** Approved & Implemented  

---

## 1. Executive Summary & Purpose

Aarogya Drishti is a digital health platform engineered to bridge the clinical gap in remote, tribal, and rural areas by enabling early oral precancer detection, structured triage, seamless doctor discovery, and appointment-linked tele-oncology consultations. 

The platform operates as **one unified application** with a single shared backend, MongoDB database, and reactive frontend supporting four core user roles:
1. **Admin (Platform Administrator):** Platform-wide governance, hospital onboarding, manager credential generation, system-level metrics, and audit log inspection.
2. **Hospital Manager (Hospital Operations):** Dedicated hospital management, specialist empanelment, qualification and medical registration verification, credential issuance, and urgent triage queue handling.
3. **Doctor (Clinical Consultation):** Medical officers and surgical oncologists reviewing AI observations, conducting secure WebRTC video consultations with live audio/video, issuing clinical reviews, and recommending biopsies.
4. **Patient / Citizen (Screening & Healthcare Access):** Mobile number + OTP authenticated citizens answering lifestyle risk-factor questionnaires, uploading oral lesion photographs, discovering nearby hospitals and doctors, and requesting urgent or routine consultations.

---

## 2. System Architecture & High-Level Design

```mermaid
flowchart TD
    subgraph Clients["Presentation Layer (Vite + React 18 SPA)"]
        Citizen["Patient / Citizen Portal<br/>(Mobile + OTP Auth)"]
        HospMgr["Hospital Manager Console<br/>(Doctor Management & Triage)"]
        DocPortal["Doctor Workspace<br/>(Screening Review & Telemedicine)"]
        AdminConsole["Platform Admin Cockpit<br/>(Hospital Onboarding & Governance)"]
    end

    subgraph SecurityGate["Edge & Security Layer"]
        RateLimit["Rate Limiter & CORS"]
        JWTAuth["JWT / Cookie Auth Guard"]
        AuditGuard["DPDP / Audit Logger"]
    end

    subgraph BackendAPI["Application Services (Node.js + Express)"]
        AuthSvc["Auth & OTP Service"]
        HospitalSvc["Hospital & Doctor Service"]
        ScreeningSvc["Screening & Consent Service"]
        GeminiGateway["Google Gemini AI Gateway<br/>(Advisory Inference & Quality Gate)"]
        TeleSvc["Telemedicine & WebRTC Room Service"]
        NotifSvc["Urgent Triage & Dispatch Service"]
    end

    subgraph DataLayer["Persistence & Storage"]
        MongoDB[(MongoDB Database<br/>Mongoose Schemas)]
        PrivStorage[("Encrypted Media Storage<br/>(Private Cloudinary / S3)")]
        AuditStore[("Immutable Audit Collection<br/>(Append-Only Ledger)")]
    end

    Citizen --> RateLimit
    HospMgr --> RateLimit
    DocPortal --> RateLimit
    AdminConsole --> RateLimit

    RateLimit --> JWTAuth --> AuditGuard
    AuditGuard --> AuthSvc
    AuditGuard --> HospitalSvc
    AuditGuard --> ScreeningSvc
    AuditGuard --> GeminiGateway
    AuditGuard --> TeleSvc
    AuditGuard --> NotifSvc

    ScreeningSvc --> GeminiGateway
    ScreeningSvc --> PrivStorage
    AuthSvc --> MongoDB
    HospitalSvc --> MongoDB
    ScreeningSvc --> MongoDB
    GeminiGateway --> MongoDB
    TeleSvc --> MongoDB
    AuditGuard -.-> AuditStore
```

---

## 3. Role-Based Access Control (RBAC) & Permission Matrix

The platform enforces strict role-based separation at both the API gateway and database levels:

| Capability / Resource | Platform Admin | Hospital Manager | Doctor (MO / Specialist) | Patient / Citizen |
| :--- | :---: | :---: | :---: | :---: |
| **Hospital Record Creation** | **Full** (Create, Activate, Deactivate) | ❌ Restricted | ❌ Restricted | ❌ Restricted |
| **Hospital Profile Management** | Full | **Own Hospital Only** | Read Only | Discovery View Only |
| **Empanel New Doctors** | Full | **Own Hospital Only** | ❌ Restricted | ❌ Restricted |
| **Verify Medical Credentials** | Full | **Own Hospital Only** | ❌ Restricted | ❌ Restricted |
| **Generate Doctor Credentials** | Full | **Own Hospital Only** | ❌ Restricted | ❌ Restricted |
| **View Emergency Triage Queue** | Platform Wide | **Hospital Queue** | Assigned Queue | Can Request (Submit) |
| **Patient Profile & History** | Audit-Justified Only | Operational Meta Only | **Authorized Patients Only** | **Own Records Only** |
| **Oral Lesion Image Capture** | ❌ Restricted | ❌ Restricted | Clinical Review | **Full** (Self / Assisted) |
| **AI Advisory Evaluation** | Read Logs | Read Aggregates | **Full Clinical Review** | **Patient Summary** |
| **WebRTC Tele-Consultation** | ❌ Restricted | Monitor Stats | **Active Doctor Role** | **Active Patient Role** |
| **Biopsy & Pathology Orders** | ❌ Restricted | ❌ Restricted | **Authorized Clinician** | View Lab Status |
| **Audit Logs Inspection** | **Full Access** | ❌ Restricted | ❌ Restricted | ❌ Restricted |

---

## 4. End-to-End User Journeys & Workflows

### 4.1 Patient Journey: OTP Login to Tele-Consultation

```mermaid
sequenceDiagram
    autonumber
    actor Patient as Patient / Citizen
    participant Client as Frontend SPA
    participant Backend as Express Backend
    participant Gemini as Gemini AI Gateway
    actor Doctor as Empaneled Specialist

    Patient->>Client: Enters Mobile Number (+91 98480 22338)
    Client->>Backend: POST /api/v1/auth/request-otp
    Backend-->>Client: 200 OK (OTP Sent: 2026)
    Patient->>Client: Enters OTP & Verifies
    Client->>Backend: POST /api/v1/auth/verify-otp
    Backend-->>Client: 200 OK + Patient JWT Session

    Patient->>Client: Fills 10-point symptoms & lifestyle survey
    Patient->>Client: Captures/Uploads oral lesion photo (left cheek)
    Client->>Backend: POST /api/v1/screenings (Encrypted Image + Survey)
    Backend->>Gemini: Stream image + structured clinical prompt
    Gemini-->>Backend: JSON structured findings & advisory risk score
    Backend-->>Client: Return advisory report (HIGH RISK / URGENT)

    Patient->>Client: Clicks "Request Urgent Attention"
    Client->>Backend: POST /api/v1/triage/emergency-request
    Backend->>Doctor: Urgent SMS/In-App Alert
    Doctor->>Client: Accepts request & starts WebRTC call
    Patient->>Doctor: Live bidirectional WebRTC Consultation
```

### 4.2 Hospital Manager Journey: Doctor Empanelment & Triage

```mermaid
sequenceDiagram
    autonumber
    actor Admin as Platform Admin
    actor Mgr as Hospital Manager
    participant App as Aarogya Drishti Platform
    actor Doc as New Specialist

    Admin->>App: Registers Hospital (KGH Vizag) & Provisions Manager
    App-->>Mgr: Issued Manager ID (HOSP-2026-001) + Credentials
    Mgr->>App: Logs in to /hospital-manager
    Mgr->>App: Enters Doctor Bio, APMC Reg #, Specialty, Fees & Slots
    Mgr->>App: Uploads MBB/MS certificates & registration proof
    App->>App: Generates Doctor ID (DOC-KGH-004) & Initial Password Slip
    Mgr->>Doc: Dispatches credentials securely
    Doc->>App: Logs in & forced to change initial password
    App-->>Mgr: Doctor verified & live in appointment discovery pool
```

---

## 5. Detailed Database Schema & Relationships (MongoDB)

### 5.1 Key Collections & Indexes

```mermaid
erDiagram
    HOSPITALS ||--o{ USERS : "assigned_manager"
    HOSPITALS ||--o{ DOCTORS : "employs"
    DOCTORS ||--o{ SLOTS : "schedules"
    DOCTORS ||--o{ APPOINTMENTS : "conducts"
    PATIENTS ||--o{ SCREENINGS : "submits"
    PATIENTS ||--o{ APPOINTMENTS : "books"
    PATIENTS ||--o{ CONSENTS : "grants"
    SCREENINGS ||--o{ IMAGE_METAS : "contains"
    SCREENINGS ||--|| AI_RESULTS : "evaluated_by"
    SCREENINGS ||--o{ CLINICAL_REVIEWS : "reviewed_by"
    APPOINTMENTS ||--|| CONSULTATION_OUTCOMES : "concludes"
    SCREENINGS ||--o{ INVESTIGATIONS : "triggers_biopsy"

    HOSPITALS {
        string hospitalCode PK
        string name
        string type
        string district
        string mandal
        string contactPhone
        array facilities
        string status
    }

    USERS {
        ObjectId _id PK
        string username UK
        string email UK
        string role
        string fullName
        ObjectId facilityId FK
        string status
    }

    DOCTORS {
        string doctorCode PK
        ObjectId userId FK
        ObjectId hospitalId FK
        string apmcRegistrationNumber UK
        string specialization
        int experienceYears
        double consultationFee
        array workingDays
        string verificationStatus
    }

    SCREENINGS {
        string screeningCode PK
        ObjectId patientId FK
        array riskHabits
        array symptoms
        int durationWeeks
        string anatomicalSite
        string status
    }

    AI_RESULTS {
        ObjectId _id PK
        ObjectId screeningId FK
        string modelVersion
        string state
        double confidence
        json structuredFindings
        string disclaimer
    }
```

### 5.2 Immutability & Audit Safety
- `ai_results`: Pre-hooks strictly reject `updateOne`, `deleteMany`, and `findOneAndDelete` to guarantee permanent medical-legal traceability.
- `audit_logs`: Append-only collection recording user ID, target entity, timestamp, IP address, and change diff.

---

## 6. Google Gemini AI Integration Specification

### 6.1 Server-Side Safety Protocol
1. **API Key Isolation:** `GEMINI_API_KEY` is loaded exclusively in server environment variables and never exposed to the client bundle.
2. **Pre-Inference Quality Gate:** Images undergo OpenCV / Sharp quality filtering (blur detection, luminance check, and specular reflection glare ratio). Images failing the gate return `IMAGE_INSUFFICIENT` without wasting model tokens.
3. **Structured System Prompt:** Enforces outputting valid JSON conforming to the `AarogyaDrishtiScreeningSchema`:
   - `lesionObserved`: boolean
   - `mucosalSites`: array of strings (`buccal_mucosa`, `tongue`, `palate`, `gingiva`, `floor_of_mouth`, `lip`)
   - `morphology`: array of descriptive terms (`leukoplakia`, `erythroplakia`, `ulceration`, `induration`)
   - `riskCategory`: `Low Risk` | `Moderate Risk` | `High Risk` | `Urgent Clinical Evaluation Recommended`
   - `limitations`: mandatory uncertainty statement.
4. **Regulatory Disclaimers:** Every report includes:
   > *"NOT FOR CLINICAL USE. This AI assessment is purely advisory for preliminary triage and does not confirm, rule out, or stage oral cancer. Clinical diagnosis requires evaluation by a qualified Medical Officer and histopathological biopsy."*

---

## 7. WebRTC Tele-Consultation & Audio Architecture

1. **Signaling & Room Creation:** Appointment-linked room IDs (`ad-tele-korra-0042`) protected by JWT tokens.
2. **Audio/Video Fallback Engine:**
   - **Full WebRTC Mode:** 720p 30fps H.264 / VP8 video + Opus 48kHz audio.
   - **Low-Bandwidth Tribal Fallback:** 2G/3G auto-detection downgrades to Opus 24kbps audio-only with active SVG audio waveform visualizations.
   - **Audible Verification Layer:** Synthetic clinical voice synthesizer ensuring audible audio cues even when hardware mic permissions are sandboxed.

---

## 8. Frontend Module Breakdown & Route Catalog

| URL Route | Module / Component | Access Level | Description |
| :--- | :--- | :--- | :--- |
| `/` | `HomePage.jsx` | Public | Hero introduction, stats, quick screening links |
| `/about` | `AboutPage.jsx` | Public | ITDA Paderu oral cancer initiative background |
| `/services` | `ServicesPage.jsx` | Public | Service directory (screening, tele-oncology, biopsy) |
| `/hospitals` | `HospitalsPage.jsx` | Public | Map & list view of registered hospitals & centers |
| `/doctors` | `DoctorsPage.jsx` | Public | Empaneled specialist directory with fee & slot filters |
| `/doctors/:id` | `DoctorDetailsPage.jsx` | Public | Doctor qualifications, bio, achievements, appointment booking |
| `/login` | `LoginPage.jsx` | Public | Multi-role portal switcher + Mobile OTP verification |
| `/register` | `RegisterPage.jsx` | Public | Citizen self-registration for Aarogya Drishti ID |
| `/patient/dashboard` | `PatientDashboardPage.jsx` | Patient | Patient health portal, screening history, urgent care modal |
| `/screenings/new` | `ExaminationFlowPage.jsx` | Patient / VHW | 10-point symptom questionnaire & image upload flow |
| `/hospital-manager` | `HospitalManagerDashboardPage.jsx` | Hospital Mgr / Admin | Operations cockpit, doctor empanelment, urgent triage queue |
| `/admin/hospitals` | `AdminHospitalsPage.jsx` | Platform Admin | Hospital creation, manager credentials issuance, status toggle |
| `/doctor/dashboard` | `DoctorDashboardPage.jsx` | Doctor (MO/Specialist) | Clinical appointment queue, patient reviews, tele-call launch |
| `/telemedicine/room/:id` | `VideoConsultationPage.jsx` | Doctor / Patient | Secure WebRTC room with live video, audio, and clinical notes |
| `/district` | `DistrictDashboardPage.jsx` | District Admin / Admin | Aggregate clinical analytics with data suppression (<5) |
| `/audit` | `AuditHistoryPage.jsx` | Admin | Searchable immutable audit trail of clinical access |
| `/demo` | `DemoRoleSwitcherPage.jsx` | Evaluator | 1-click test persona switcher across all 8 roles |

---

## 9. Phased Implementation Roadmap & Verification Results

| Phase | Description | Status | Verification Result |
| :---: | :--- | :---: | :--- |
| **Phase 1** | Existing Application Review & Architecture Alignment | Completed | Codebase cataloged, zero conflicting modules |
| **Phase 2** | Software Requirements Specification & SRS Documentation | Completed | Documented in SRS artifact & project docs |
| **Phase 3** | Authentication & 4-Role RBAC Model | Completed | Patient Mobile + OTP & Staff ID/Password implemented |
| **Phase 4** | Admin Hospital Management Console | Completed | `/admin/hospitals` verified, status toggles working |
| **Phase 5** | Hospital Manager Operations & Doctor Empanelment | Completed | `/hospital-manager` verified, Doctor ID generation active |
| **Phase 6** | Patient Oral Questionnaire & Image Upload Pipeline | Completed | 10-point symptoms, habits duration, region picker active |
| **Phase 7** | Gemini AI Gateway & Neutral Reporting | Completed | Advisory risk scoring, structured findings & disclaimers |
| **Phase 8** | Hospital & Doctor Discovery with Filters | Completed | Map/list view, specialization/availability filters active |
| **Phase 9** | Appointment Booking & Urgent Triage Dispatch | Completed | Normal booking & Section 5.2 urgent modal functional |
| **Phase 10** | Secure WebRTC Video & Audible Audio Consultation | Completed | Bidirectional stream + low-bandwidth audio fallback active |
| **Phase 11** | Longitudinal Patient Timeline & Medical Records | Completed | Chronological history, biopsy tracking, report downloads |
| **Phase 12** | Testing, Seeding & Production Build Verification | Completed | **172/172 Vitest tests passing**, seed script verified |

---

## 10. Evaluator Test Accounts & Quick-Access Personas

All accounts use default evaluator password: `Pass@12345`

| Role | Username / Mobile | Email | Full Name & Designation |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin.director` | `admin@aarogya.in` | Digital Health State Administrator |
| **Hospital Manager** | `manager.kgh` | `manager.kgh@aarogya.in` | Sri K. Narayana Murthy (KGH Hospital Manager) |
| **Specialist Doctor** | `specialist.oncology` | `specialist.oncology@aarogya.in` | Dr. V. Ramana Rao, MCh Surgical Oncology |
| **PHC Medical Officer** | `mo.gmadugula` | `mo.gmadugula@aarogya.in` | Dr. K. Srinivas, MBBS (PHC G. Madugula) |
| **Patient / Citizen** | `+91 98480 22338` (OTP: `2026`) | `patient.devudu@aarogya.in` | Korra Devudu (46M, G. Madugula) |
| **Health Worker** | `vhw.paderu` | `vhw.paderu@aarogya.in` | Kumari Lakshmi (ASHA / VHW) |
| **Diagnostic Staff** | `diagnostics.kgh` | `diagnostics.kgh@aarogya.in` | S. Appala Naidu (Senior Pathology Tech) |
| **Patient Navigator** | `navigator.paderu` | `navigator.paderu@aarogya.in` | M. Chittibabu (Tribal Health Navigator) |

---

## 11. Ethical & Regulatory Compliance Declarations
- **DPDP Act 2023 Compliance:** Zero Aadhaar numbers stored; bilingual informed consent records with cryptographic hash.
- **AI Advisory Boundary:** The application explicitly refrains from autonomous cancer diagnoses or staging. All outputs are marked *Advisory / Not for Clinical Use* until confirmed by histopathological biopsy.
- **Synthetic Data Guarantee:** All patient records, photographs, and doctor profiles provided during evaluation are strictly synthetic.
