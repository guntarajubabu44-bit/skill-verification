# AAROGYA DRISHTI — System Architecture & Workflow Specification
**AAROHAN Inter-Centre Hackathon 2026**  
**Target Region:** Integrated Tribal Development Agency (ITDA) Paderu, Alluri Sitharama Raju District, Andhra Pradesh

> **MANDATORY CLINICAL & REGULATORY NOTICE:**  
> **NOT FOR CLINICAL USE.** This platform is an investigational decision-support prototype. All clinical findings, AI scores, and patient cases are **synthetic demo records**. This software has not received regulatory clearance (CDSCO / FDA / CE-MDR) and must not be used for direct clinical diagnosis or medical treatment authorization.

---

## 1. Executive Summary & Problem Context

In the tribal Agency areas of Paderu (covering 11 mandals including G. Madugula, Araku, Munchingi Puttu, and Chintapalli), the prevalence of Oral Potentially Malignant Disorders (OPMD) and oral squamocellular carcinomas is exacerbated by widespread traditional tobacco-chewing (*khaini*, *gutkha*), reverse smoking (*chutta*), and areca-nut use. Compounding this challenge are severe geographic barriers:
- **Hilly, remote hamlets** with intermittent or non-existent 2G/3G cellular connectivity.
- **Critical shortage of oral oncologists and maxillofacial specialists** in Primary Health Centres (PHCs).
- **High drop-out and loss-to-follow-up rates** when tribal patients are advised to travel 120+ km downhill to tertiary hospitals like King George Hospital (KGH) Visakhapatnam.

AAROGYA DRISHTI addresses these systemic hurdles through an **offline-first, clinically-governed triage and navigation architecture**.

---

## 2. The 15-Step Unified Clinical Journey

```mermaid
sequenceDiagram
    autonumber
    actor VHW as Village Health Worker (ASHA/ANM)
    actor Patient as Rural Tribal Patient
    participant API as Aarogya API Gateway
    participant Sharp as Sharp Image Quality Gate
    participant AI as AI Decision Support Engine
    actor MO as PHC Medical Officer (G. Madugula)
    actor Specialist as Head & Neck Specialist (KGH)
    actor Staff as Diagnostic Staff (Biopsy Lab)
    actor Navigator as Tribal Patient Navigator

    %% Phase 1: Intake & Consent
    Patient->>VHW: Presents with oral discomfort / white patch
    VHW->>API: 1. Check duplicate via deterministic phone hash
    VHW->>API: 2. Register patient demographics, habit history, & village
    VHW->>API: 3. Capture bilingual informed consent (Telugu/English)

    %% Phase 2: Screening & Quality Gate
    VHW->>API: 4. Create screening intake record
    VHW->>API: 5. Capture intraoral clinical photo
    API->>Sharp: 6. Pre-inference quality evaluation (Laplacian blur, luminance, glare)
    Sharp-->>API: Image passes quality standards (verdict: pass)
    
    %% Phase 3: AI Advisory
    API->>AI: 7. Run inference on validated image
    AI-->>API: Non-binding advisory score & heatmap (NOT FOR CLINICAL USE)

    %% Phase 4: MO Review & Referral
    MO->>API: 8. Retrieve PHC review queue (SLA age & risk level)
    MO->>API: 9. Conduct clinical review, override/agree with AI, sign note immutably
    MO->>API: 10. Issue specialist referral (FAC-KGH-VIZAG, urgent priority)

    %% Phase 5: Specialist Telemedicine
    Specialist->>API: 11. Define availability slots & accept referral
    API->>API: 12. Atomic slot booking (no double-booking guarantee)
    Specialist->>Patient: 13. High-definition WebRTC video consult (LiveKit / Jitsi)
    Specialist->>API: 14. Record consultation outcome: Advise incisional biopsy

    %% Phase 6: Diagnostic Biopsy & Conclusion
    Specialist->>API: 15. Order biopsy investigation at KGH Pathology
    Staff->>API: 16. Upload simulated histopathology report (dysplasia confirmed)
    Specialist->>API: 17. Record clinician conclusion (category: precancer, signed)

    %% Phase 7: Treatment Linkage & Navigation
    Specialist->>API: 18. Initiate surgical excision treatment linkage
    Navigator->>API: 19. Schedule accompaniment task & arrange ITDA tribal ambulance
    Navigator->>Patient: 20. Provide bilingual counseling & escort to hospital

    %% Phase 8: Pathway Completion & District Aggregation
    Navigator->>API: 21. Document pathway closeout (treatment_completed)
    API->>API: 22. Record immutable SHA-256 hash-chained audit log
    API-->>API: 23. Publish small-cell suppressed aggregates to District Dashboard
```

---

## 3. High-Level Component & Service Architecture

```mermaid
graph TD
    subgraph Client Tier [Tribal Field & Clinical Interfaces]
        VHWApp["📱 VHW Mobile App<br/>(React Native / PWA, SQLite Offline Sync)"]
        DoctorPortal["💻 PHC & Specialist Web Portal<br/>(React, Tailwind, WebRTC)"]
        DistrictDash["📊 District Public Health Dashboard<br/>(Aggregates Only, Small-Cell Suppressed)"]
    end

    subgraph Edge & Gateway [API Security & Ingestion Layer]
        ReverseProxy["🛡️ NGINX / Cloudflare Gateway<br/>(TLS 1.3, Rate Limiting, Helmet)"]
        AuthService["🔐 Auth & RBAC Engine<br/>(JWT Access, HttpOnly Cookie Refresh, TOTP MFA)"]
        i18nEngine["🌐 Bilingual i18n Resolver<br/>(Accept-Language Header, Telugu/English Fallback)"]
    end

    subgraph Processing Tier [In-Memory & Machine Intelligence]
        QualityGate["🖼️ Sharp In-Memory Quality Gater<br/>(Blur / Darkness / Glare Detection)"]
        AIEngine["🧠 AI Decision Support Service<br/>(MobileNetV3 / EfficientNet-B0, Banned Phrases Guard)"]
        VideoSignaling["📹 LiveKit / WebRTC Signaling<br/>(Short-Lived 30-min JWT Tokens, Coturn NAT)"]
        SchedulerEngine["⏰ Automated Cron & Escalation Engine<br/>(SLA Timers, 3-Tier Escalation Ladder)"]
    end

    subgraph Persistence Tier [Data Governance & Storage]
        MongoCluster[("🍃 MongoDB Database<br/>(Patient Collections, Transactions, Versioning)")]
        FieldCrypto["🔒 AES-256-GCM Field-Level Encryption<br/>(Names, Aadhaar, Phone Hashes)"]
        PrivateStorage["🗄️ Encrypted Media Storage<br/>(Signed URL Streaming, Private Intraoral Images)"]
        AuditChain["⛓️ Append-Only Tamper-Evident Audit Log<br/>(SHA-256 Hash Chain, No Update/Delete Routes)"]
    end

    VHWApp -->|HTTPS / Offline Sync Batch| ReverseProxy
    DoctorPortal -->|HTTPS / REST / WebSocket| ReverseProxy
    DistrictDash -->|HTTPS / Aggregates Only| ReverseProxy

    ReverseProxy --> AuthService
    ReverseProxy --> i18nEngine

    i18nEngine --> QualityGate
    QualityGate -->|Quality Pass| AIEngine
    QualityGate -->|Quality Fail| ReverseProxy

    ReverseProxy --> VideoSignaling
    ReverseProxy --> SchedulerEngine

    AuthService --> MongoCluster
    QualityGate --> PrivateStorage
    AIEngine --> MongoCluster
    MongoCluster <--> FieldCrypto
    MongoCluster --> AuditChain
```

---

## 4. Key Architectural Safeguards & Hard Constraints

1. **AI Decoupled from Diagnostic Conclusion**:  
   The AI inference output is stored strictly as an `AIResult` document. It possesses **zero write permissions** on `ClinicalReview`, `Referral`, `Investigation`, or `ClinicalConclusion`. A doctor's review is mandatory.
2. **Pre-Inference Quality Gate**:  
   Images failing Sharp sharpness (Laplacian variance < 100), brightness (mean luminance < 40 or > 220), or glare checks are rejected **before** calling the neural network, saving edge compute and preventing false negatives.
3. **Double-Booking Prevention**:  
   Telemedicine slot booking employs a combined compound unique index on `(specialistId, scheduledStart)` and an atomic MongoDB read-and-update transaction.
4. **Tamper-Evident Hash-Chained Audit Trail**:  
   Every state change writes an `AuditLog` entry where `currentHash = SHA256(prevHash + timestamp + userId + action + resourceId)`. Modifying or deleting any historic audit record breaks the cryptographic chain.
5. **DPDP Act 2023 Compliance**:  
   - Direct patient phone numbers and personal identifiers are encrypted via AES-256-GCM.
   - Duplicate detection uses salted, one-way deterministic phone hashes.
   - District Administrators have no access to patient-level routes (`GET /patients/:id` yields 403 Forbidden).
   - District aggregation endpoints automatically suppress values between 1 and 4 (`< 5`) to prevent re-identification of rare tribal diseases.
