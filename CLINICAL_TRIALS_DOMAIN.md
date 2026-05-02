# Clinical Trials Domain — TrialCapture Reference

*Written during Module 2 planning session — 2026-05-01*

---

## What Is a Clinical Trial

A clinical trial tests whether a drug, device, or intervention is safe and effective in humans. A pharmaceutical company (the Sponsor) designs the study, recruits clinical sites to enroll patients, collects structured data at each visit, and submits that data to regulators (FDA, EMA) for drug approval.

---

## Key Roles

| Role | Who They Are | Analogy (FHIR/Healthcare IT) |
|------|-------------|-------------------------------|
| **Sponsor** | Pharma/biotech company funding and owning the trial | Implementation Guide author |
| **CRO** | Contract Research Organisation — manages the trial on the sponsor's behalf | Systems integrator / implementation partner |
| **Site** | Hospital, GP practice, or community clinic that enrolls participants | FHIR server operator |
| **PI (Principal Investigator)** | Lead clinician at the site — legally responsible for data integrity | Practitioner (with accountability) |
| **Coordinator** | Site staff who actually enter the data day-to-day | Data entry operator |
| **Participant** | Patient enrolled in the trial | Patient resource |
| **Monitor** | CRO staff who review site data for accuracy (SDV) | Auditor |

---

## How a Trial Actually Runs

### 1. Protocol
The sponsor writes the study plan — the rulebook for the entire trial. It defines:
- Who can enroll (inclusion/exclusion criteria)
- What data to collect at each visit
- The visit schedule (timepoints)
- Safety stopping rules
- How adverse events are reported

Think of it as the StructureDefinition / Implementation Guide that defines what data must be collected and when.

### 2. Visit Schedule
Participants attend at defined timepoints. A typical schedule:

```
Screening → Baseline (Day 1) → Week 4 → Week 8 → Week 12 → End of Study → Follow-up
```

Each visit has a specific set of data collection requirements defined in the protocol.

### 3. CRF (Case Report Form)
The structured form used to record visit data. Historically paper; now electronic (eCRF). Equivalent to a FHIR Questionnaire but with regulatory requirements around who can fill it, when, and how corrections must be handled.

### 4. EDC (Electronic Data Capture)
The system that holds the eCRFs. Examples: Medidata Rave, Oracle InForm, REDCap. These are proprietary, expensive, and siloed. Equivalent to a FHIR server but closed and non-interoperable.

### 5. Data Flow (Traditional)
```
Participant attends visit
        ↓
Clinician observes / examines
        ↓
Source data recorded (paper notes, lab printouts, nurse charts)
        ↓
Data entered into EDC (eCRF) by site coordinator
        ↓
Monitor performs SDV (checks EDC against source data)
        ↓
Queries raised for discrepancies → site corrects → new version logged
        ↓
Sponsor aggregates data across all sites
        ↓
Statistical analysis → Regulatory submission (FDA/EMA)
```

---

## The Regulatory Layer

### GCP — Good Clinical Practice (ICH E6)
The global standard for conducting clinical trials. Core principle:

> *"All clinical trial information should be recorded, handled, and stored in a way that allows its accurate reporting, interpretation, and verification."*

GCP applies to every site, every data point, every correction.

### FDA 21 CFR Part 11
The US regulation governing electronic records in clinical trials. Key requirements:

| Requirement | What it means | openEHR equivalent |
|-------------|--------------|-------------------|
| **Audit trail** | Every change logged: who, what was changed, what it changed to, when | Composition versioning + Contribution API |
| **No deletion** | Data cannot be deleted — only superseded with a correction + reason | EHRbase logical delete (marks as deleted, keeps history) |
| **Attribution** | Every record attributed to the person who entered/changed it | Contribution API (committer identity) |
| **Integrity** | Data must not be alterable without detection | Immutable version history in EHRbase |

### SDV — Source Data Verification
A monitor visits the site (or does remote SDV) and compares what's in the EDC against the original source document (nurse note, lab report). If there's a discrepancy:

```
Monitor raises Query → Site reviews → Coordinator corrects the EDC entry
→ System creates a new version with: corrected value + reason for change + timestamp + who changed it
```

This entire SDV/correction workflow is exactly what openEHR's `PUT /composition` does — creating v2, v3, etc. with full version history retained.

### AE / SAE — Adverse Events
- **AE (Adverse Event):** Any untoward medical occurrence in a participant (headache, nausea, lab abnormality)
- **SAE (Serious Adverse Event):** An AE that results in death, hospitalisation, disability, or is life-threatening
- SAEs must be reported to the sponsor within 24 hours — this is a hard regulatory requirement
- Every AE/SAE recorded is a Composition in TrialCapture — timestamped and versioned

---

## Decentralized Clinical Trials (DCT)

### The Traditional Problem
Participants must travel to hospital sites for every visit. This:
- Limits trials to patients near major hospitals
- Excludes elderly, rural, and less mobile patients
- Slows enrollment
- Increases cost

### The DCT Model
Participants stay home. Data collected via three legs:

```
┌─────────────────────┐    ┌─────────────────────┐    ┌─────────────────────┐
│   PATIENT (home)    │    │   SITE (clinic)      │    │   SPONSOR (central) │
│                     │    │                     │    │                     │
│ • ePRO app          │    │ • In-person visits  │    │ • Monitoring        │
│ • Wearables         │    │ • Physical exam     │    │ • Safety review     │
│ • eConsent          │    │ • Blood draws       │    │ • AQL queries       │
│ • Telehealth        │    │ • Adverse events    │    │ • Reporting         │
└─────────────────────┘    └─────────────────────┘    └─────────────────────┘
                                      ↑
                             TrialCapture covers
                                  this leg
```

**TrialCapture addresses the site leg only** — the in-person clinic assessments. ePRO (patient home reporting) and sponsor monitoring (Module 4 AQL dashboard) are separate components.

### The DCT Gap TrialCapture Fills
Community GP practices and smaller clinics want to participate in DCTs but cannot afford enterprise EDC systems (Medidata Rave costs £50k+ per study). They currently use paper CRFs and manual data entry into sponsor-provided spreadsheets. Data quality is poor, audit trails are nonexistent, and participation rate for community sites is low.

TrialCapture = affordable, GCP-compliant, interoperable site data collection tool for community sites in DCTs.

---

## The Silo Problem and Architecture Decision

### The Problem
If each site runs its own local EHRbase, data sits in silos. The sponsor cannot monitor in real time, and data must be manually exported and transformed before it is usable.

### Solution: Centralized EHRbase Architecture

```
                    ┌──────────────────────────────────────┐
                    │                                      │
Site A (London)  ──→│   Central EHRbase                    │
Site B (Manchester)→│   (hosted by Sponsor / CRO / SaaS)  │←── Sponsor AQL queries
Site C (Bristol) ──→│                                      │←── Module 4 Dashboard
                    │   All participants, all sites        │←── Safety monitoring
                    │   One queryable CDR                  │
                    └──────────────────────────────────────┘
                              ↑
                    TrialCapture UI at each site
                    pushes data to this shared CDR
```

**Key implications:**
- TrialCapture is a front-end pointing to a **shared central EHRbase** — not a local one
- In development: local Docker EHRbase represents the central CDR
- In production: cloud-deployed EHRbase (AWS/Azure), sites connect over HTTPS with auth
- Sponsor sees all participant data in real time via AQL the moment site enters it
- No manual export step — data is live and queryable

### CDISC — The Regulatory Export Standard
When regulators require data submission, the format is CDISC:
- **CDISC ODM (Operational Data Model)** — XML format for transferring clinical trial data
- **CDISC SDTM** — how data is organised for FDA submission datasets
- Because TrialCapture stores data as structured openEHR Compositions, the transformation to CDISC ODM is deterministic — same template = same mapping every time
- This is a key commercial advantage over proprietary site tools with custom exports

---

## How This Connects Across Modules

| Module | Component | Relationship to TrialCapture |
|--------|-----------|------------------------------|
| **2 — TrialCapture** | Site encounter recorder | Writes participant data to central EHRbase |
| **4 — AQL Dashboard** | Sponsor monitoring view | Queries the same central EHRbase across all participants/sites |
| **5 — Practitioner App** | Full trial management | Ties site, monitoring, and participant management into one platform |

Module 2 builds the foundation. Modules 4 and 5 make the data valuable at scale.

---

## Key Terminology Quick Reference

| Term | Meaning |
|------|---------|
| Protocol | Study plan — what data to collect, when, from whom |
| Visit | Scheduled timepoint (Screening, Baseline, Week 4, etc.) |
| CRF / eCRF | Structured form for visit data collection |
| EDC | Electronic Data Capture system holding the eCRFs |
| Source data | Original clinical record — what the nurse/clinician actually recorded |
| SDV | Source Data Verification — monitor checks EDC matches source data |
| Query | Discrepancy flag raised by monitor, requires site response/correction |
| AE | Adverse Event — any untoward medical occurrence in a participant |
| SAE | Serious Adverse Event — death, hospitalisation, life-threatening AE |
| GCP | Good Clinical Practice — global standard for trial conduct (ICH E6) |
| 21 CFR Part 11 | FDA regulation for electronic records and audit trails |
| Sponsor | Pharma/biotech company running and owning the trial |
| CRO | Contract Research Organisation — manages trial on sponsor's behalf |
| PI | Principal Investigator — responsible clinician at the site |
| DCT | Decentralized Clinical Trial — participants attend local clinics or home |
| ePRO | Electronic Patient-Reported Outcomes — patient self-reports from home |
| CDISC ODM | XML standard for clinical trial data exchange with regulators |
| CDISC SDTM | Standard data structure for FDA/EMA submission datasets |
| Randomisation | Process of assigning participants to treatment arms (not in TrialCapture scope) |
| Blinding | Hiding treatment assignment from participant/clinician (not in scope) |
