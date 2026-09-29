# JEEVRAKSHA — VETERINARIAN + PARAVETERINARY + LABORATORY
## SOURCE OF TRUTH AUDIT REPORT

**Date:** 2026-09-28  
**Scope:** Complete cross-role inspection of Veterinarian, Paraveterinary Worker, and Laboratory Officer workflows across Web (`frontend/`), Mobile (`mobile/`), Backend (`backend/`), and MongoDB Database.

---

### EXECUTIVE SUMMARY

JeevRaksha has an existing, highly sophisticated clinical, diagnostic, and epidemiological engine (`backend/src/routes/v2Routes.js`, `treatmentService.js`, `sampleService.js`, `caseService.js`, `riskService.js`, `foodSafetyService.js`). 

On **Web (`frontend/`)**:
- All three roles have dedicated, extensive interfaces connected to the backend via `intelligenceService.js` and `vetDataService.js`.
- Cross-role handoffs exist: Farmer health report → Vet case review → Lab sample referral / Para assignment → Lab custody & result / Para field visit & sample collection → Vet treatment & AMU/MRL evaluation.

On **Mobile (`mobile/`)**:
- Farmer and Dealer roles have complete, dedicated multi-screen workspaces (`mobile/src/screens/farmer/`, `mobile/src/screens/dealer/`).
- However, **Veterinarian, Paraveterinary Worker, and Laboratory Officer have NO dedicated screens**.
- In `mobile/App.js`, they currently fall back to the generic `Dashboard` and `Collection` action panel (`ActionPanel.js`).
- This creates massive gaps on mobile: lack of dedicated clinical workflows, inability to view telemetry, lack of interactive MRL countdowns, absence of proper lab custody transitions (`RECEIVE` -> `START_TESTING` -> `RECORD_RESULT`), and lack of direct case assignment/escalation.

---

### PART 1: VETERINARIAN AUDIT

#### 1.1 Web Status
- **Dashboard (`VeterinarianDashboard.jsx`):** Working. 6 real KPI cards (Active Cases, Urgent Cases, Under Treatment, Pending Diagnosis, Lab Pending, Follow-ups Due). Priority triage queue.
- **Cases (`VetHealthCases.jsx`):** Working. Case list, filtering by status/priority, animal details, telemetry display, ML disease risk evaluation (`POST /api/v2/risk/evaluate`).
- **Diagnosis & Treatment (`VetDiagnosisTreatment.jsx`):** Working. Records treatment via `POST /api/v2/cases/:caseId/treatments`. Triggers AMU and MRL models.
- **AMU / MRL Assessment (`VetAmuAssessment.jsx`):** Working. Surveillance of antimicrobial usage, withdrawal period countdown, milk & meat withholding status.
- **Laboratory Samples (`VetLaboratorySamples.jsx`):** Working. Sample referral ledger, status tracking, view lab results.
- **Follow-ups (`VetFollowups.jsx`):** Working. Scheduled visits, outcome tracking.
- **Disease Surveillance (`VetDiseaseSurveillance.jsx`):** Working. Syndromic analysis and area alerts.

#### 1.2 Mobile Status: CRITICAL GAPS
- **Current State:** Generic fallback to `Dashboard` and `Collection` with `ActionPanel.js`.
- **Gaps:**
  - ❌ Missing dedicated `VetDashboardScreen`: No clickable 6-KPI strip, no active case cards, no quick navigation.
  - ❌ Missing dedicated `VetCasesScreen`: Case cards lack expandable clinical observation dossier, species tag, farmer details, ML risk trigger button, and status transition selector.
  - ❌ Missing dedicated `VetDiagnosisTreatmentScreen`: While `ActionPanel.js` has rudimentary fields, it lacks withdrawal countdown display, dose calculator, route pickers, and food-safety withholding indicators.
  - ❌ Missing dedicated `VetLabReferralScreen`: No dedicated screen to view referred samples and inspect completed lab test results.
  - ❌ Missing dedicated `VetAmuMrlScreen`: No mobile view for the AMU assessment and MRL countdown timers.
  - ❌ Missing dedicated `VetFollowupsScreen`: No dedicated screen for scheduled clinical follow-ups.

---

### PART 2: PARAVETERINARY WORKER AUDIT

#### 2.1 Web Status
- **Dashboard (`ParaveterinaryDashboard.jsx`):** Working. KPI cards for assigned cases, pending visits, vaccinations, sample collections.
- **Assigned Cases (`AssignedCases.jsx`):** Working. Real-time case queue, priority badges, modal actions (Start Visit, Health Assessment, Collect Sample, Escalate to Vet, Mark Completed).
- **Field Visits (`FieldVisits.jsx`):** Working. GPS/village visits, clinical observations.
- **Sample Collection (`SampleCollection.jsx`):** Working. Collects diagnostic samples via `POST /api/v2/cases/:caseId/samples`, records custody event `COLLECTED`, assigns destination lab.
- **Vaccination Activities (`VaccinationActivities.jsx`):** Working. Field vaccination execution.
- **Follow-ups (`Followups.jsx`):** Working. Post-treatment re-checks.

#### 2.2 Mobile Status: CRITICAL GAPS
- **Current State:** Generic fallback to `Dashboard` and `Collection` with `ActionPanel.js`.
- **Gaps:**
  - ❌ Missing dedicated `ParaDashboardScreen`: No field-optimized summary cards (Assigned Cases, Urgent Cases, Pending Samples, Follow-ups).
  - ❌ Missing dedicated `ParaCasesScreen`: Cannot directly accept (`PUT /api/paraveterinary/cases/:caseId/accept`), review farmer/animal location, or escalate (`PATCH /api/v2/cases/:caseId/status`).
  - ❌ Missing dedicated `ParaSampleCollectionScreen`: Field collection requires entering sample type, collection tube, preservation, and auto-linking to the canonical case.
  - ❌ Missing dedicated `ParaFieldVisitScreen`: Field observations, vital signs (temp, pulse, respiration), and procedure notes.
  - ❌ Missing dedicated `ParaVaccinationScreen`: Field batch vaccination ledger.

---

### PART 3: LABORATORY OFFICER AUDIT

#### 3.1 Web Status
- **Dashboard (`LaboratoryDashboard.jsx`):** Working. Real KPI metrics (Total Samples, Received, Under Testing, Completed/Reported, Urgent).
- **Sample Management (`SampleManagement.jsx`):** Working. In-transit sample intake, barcode SVG inspection, custody transition (`RECEIVE`, `START_TESTING`, `REJECT`).
- **Sample Testing (`SampleTesting.jsx`):** Working. Active testing workbench.
- **Results & Reports (`TestResultsReports.jsx`):** Working. Publishes verified laboratory findings (`POSITIVE`, `NEGATIVE`, `INCONCLUSIVE`) via `POST /api/v2/samples/:sampleId/results`.
- **Sample Tracking (`SampleTracking.jsx`):** Working. Full custody chain of custody ledger.

#### 3.2 Mobile Status: CRITICAL GAPS
- **Current State:** Generic fallback to `Dashboard` and `Collection`.
- **Gaps:**
  - ❌ Missing dedicated `LabDashboardScreen`: No laboratory KPI overview.
  - ❌ Missing dedicated `LabSamplesScreen`: Cannot advance custody (`RECEIVE` -> `START_TESTING` -> `REJECT`) directly from a mobile specimen inbox.
  - ❌ Missing dedicated `LabTestingScreen`: Cannot enter diagnostic test parameters, method, findings, and result.
  - ❌ Missing dedicated `LabResultsScreen`: Cannot browse published reports or verify that the result reached the canonical case.

---

### PART 4: CROSS-ROLE WORKFLOW CONTINUITY

The system requires an unbroken 6-stage lifecycle across the same canonical identifiers (`caseId`, `animalId`, `sampleId`, `treatmentId`):

1. **Farmer creates health report:**  
   `POST /api/health/reports` -> Generates `caseId` (e.g. `CASE-XXXXXX`) and links `animalId`.
2. **Veterinarian reviews case & requests lab test:**  
   `GET /api/v2/cases` -> Selects case -> Diagnoses or requests lab investigation.  
   If sample requested: `POST /api/v2/cases/:caseId/samples` -> Generates `sampleId` (e.g. `SMP-XXXXXX`).
3. **Paraveterinary worker collects & dispatches sample:**  
   `PATCH /api/v2/samples/:sampleId/custody` -> Action: `IN_TRANSIT`.
4. **Laboratory officer receives & tests sample:**  
   `PATCH /api/v2/samples/:sampleId/custody` -> Action: `RECEIVE` (Status: `RECEIVED`).  
   `PATCH /api/v2/samples/:sampleId/custody` -> Action: `START_TESTING` (Status: `PROCESSING`).  
   `POST /api/v2/samples/:sampleId/results` -> Publishes result (`POSITIVE`/`NEGATIVE`/`INCONCLUSIVE`).
5. **Veterinarian reviews lab result & prescribes treatment:**  
   `GET /api/v2/lab-results?caseId=...` -> Reviews finding.  
   `POST /api/v2/cases/:caseId/treatments` -> Generates `treatmentId` and computes AMU/MRL withdrawal.
6. **Paraveterinary executes treatment / follow-up in the field:**  
   `POST /api/v2/cases/:caseId/followups` or updates status -> `RESOLVED`.

---

### PART 5: IMPLEMENTATION BLUEPRINT

To achieve 100% parity without breaking existing Farmer or Dealer roles:
1. **Create modular screen directories in `mobile/src/screens/`:**
   - `mobile/src/screens/veterinarian/`
     - `VetWorkspace.js` (Bottom tabs: Dashboard, Cases, Treatments, Lab, More)
     - `VetDashboardScreen.js`
     - `VetCasesScreen.js`
     - `VetDiagnosisTreatmentScreen.js`
     - `VetLabSamplesScreen.js`
     - `VetAmuMrlScreen.js`
     - `VetFollowupsScreen.js`
   - `mobile/src/screens/paraveterinary/`
     - `ParaWorkspace.js` (Bottom tabs: Dashboard, Cases, Visits, Samples, More)
     - `ParaDashboardScreen.js`
     - `ParaCasesScreen.js`
     - `ParaFieldVisitScreen.js`
     - `ParaSampleCollectionScreen.js`
     - `ParaVaccinationScreen.js`
   - `mobile/src/screens/laboratory/`
     - `LabWorkspace.js` (Bottom tabs: Dashboard, Samples, Testing, Results, More)
     - `LabDashboardScreen.js`
     - `LabSamplesScreen.js`
     - `LabTestingScreen.js`
     - `LabResultsScreen.js`
2. **Wire into `mobile/App.js`:**
   - Under `if (user.role === ROLES.VET) return <VetWorkspace ... />`
   - Under `if (user.role === ROLES.PARA) return <ParaWorkspace ... />`
   - Under `if (user.role === ROLES.LAB) return <LabWorkspace ... />`
3. **Verify:**
   - Expo Android export (`npx expo export --platform android`)
   - Syntax validation
   - End-to-end API mapping & MongoDB persistence verification
