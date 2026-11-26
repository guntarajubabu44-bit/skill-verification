# AAROGYA DRISHTI — Clinical Pilot Roadmap & Implementation Strategy
**Target Geography:** Integrated Tribal Development Agency (ITDA) Paderu, Alluri Sitharama Raju District, Andhra Pradesh  
**Scope:** 11 Mandals (Paderu, G. Madugula, Araku Valley, Ananthagiri, Dumbriguda, Hukumpeta, Pedabayalu, Munchingiputtu, Koyyuru, Chintapalli, G.K. Veedhi)

> **MANDATORY CLINICAL NOTICE:**  
> **NOT FOR CLINICAL USE.** This roadmap details the translational research pathway for an investigational decision-support prototype. It does not constitute formal clinical trial registration or regulatory authorization.

---

## 1. Phased Pilot Implementation Matrix

```
Month: 1    2    3    4    5    6    7    8    9    10   11   12
Phase 1: [ Ethics & Governance ]
Phase 2:        [ VHW Training & Hardware Distribution ]
Phase 3:                 [ Stepped-Wedge Cluster Pilot (2 Mandals) ]
Phase 4:                                   [ District-Wide Rollout (11 Mandals) ]
```

---

## 2. Phase 1: Ethical Governance, Regulatory & Community Approvals (Months 1–3)

1. **Institutional Ethics Committee (IEC) Clearance**:
   - Submission of prospective clinical validation protocol under Indian Council of Medical Research (ICMR) Ethical Guidelines for Biomedical Research (2017).
   - Clear specification of AI as a **software as a medical device (SaMD) investigational decision support aid** without autonomy.
2. **Tribal Community & Gram Sabha Engagement**:
   - Presentation to ITDA Project Officer and local tribal Gram Sabhas in Paderu and G. Madugula.
   - Translation and cultural validation of informed consent templates into conversational tribal Telugu dialects and Adivasi idioms.
3. **DPDP Act 2023 Compliance Review**:
   - Execution of Data Protection Impact Assessment (DPIA).
   - Deployment of purpose-limited patient data retention policies and break-glass logging.

---

## 3. Phase 2: Community Health Worker (ASHA/VHW) Training (Months 3–5)

1. **Standardized Intraoral Clinical Photography Training**:
   - Hands-on workshops for 200 Village Health Workers (ASHAs and ANMs).
   - Training on illumination technique, saliva management with sterile gauze, retraction of buccal mucosa, and interpreting Sharp image quality feedback (blur, darkness, glare).
2. **Offline-First Synchronization Drills**:
   - Rehearsal of multi-day offline screening in remote hamlets followed by automatic batch sync upon returning to PHC Wi-Fi zones.
3. **Bilingual Patient Counseling**:
   - Empathetic Telugu counseling scripts focusing on tobacco cessation and de-stigmatizing oral cancer screening.

---

## 4. Phase 3: Stepped-Wedge Cluster Pilot (Months 5–8)

- **Pilot Cluster Nodes**:
  - **Cluster A**: PHC G. Madugula (High tobacco-chewing prevalence, remote hamlets like Nurmati).
  - **Cluster B**: PHC Araku Valley (Semi-urban tribal hub).
  - **Tertiary Referral Partner**: Department of Head & Neck Surgical Oncology, King George Hospital (KGH) Visakhapatnam.
- **Controlled Clinical Workflow**:
  - Every patient with an abnormal finding receives both standard manual visual inspection by the PHC Medical Officer and AI-assisted triage.
  - Telemedicine video triage sessions scheduled twice weekly between PHC doctors and KGH oncologists.
  - Incisional punch biopsies performed at KGH with dedicated Tribal Navigator accompaniment.

---

## 5. Phase 4: District-Wide Scaling & Evaluation KPIs (Months 8–12)

Expansion across all 11 mandals of ITDA Paderu serving an estimated tribal population of 600,000+.

### Key Performance Indicators (KPIs) & Target Endpoints:

| Metric / KPI | Current Baseline (Pre-Platform) | Target with AAROGYA DRISHTI | Measurement Mechanism |
| :--- | :--- | :--- | :--- |
| **Early Detection Rate (OPMD / Stage I-II)** | $< 18\%$ (Mostly Stage III/IV presentation) | **$> 65\%$** of all confirmed lesions | Pathology-verified Clinical Conclusion records |
| **Screen-to-Review Turnaround Time** | $21 - 45\text{ days}$ | **$< 48\text{ hours}$** | AuditLog timestamps (`Screening` $\rightarrow$ `ClinicalReview`) |
| **Review-to-Biopsy Turnaround Time** | $> 60\text{ days}$ | **$< 14\text{ days}$** | Investigation `stageTimestamps` (`advised` $\rightarrow$ `performed`) |
| **Loss-to-Follow-Up (Referral Dropout)** | $> 70\%$ drop out before hospital | **$< 15\%$** | Patient Navigator tracking & transport linkage vouchers |
| **Image Rejection Rate (Blur/Darkness)** | $35 - 45\%$ unusable photos | **$< 5\%$** | In-memory Sharp pre-inference quality gate |
| **Telemedicine Slot Utilization** | $< 10\%$ in tribal PHCs | **$> 85\%$** | Atomic slot booking engine & attendance logs |
