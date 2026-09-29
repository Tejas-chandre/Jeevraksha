# JEEVRAKSHA FARMER WEB APPLICATION: COMPLETE AUDIT & MOBILE PARITY BLUEPRINT

> **DOCUMENT STATUS:** COMPLETE SOURCE-OF-TRUTH AUDIT  
> **SCOPE:** FARMER ROLE ONLY  
> **APPLICATION VERSION:** JeevRaksha 2.0  
> **DATE:** September 2026  
> **PURPOSE:** Exact implementation specification for the Farmer mobile application build.

---

## TABLE OF CONTENTS
1. [Executive Summary & Route Inventory](#1-executive-summary--farmer-route-inventory)
2. [Exact Farmer Page Count & File Status](#2-exact-farmer-page-count--file-status)
3. [Page-by-Page Feature Index](#3-page-by-page-feature-index)
4. [Deep Dive: Farmer Dashboard (`/farmer/dashboard`)](#4-farmer-dashboard-audit)
5. [Deep Dive: My Livestock & Animal Profile (`/farmer/livestock`, `/farmer/livestock/:id`)](#5-my-livestock--animal-profile-audit)
6. [Deep Dive: Report Health Issue (`/farmer/report-health-issue`)](#6-report-health-issue-audit)
7. [Deep Dive: Mortality Report (`/farmer/mortality-report`)](#7-mortality-report-audit)
8. [Deep Dive: Health & Mortality Records (`/farmer/health-records`)](#8-health-records-audit)
9. [Deep Dive: AMU Assessment (`/farmer/amu`)](#9-amu-assessment-audit)
10. [Deep Dive: MRL Food Safety & Milk Status (`/farmer/mrl`)](#10-mrl-food-safety-audit)
11. [Deep Dive: Vaccination Management (`/farmer/vaccination`)](#11-vaccination-management-audit)
12. [Deep Dive: Veterinary Assistance & SOS (`/farmer/veterinary-assistance`)](#12-veterinary-assistance-audit)
13. [Deep Dive: Profile & Settings (`/farmer/profile`)](#13-profile--settings-audit)
14. [Deep Dive: My Farm / Herd (`/farmer/farm-herd`)](#14-my-farm--herd-audit)
15. [Deep Dive: Alerts & Advisories (`/farmer/alerts`)](#15-alerts--advisories-audit)
16. [Complete Farmer API Map](#16-complete-farmer-api-map)
17. [Current Mobile Farmer Implementation Gap Analysis](#17-mobile-gap-analysis)
18. [Exact Farmer Mobile Implementation Plan](#18-exact-mobile-implementation-plan)

---

## 1. Executive Summary & Farmer Route Inventory

The JeevRaksha Farmer web application source of truth is defined in `frontend/src/routes/AppRoutes.jsx`, `frontend/src/pages/farmer/`, `frontend/src/components/farmer/`, `frontend/src/services/`, and the corresponding backend route controllers.

### A. Primary Farmer Pages (Direct Sidebar / Top-Level Navigation)
| # | Route | Component | Purpose | How User Reaches It | Visible in Nav | Opened from Other Page | RBAC Guard |
|---|-------|-----------|---------|---------------------|----------------|------------------------|------------|
| 1 | `/farmer/dashboard` | `FarmerDashboard` | Farm operational overview, summary cards, urgent alerts, health status badge, daily tip | Default login destination, Sidebar "Dashboard" | Yes (Sidebar) | Logo click, Back buttons | `allowedRoles={[ROLES.FARMER]}` |
| 2 | `/farmer/livestock` | `MyLivestock` | Livestock registry, category filtering, search, add livestock modal, manage records | Sidebar "My Livestock" | Yes (Sidebar) | Dashboard cards, Back buttons | `allowedRoles={[ROLES.FARMER]}` |
| 3 | `/farmer/report-health-issue` | `ReportHealthIssue` | 5-step structured clinical case reporting with IoT capture and evidence upload | Sidebar "Report Health Issue" | Yes (Sidebar) | Quick Actions, Dashboard, Animal Profile | `allowedRoles={[ROLES.FARMER]}` |
| 4 | `/farmer/mortality-report` | `MortalityReport` | 6-step livestock mortality reporting with sudden death toggles and evidence | Sidebar "Mortality Report" | Yes (Sidebar) | Quick Actions, Dashboard | `allowedRoles={[ROLES.FARMER]}` |
| 5 | `/farmer/health-records` | `HealthRecords` | Tabbed health & mortality records table, filter panel, CSV/PDF export, detail modal with AI intelligence | Sidebar "Health Records" | Yes (Sidebar) | Dashboard alerts, Animal profile | `allowedRoles={[ROLES.FARMER]}` |
| 6 | `/farmer/amu` | `FarmerAmu` | Read-only veterinary antimicrobial usage prescriptions and ML risk scores | Sidebar "AMU Assessment" | Yes (Sidebar) | Animal profile, Farm Herd | `allowedRoles={[ROLES.FARMER]}` |
| 7 | `/farmer/mrl` | `FarmerMrl` | Read-only Maximum Residue Limit compliance, withdrawal countdown, and milk collection safety | Sidebar "MRL / Milk Safety" | Yes (Sidebar) | Animal profile, Farm Herd | `allowedRoles={[ROLES.FARMER]}` |
| 8 | `/farmer/vaccination` | `Vaccination` | Vaccination registry, upcoming/overdue schedule, coverage stats, record modal | Sidebar "Vaccination" | Yes (Sidebar) | Dashboard "Vaccinations Due" card | `allowedRoles={[ROLES.FARMER]}` |
| 9 | `/farmer/veterinary-assistance` | `VeterinaryAssistance` | Veterinary visit request form, nearby vet selector, SOS emergency assistance, teleconsultation | Sidebar "Veterinary Assistance" | Yes (Sidebar) | Dashboard quick action, Animal Profile | `allowedRoles={[ROLES.FARMER]}` |
| 10 | `/farmer/profile` | `FarmerProfile` | Identity, farm location, account ID, tri-lingual toggle, notifications (push, email, SMS), security | Header Profile Dropdown, Sidebar User Badge | Yes (Sidebar Footer / Header) | Header icon, direct link | `allowedRoles={[ROLES.FARMER]}` |

### B. Secondary / Nested Farmer Pages (Reached via In-App Links / Actions)
| # | Route | Component | Purpose | How User Reaches It | Visible in Nav | Opened from Other Page | RBAC Guard |
|---|-------|-----------|---------|---------------------|----------------|------------------------|------------|
| 11 | `/farmer/livestock/:id` | `AnimalProfile` | Detailed single-animal / batch health profile, chronological clinical timeline, history | Click "View Profile" in MyLivestock, LivestockTable, or HealthRecords | No | Yes (From MyLivestock, HealthRecords) | `allowedRoles={[ROLES.FARMER]}` |
| 12 | `/farmer/farm-herd` | `MyFarmHerd` | Comprehensive farm facility details, herd composition, health event log, alerts | Linked from Farm Quick Actions, profile shortcuts, and deep links | No | Yes (From Dashboard, Profile, Nav links) | `allowedRoles={[ROLES.FARMER]}` |
| 13 | `/farmer/alerts` | `AlertsAdvisories` | Full alerts dashboard: outbreak warnings, nearby cases, weather advisories, risk map, history | Click "View All Alerts" on Dashboard, FarmHealthAlerts, or Notification bell | No | Yes (From Dashboard, Farm Alerts) | `allowedRoles={[ROLES.FARMER]}` |

### C. Redirect & Alias Routes
| # | Route | Target / Behavior | Purpose |
|---|-------|-------------------|---------|
| 14 | `/farmer-dashboard` | `<FarmerDashboard />` | Legacy direct route alias to `/farmer/dashboard` |
| 15 | `/farmer/alerts-advisories` | `<AlertsAdvisories />` | Alias route for `/farmer/alerts` |
| 16 | `/farmer/amu-mrl` | `<Navigate to="/farmer/amu" replace />` | Deprecated combined route redirected to dedicated AMU page |

### D. Legacy / Unrouted Files (Existing on Disk but Inactive)
The following files exist in `frontend/src/` but are **NOT** active routes:
1. `frontend/src/pages/farmer/Livestock.jsx` (2 KB legacy file superseded by `MyLivestock.jsx`)
2. `frontend/src/pages/farmer/FarmerAmuMrl.jsx` (14 KB combined page superseded by dedicated `FarmerAmu.jsx` and `FarmerMrl.jsx`)
3. `frontend/src/pages/farmer/TreatmentHistory.jsx` (3 KB superseded by `/farmer/health-records`)
4. `frontend/src/pages/farmer/VaccinationRecords.jsx` (2 KB superseded by `Vaccination.jsx`)
5. `frontend/src/pages/farmer/VeterinaryVisits.jsx` (2 KB superseded by `VeterinaryAssistance.jsx`)
6. `frontend/src/components/farmer/profile/` (17 unused files: `UserProfileCard.jsx`, `FarmInfoCard.jsx`, `EditProfileModal.jsx`, `EditFarmModal.jsx`, `ChangePasswordModal.jsx`, `LanguagePreferencesCard.jsx`, `NotificationSettingsCard.jsx`, `PrivacySecurityCard.jsx`, `AccountActivityCard.jsx`, `HelpSupportCard.jsx`, `AboutJeevrakshaCard.jsx`, `LivestockSummaryCard.jsx`, `LogoutDangerCard.jsx`, `ProfileProcessFlowCard.jsx`, `QuickEditLinksCard.jsx`, `SupportDetailModal.jsx`, `ProfileModal.css` — completely unused because `/farmer/profile` uses canonical `UnifiedProfileSettings.jsx`)
7. `frontend/src/components/farmer/TreatmentHistory.jsx` (unused component)
8. `frontend/src/components/farmer/VeterinaryVisits.jsx` (unused component)
9. `frontend/src/components/farmer/LivestockFilters.jsx` (190 bytes empty stub)

---

## 2. Exact Farmer Page Count & File Status

- **TOTAL PRIMARY FARMER PAGES:** 10
- **TOTAL SECONDARY / NESTED FARMER PAGES:** 3
- **TOTAL ACTIVE FARMER ROUTES:** 13
- **TOTAL REDIRECT / ALIAS ROUTES:** 3
- **TOTAL LEGACY / UNROUTED FARMER FILES:** 25 files (5 unrouted pages + 17 dead profile components + 3 unused farmer components)

---

## 3. Page-by-Page Feature Index

| Feature Index | Headings | Core Containers | Tables / Lists | Modals / Dialogs | Primary Actions | State & Persistence |
|---|---|---|---|---|---|---|
| **Dashboard** | Dynamic Greeting (`{greeting}, {name}`), Health Status Badge | 5 Summary Cards, Alerts List, Daily Tip Card, Header Actions | Sorted Priority Alerts (up to 4 items) | Edit Profile Modal, Notification Dropdown, Profile Popover | "View All Alerts", "View animal/case", Lang change, Logout | Local cache hydrate via `GET /data/hydrate`, real-time `jeevraksha:data-sync` |
| **My Livestock** | "My Livestock", Herd distribution stats | Category Tabs, Filter bar, Livestock Grid/Table | Livestock table (Tag, Name, Breed, Age/Count, Health, Actions) | `AddLivestockModal`, `AnimalProfileModal`, Delete confirmation dialog | "+ Add Livestock", "View Profile", "Edit Record", "Delete", Clear Filters | Cached `farmerDataService.getLivestock()`, `PUT /data/livestock`, `DELETE /data/livestock/:id` |
| **Animal Profile** | Animal Name/Tag, Species, Health Badge | 6 Summary tiles, Clinical record count tiles, Chronological timeline | Combined timeline of visits, lab samples, prescriptions, vaccinations | `ManageLivestock` (Edit & Deactivate modals) | "← Back to My Livestock", "Edit Profile", "Deactivate", "Report Issue" | `GET /animals/:id/history`, `PUT /data/livestock`, `farmerDataService` |
| **Report Health Issue** | "Report Health Issue", Step progress (1 to 5) | Step container, Step navigation bar, Draft header | Registered animals selector, symptom checkboxes, evidence preview grid | `SubmitConfirmation` modal, `ReportSuccess` screen | "Save Draft", "Next Step", "Back", "Take Photo", "Upload Evidence", "Submit" | `POST /evidence/upload` (GridFS), `POST /health/reports`, offline queue |
| **Mortality Report** | "Mortality Report", Disease surveillance badge | 6-step indicator, Question cards, Evidence preview, Disposition advice | Pre-death symptoms checkboxes, Cause selector, Animal picker | Step 5 Review confirmation, `MortalitySuccessScreen` | "Continue", "Back", "Upload carcass photo", "Submit Mortality Report" | `POST /evidence/upload`, `POST /mortality/reports`, atomic animal status update |
| **Health Records** | "Health & Mortality Records", Active tabs | Filter bar, Search input, Summary metrics | Health records table & Mortality records table with multi-select | `HealthRecordDetailModal` (with `CaseIntelligencePanel`), `AnimalProfileModal` | Filter by Species, Type, Date, Export CSV/PDF, View Details, View Profile | `GET /v2/cases/:caseId/fingerprint`, `GET /v2/risk/case/:caseId`, `farmerDataService` |
| **AMU Assessment** | "Antimicrobial Usage Prescriptions", Read-Only badge | Filter bar, Prescription cards, ML detail card | List of AMU prescription cards with dosage, duration, FSSAI status | N/A (Embedded audit view) | Animal dropdown filter, "Retry" error button | `GET /ml/amu/history`, Read-only RBAC enforced |
| **MRL / Milk Safety** | "MRL Food Safety & Milk Collection Status", Read-Only badge | Safety Status Banner (Green/Red), MRL metrics grid | Cards displaying withdrawal countdown, residue vs limit, FSSAI rule | N/A (Embedded audit view) | Animal filter, "Retry" button | `GET /ml/mrl/history`, mathematical countdown to resume date |
| **Vaccination** | "Vaccination Management", Coverage badge | 4 Summary cards, 5 Category cards, Filter card, Tables | Scheduled upcoming grid, Overdue list, Complete history table | `RecordVaccinationModal`, `VaccinationDetailModal` | "+ Record Vaccination", "Clear Filters", "View Details", "Delete Record" | `GET /vaccinations`, `POST /vaccinations`, `DELETE /vaccinations/:id` |
| **Veterinary Assistance** | "Veterinary Assistance", Support Status badge | Main Request Form, Emergency SOS Card, Requests Table | Active & historical assistance requests table | `RequestDetailModal`, `TeleConsultationModal` | "Request Assistance", "Emergency Dispatch (SOS)", "Cancel Request", "Connect" | `GET /veterinary-assistance`, `POST /veterinary-assistance`, `POST /veterinary-assistance/emergency` |
| **Profile & Settings** | "Profile & Settings", Identity Hero card | Personal card, Role card, Language card, Notification card, Security | 4 Key-value detail lists, 3 Notification checkboxes, Language select | `EditProfileModal`, Logout confirmation | "Edit Profile", "Change Language", Toggle Push/Email/SMS, "Sign Out" | `PUT /auth/profile`, `POST /auth/profile/photo`, `GET /auth/profile/photo` |
| **My Farm / Herd** | "My Farm / Herd", Farm Overview badge | Farm info card, Herd breakdown, Health stats, Events log, Alerts | Recent health events list, Herd count by species, Alerts list | Farm edit modal | "Complete Farm Profile", "Edit Farm", Quick action navigation buttons | `GET /data/farm`, `PUT /data/farm/single`, `farmerDataService.saveFarm` |
| **Alerts & Advisories** | "Alerts & Advisories", Monitoring Active badge | 4 Summary cards, Filter bar, Map card, Process flow card | Priority alerts grid, Disease alerts table, Alert history table | `AlertDetailModal`, Alert preferences card | "Mark as Read", "Contact Vet", Filter by severity/type, "Clear Filters" | `GET /notifications`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all` |

---

## 4. Farmer Dashboard Audit

**Route:** `/farmer/dashboard` (and alias `/farmer-dashboard`)  
**Main Component:** `frontend/src/pages/farmer/FarmerDashboard.jsx`  
**Header Component:** `frontend/src/components/farmer/DashboardHeader.jsx`  
**Card Component:** `frontend/src/components/farmer/SummaryCard.jsx`  

### Header Elements & Dynamic Behavior
1. **Dynamic Greeting:** Calculated by `currentHour = new Date().getHours()`:
   - 05:00–11:59: "Good morning" (`dashboard.greetingMorning`)
   - 12:00–16:59: "Good afternoon" (`dashboard.greetingAfternoon`)
   - 17:00–20:59: "Good evening" (`dashboard.greetingEvening`)
   - 21:00–04:59: "Good night" (`dashboard.greetingNight`)
2. **Farmer Name:** `user?.fullName || user?.name || 'Siddharth Ranshur'`
3. **Farm Health Status Badge:**
   - If `hasHealthAlerts` is true: Red badge `Farm Health Status: Attention Needed` (`#FEE2E2`, border `#FCA5A5`)
   - If false: Green badge `Farm Health Status: Good` (`#DCFCE7`, border `#86EFAC`)
4. **Subheading:** "Here's your farm health overview for today."
5. **Language Dropdown:** Select between `en` (EN), `hi` (हिन्दी), and `mr` (मराठी). Changes context via `useLanguage().setLanguage()`.
6. **Notification Bell Button:**
   - Displays unread counter badge if `unreadAlerts.length > 0`.
   - Clicking opens floating popup with scrollable notification items.
   - Includes "Mark all as read" action calling `handleMarkAllRead()`.
   - Displays empty state: 🔔 "No new notifications — You're all caught up."
7. **Profile Dropdown Trigger (`HeaderProfileDropdown.jsx`):**
   - Displays avatar with `PersistentProfilePhoto`.
   - Clicking opens dropdown with Farmer ID (`user?.farmerId || 'FARMER-MEMBER'`), Location (`village, district`), "Profile & Settings" navigation button, and "Logout" button.

### Summary Metrics Cards (Top Row)
1. **Total Livestock Card:**
   - Icon: 🐄 | Title: "Total Livestock"
   - Metric: Number of non-deceased registered animals (`totalLivestock`)
   - Subtitle: "Registered animals" | Footer: "Across all species" | Variant: `green`
2. **Healthy Animals Card:**
   - Icon: 🟢 | Title: "Healthy Animals"
   - Metric: Count of animals with `healthStatus === 'Healthy'`
   - Subtitle: `{pct}% of total herd` | Progress bar: `healthyPercentage` | Variant: `emerald`
3. **Under Treatment Card:**
   - Icon: 💊 | Title: "Under Treatment"
   - Metric: Count of animals with `healthStatus === 'Under Treatment'`
   - Subtitle: "Active clinical care" | Badge: "Active" | Variant: `orange`
4. **Vaccinations Due Card:**
   - Icon: 💉 | Title: "Vaccinations Due"
   - Metric: Count of vaccinations due within 30 days or overdue (`vaccinationsDueCount`)
   - Subtitle: "Scheduled immunizations" | Badge: "Due" / "Up to date" | Variant: `amber`
5. **Health Issues Card:**
   - Icon: 🚨 | Title: "Health Issues"
   - Metric: Active unverified or open health reports (`healthIssuesCount`)
   - Subtitle: "Requires attention" | Badge: "Active" | Variant: `red`

### Important Alerts & Information Section
1. **Header:** Title "Important Alerts", Subtitle "Issues that may need your attention".
2. **"View All Alerts →" Button:** Navigates directly to `/farmer/alerts`.
3. **Alert Cards List (Sorted by Priority: Critical → Attention Required → Routine):**
   - Icon (`🚨` for disease/severe, `💉` for vaccination, `ℹ️` for general)
   - Title and description
   - Linked animal name and species
   - Status badge (e.g. `Critical`, `Attention Required`)
   - Click action: `handleAlertClick(alert)` navigates to `/farmer/health-records` with `state: { focusAnimalId, animal, alert, from: 'dashboard-alert' }`.
4. **Empty State:** When 0 alerts: Green box with `✅`, "No Important Alerts — Your farm currently has no active health alerts."

### Daily Farm Health Tip Section
- Container: Glassmorphism green gradient (`#ECFDF5` to `#F0FDF4`, border `#A7F3D0`)
- Icon: `💡`
- Title: "Today's Farm Health Tip"
- Content: "Observe livestock daily for changes in appetite, behavior, movement, or visible symptoms. Early reporting helps veterinary teams respond faster."

---

## 5. My Livestock & Animal Profile Audit

**Routes:** `/farmer/livestock` and `/farmer/livestock/:id`  
**Pages:** `frontend/src/pages/farmer/MyLivestock.jsx`, `frontend/src/pages/farmer/AnimalProfile.jsx`  
**Modals:** `frontend/src/components/farmer/AddLivestockModal.jsx`, `frontend/src/components/farmer/AnimalProfileModal.jsx`, `frontend/src/components/farmer/ManageLivestock.jsx`  

### Species Options & Breed Configurations
The application enforces strict species categorization:
1. **Cattle (`🐄`):** Cow / Bull / Calf  
   *Breeds:* `Gir`, `Sahiwal`, `Jersey`, `HF` (Holstein Friesian), `Tharparkar`, `Other`
2. **Buffalo (`🐃`):** Buffalo / Calf  
   *Breeds:* `Murrah`, `Jaffarabadi`, `Mehsana`, `Surti`, `Other`
3. **Goat (`🐐`):** Goat  
   *Breeds:* `Osmanabadi`, `Beetal`, `Sirohi`, `Jamunapari`, `Other`
4. **Sheep (`🐑`):** Sheep  
   *Breeds:* `Deccani`, `Nellore`, `Marwari`, `Madanapalle`, `Other`
5. **Poultry (`🐔`):** Block / Flock / Section  
   *Breeds/Types:* `Broiler`, `Layer`, `Desi`, `Kadaknath`, `Other`

### Registration & Add Livestock Workflow
1. **Non-Poultry Workflow (Individual Animals):**
   - **Species:** Selected via 5 species pill cards.
   - **Billa / Tag Number (Required):** Official government ear-tag or farmer billa identifier.
   - **Breed (Required):** Dropdown populated based on chosen species.
   - **Gender (Required):** `Female` or `Male`.
   - **Age Group (Required):** Selected from:
     - `Below 1 year`
     - `1–2 years`
     - `3–5 years`
     - `6–10 years`
     - `Above 10 years`
   - **Health Status (Required):** `Healthy` (🟢), `Under Observation` (🟡), `Under Treatment` (💊).
   - **Submission:** Invokes `farmerDataService.addAnimal(userId, record)`. Auto-generates ID with prefix: `CAT-XXXXXX`, `BUF-XXXXXX`, `GOA-XXXXXX`, `SHP-XXXXXX`. Persists to `PUT /data/livestock` or `POST /data/livestock`.
2. **Poultry / Flock Workflow (Batch Registration):**
   - **Registration Type:** `batch`
   - **Block Structure:** Farmer can register multiple blocks in a single submission.
   - **Block Name:** Preset selector (`Block A`, `Block B`, `Block C`, `Block D`, `Block E`) or custom name input.
   - **Quantity (Required):** Positive integer count of birds in that block.
   - **Total Birds Display:** Real-time aggregate count across all blocks.
   - **Duplicate Name Check:** Enforces distinct names for each block.
   - **Record Creation:** Generates distinct batch records with `species: 'Poultry'`, `registrationType: 'batch'`, `billaNumber: blockName`, `quantity: Number(qty)`.

### Livestock List Features
- **Species Filter Bar:** 5 Category buttons with counts (`Cattle`, `Buffalo`, `Goat`, `Sheep`, `Poultry`).
- **Search Bar:** Real-time search across Name, Tag/Billa, Breed, and Status.
- **Filter Controls:** Dropdowns for Gender (`All`, `Female`, `Male`), Status (`All`, `Healthy`, `Under Observation`, `Under Treatment`), and Breed (`All`, species breeds).
- **Livestock Table Columns:**
  1. `Billa / Tag`: Bold tag number or Block name with badge.
  2. `Animal Name / Block`: Display name or Block label with bird count.
  3. `Species & Breed`: Formatted species and breed badge.
  4. `Age / Gender / Count`: Age in years or flock bird count.
  5. `Health Status`: Color-coded pill (`Healthy`, `Under Observation`, `Under Treatment`).
  6. `Last Check / Date`: Last updated or registration date.
  7. `Actions`:
     - **Profile Icon / View Button:** Opens `AnimalProfileModal` or navigates to `/farmer/livestock/:id`.
     - **Edit Button:** Opens edit mode.
     - **Delete Button (Trash):** Prompts native confirmation dialog; invokes `farmerDataService.deleteAnimal(userId, id)` via `DELETE /data/livestock/:id`.

### Animal Profile Page (`/farmer/livestock/:id`)
- **Breadcrumb:** `← Back to My Livestock`
- **Header (`AnimalProfileHeader.jsx`):** Animal avatar, large Tag Number, Species & Breed, Status badge, "Edit Animal" button, "Deactivate" button.
- **Quick Summary Grid (6 Cards):** Health Status, Age/Count, Gender, Breed, Registration Date, Last Updated Date.
- **Logged Symptoms Banner:** Yellow alert banner listing all pre-recorded symptoms across historical health cases.
- **Animal & Owner Information Card:**
  - Animal ID, Tag Number, Species & Breed, Weight & Purpose, Village/Area, Farmer Name.
- **Clinical Records Overview (6 Counters):**
  - Health Cases count, Treatments & Prescriptions count, Vaccinations count, Lab Reports count, Vet Assistance count, AMU/MRL Checks count.
- **Complete Clinical & Health Timeline:**
  - Aggregates chronological events from `GET /animals/:animalId/history`.
  - Displays registrations, symptom reports, paravet visits, sample collections, laboratory test findings, and veterinary prescriptions with timestamps and actor roles (`Farmer`, `Veterinarian`, `Paraveterinary Worker`, `Laboratory Officer`).

---

## 6. Report Health Issue Audit

**Route:** `/farmer/report-health-issue`  
**Page Component:** `frontend/src/pages/farmer/ReportHealthIssue.jsx`  
**Step Components:** `frontend/src/components/farmer/health-report/`  

### Exact Step-by-Step Flow

#### Step 1: Affected Livestock (`AffectedLivestockStep.jsx`)
- **Affected Type Selector:** Radio selection between:
  - `Single Animal`: Report for an individual animal.
  - `Group / Flock`: Report for a poultry flock or herd group.
- **Species Category Selection:** 5 visual cards (`Cattle`, `Buffalo`, `Goat`, `Sheep`, `Poultry`).
- **Livestock Selection Grid:** Lists registered livestock matching the chosen category.
  - For single animal: Radio selection card showing Animal Name, Tag/Billa, Breed, and Age.
  - For poultry: Block selection card showing Block Name, Breed, and Quantity of birds.
- **Validation:** Must select category and at least one animal ID (`isStep1Valid`).

#### Step 2: Symptoms & IoT Telemetry Capture (`SymptomSelector.jsx` & `IoTReportCaptureCard.jsx`)
- **Species-Specific Symptoms Checklist:**
  - **Cattle / Buffalo:** Fever, Loss of Appetite, Diarrhea, Breathing Difficulty, Nasal/Eye Discharge, Coughing, Lethargy / Weakness, Lameness, Swelling / Edema, Skin Nodules / Lesions, Abnormal Milk Yield, Salivation, Recumbency.
  - **Goat / Sheep:** Fever, Off-feed / Anorexia, Diarrhea, Respiratory Distress, Nasal Discharge, Bloat, Lameness, Blisters / Scabs, Weakness / Isolation.
  - **Poultry:** Reduced Feed/Water Intake, Respiratory Rales / Gasping, Facial / Comb Swelling, Diarrhea / Abnormal Droppings, Lethargy, Drop in Egg Production, Feather Loss, Sudden Paralysis.
  - **Other Symptoms Text Field:** Free-form text input for unlisted symptoms.
- **IoT Report Capture Card:**
  - Checks if active sensor telemetry is streaming for selected animal via `GET /v2/telemetry/sessions/active/:animalId`.
  - "Capture Live Vitals" button: Reads temperature (°C), heart rate (bpm), rumination/movement, battery level.
  - Displays timestamped vitals snapshot attached to the clinical report.

#### Step 3: Symptom Details & Severity (`SymptomDetailsStep.jsx`)
- **Symptom Start Date (Required):** Date picker (`YYYY-MM-DD`). Cannot be in the future.
- **Time Noticed (Optional):** Time picker (`HH:MM`).
- **Severity Level (Required):** 3-button segment:
  - `Mild`: Slight change in appetite or mild lethargy.
  - `Moderate`: Visible discomfort, noticeable fever, or moderate symptom progression.
  - `Severe`: Acute distress, inability to stand, rapid breathing, high fever.
- **Additional Information (Optional):** Multiline textarea for feed changes, recent weather events, or prior treatments.

#### Step 4: Evidence Upload & Farm Location (`EvidenceUploader.jsx` & `LocationStep.jsx`)
- **Evidence Uploader (Max 5 Files):**
  - Accepts image/video files (`.jpg`, `.jpeg`, `.png`, `.mp4`).
  - Drag-and-drop zone or file picker.
  - Image preview tiles with file size and "Remove" button.
  - Files are uploaded via `POST /evidence/upload` using `multipart/form-data`, returning GridFS `fileId` and permanent download URL.
- **Farm Location (Auto-filled from Farm Profile):**
  - `Farm Name` (Required)
  - `Village / Area` (Required)
  - `District` (Required)
  - `State` (Required)
  - Editable if the animal is currently at an alternate shed or grazing pasture.

#### Step 5: Review & Confirmation (`ReviewReport.jsx` & `SubmitConfirmation.jsx`)
- **Review Summary Cards:**
  - Affected Animal & Species details (with "Edit Step 1" button).
  - Selected Symptoms & Severity badge (with "Edit Step 2 & 3" button).
  - Attached Photo Evidence count and previews (with "Edit Step 4" button).
  - Farm Location details.
- **Draft Persistence:** Farmer can click "💾 Save Draft" at any step; draft saved via `farmerDataService.saveHealthReportDraft(userId, draft)` in local storage.
- **Submit Button:** Opens `SubmitConfirmation` modal:
  - Displays confirmation dialog warning that this will alert attending veterinary professionals.
  - "Confirm & Submit Report" button sets loading state.

#### Submission & Post-Submission State (`ReportSuccess.jsx`)
- **API Call:** `farmerDataService.submitHealthReport(userId, finalReport)` -> `POST /health/reports`.
- **Response Data:** Returns `{ report: { caseId: "JR-YYYYMMDD-XXXX", ... }, healthRecord, alert, updatedAnimals }`.
- **Offline Mode:** If offline, report is enqueued into `IndexedDB` offline queue via `enqueueOffline()` and returned with `syncState: 'PENDING'`.
- **Success Screen:**
  - Large checkmark icon, Case ID badge (e.g. `JR-20260928-8921`).
  - Synchronized status indicator (`SYNCED` or `PENDING SYNC`).
  - "Report Another Issue" button (resets form to Step 1).
  - "View Health Records" button (navigates to `/farmer/health-records`).

---

## 7. Mortality Report Audit

**Route:** `/farmer/mortality-report`  
**Page Component:** `frontend/src/pages/farmer/MortalityReport.jsx`  
**Step Components:** `frontend/src/components/farmer/mortality-report/`  

### Exact Step-by-Step Flow

#### Step 1: Affected Livestock (`Step1AffectedLivestock.jsx`)
- **Reporting Type:** Single Animal vs Group / Flock.
- **Species:** Cattle, Buffalo, Goat, Sheep, Poultry.
- **Animal Selection:** Select deceased animal from registered livestock. Auto-populates Tag Number, Breed, and Age.
- **For Poultry:** Enter Block Name and initial Flock Count.

#### Step 2: Death Details (`Step2DeathDetails.jsx`)
- **Date of Death (Required):** Date picker (`YYYY-MM-DD`). Default: Today.
- **Time of Death:** Time input (`HH:MM`) or "Time unknown" checkbox.
- **Number of Deaths (Required):** Numeric input (1 for individual animals, integer for poultry/flock).
- **Location of Death:** Selection between `Main Farm Shed`, `Pasture / Grazing Area`, `During Transit`, `Other`.
- **Brief Circumstances:** Text area describing how the animal was found.

#### Step 3: Pre-Death Symptoms & Probable Cause (`Step3SymptomsAndCause.jsx`)
- **"Sudden Death without Prior Symptoms" Toggle:** Checkbox. If checked, disables symptom checklist.
- **Pre-Death Symptoms Checklist:** Fever, Bloat, Frothing at Mouth, Bleeding from Orifices, Sudden Collapse, Severe Diarrhea, Respiratory Distress, Convulsions / Tremors.
- **Probable Cause Dropdown:**
  - `Suspected Infectious Disease Outbreak`
  - `Suspected Poisoning / Toxicity`
  - `Bloat / Acidosis / Digestive`
  - `Physical Injury / Trauma / Snakebite`
  - `Extreme Weather / Heat Stroke / Cold Stress`
  - `Unknown Cause`
  - `Other` (opens free-text input)
- **Post-Mortem Request:** Checkbox asking farmer if post-mortem examination is requested from the veterinary officer.

#### Step 4: Evidence & Carcass Photos (`Step4Evidence.jsx`)
- **Photo Upload (Max 5 files):**
  - Recommendations displayed: Clear carcass photo, close-up of visible lesions/discharge, and surrounding shed environment.
  - Drag-and-drop or file upload. Preview thumbnails with remove buttons.
  - Uploaded via `POST /evidence/upload` returning GridFS references.

#### Step 5: Review & Submission (`Step5Review.jsx`)
- Complete formatted summary of Death Details, Symptoms, Cause, Location, and Carcass Evidence.
- Inline "Edit" buttons to jump back to any step.
- "Submit Mortality Report" button calling `handleSubmitReport()`.

#### Step 6: Success Screen (`MortalitySuccessScreen.jsx`)
- **Backend API:** `POST /mortality/reports`.
- **Atomic Operations Performed by Server:**
  1. Creates `mortality_reports` record with official Report/Case ID (`JR-MORT-XXXX`).
  2. Creates linked `health_records` entry marked `Record Type: Mortality`.
  3. Creates priority `alerts` entry for regional disease surveillance.
  4. Updates the animal's status in MongoDB to `deceased` / `status: 'deceased'`.
- **Screen Display:**
  - Success badge with Report ID.
  - Sync state (`SYNCED` or `PENDING SYNC`).
  - Carcass handling & biosecurity advisory (quarantine area, safe burial/incineration guidelines).
  - "Report Another Mortality" button.

---

## 8. Health Records Audit

**Route:** `/farmer/health-records`  
**Page Component:** `frontend/src/pages/farmer/HealthRecords.jsx`  
**Components:** `frontend/src/components/farmer/health-records/`  

### Tabbed Structure
1. **Health Records Tab:** Displays active clinical health issues reported by the farmer or veterinarian. Automatically filters out deceased animals so dead livestock never re-appear as active cases.
2. **Mortality Records Tab:** Displays all historical mortality reports with death cause, date, and carcass details.

### Search, Filters & Export
- **Search Bar (`HealthSearchBar.jsx`):** Searches across Animal ID, Tag/Billa Number, Animal Name, Symptoms, Diagnosis, and Details.
- **Filter Panel (`HealthFilterPanel.jsx`):**
  - Species dropdown (`All`, `Cattle`, `Buffalo`, `Goat`, `Sheep`, `Poultry`).
  - Record Type dropdown (`All`, `Health Issue`, `Clinical Treatment`, `Vaccination`, `Observation`).
  - Date Range dropdown (`All`, `Today`, `Last 7 Days`, `Last 30 Days`, `This Year`).
  - "Clear Filters" button.
- **Export & Download Section (`ExportDownloadSection.jsx`):**
  - "Export Selected (CSV)"
  - "Download PDF Health Summary"
  - Supports multi-select row checkboxes or "Select All".

### Health Record Detail Modal & AI Health Assessment
When any row's "View Details" button is clicked, `HealthRecordDetailModal.jsx` opens:
1. **Animal Information Banner:** Name, Tag Number, Species, Breed, Age, Gender, and "View Profile →" link to `/farmer/livestock/:id`.
2. **Clinical Details Grid:** Record Type, Status, Diagnosis / Cause, Symptoms list, Recorded By, Notes.
3. **JeevRaksha AI / Intelligence Panel (`CaseIntelligencePanel.jsx`):**
   - Active for all clinical cases with a valid `caseId`.
   - Fetches explainable risk via `GET /v2/risk/case/:caseId`.
   - Fetches animal biometric fingerprint via `GET /v2/cases/:caseId/fingerprint`.
   - **Risk Explanation Card (`RiskExplanationCard.jsx`):**
     - Risk Level badge (`HIGH`, `MEDIUM`, `LOW`).
     - Predicted Disease / Condition name.
     - ML Model Confidence score (e.g. `87% Confidence`).
     - Contributing risk factors (symptom cluster, regional weather pattern, local outbreak proximity).
   - **Animal Fingerprint Panel (`AnimalFingerprintPanel.jsx`):**
     - Sensor vitals baseline comparison (Body Temperature, Pulse, Activity Index).
     - Missing data alerts.
     - Clinical recommendations for the farmer.

---

## 9. AMU Assessment Audit

**Route:** `/farmer/amu`  
**Page Component:** `frontend/src/pages/farmer/FarmerAmu.jsx`  

### Architecture & Data Source
- **API Endpoint:** `GET /ml/amu/history`
- **Security Level:** Read-only audit portal. Farmers cannot alter veterinary antimicrobial prescriptions.
- **Filtered Data:** Strictly extracts records where `model === 'AMU ML Model'` or containing `recommendedDose` / `maxTreatmentDays`.

### UI Components & Controls
1. **Header Card:** Green gradient (`#064E3B` to `#047857`), badge `FARMER PORTAL • READ-ONLY AUDIT`, Title `💊 Antimicrobial Usage (AMU) Prescriptions`, Security badge `🔒 READ ONLY VERIFIED`.
2. **Filter by Animal Dropdown:** Allows selecting `All Livestock Animals` or specific Tag / ID.
3. **Prescription Assessment Cards:**
   - **Card Header:** Farmer Name, Animal Tag & Species, Drug Name (e.g. `Oxytetracycline`), Dose (ml), Treatment Duration (Days), Prescription Date, AMU Status badge (`Normal` in green, `Warning` in amber).
   - **AMU Evaluation Detail Box:**
     - `AMU RISK SCORE`: Score out of 100 in bold purple text.
     - `TARGET TISSUE`: (e.g. `Milk`, `Meat`).
     - `RECOMMENDED DOSE`: e.g. `2.0 ml/100kg`.
     - `MAX TREATMENT DAYS`: e.g. `5 Days`.
     - `FSSAI COMPLIANCE`: `Compliant` (green) or `Non-Compliant` (amber).
     - `REASON & GUIDELINES`: Detailed veterinary explanation and dosage rule.
   - **Card Footer:** Prescription ID, "🔒 Verified Read-Only Record".
4. **States:**
   - Loading spinner: "Loading AMU prescriptions..."
   - Empty state: "No AMU records found — Antimicrobial usage records will appear here automatically after an attending veterinarian creates an antimicrobial prescription for your animal."
   - Error state: Red box with error message and "Retry 🔄" button calling `fetchFarmerAmuRecords()`.

---

## 10. MRL Food Safety Audit

**Route:** `/farmer/mrl`  
**Page Component:** `frontend/src/pages/farmer/FarmerMrl.jsx`  

### Architecture & Data Source
- **API Endpoint:** `GET /ml/mrl/history`
- **Purpose:** Verifies food safety compliance regarding Maximum Residue Limits (MRL) in milk and animal products following veterinary treatment.
- **Regulatory Standard:** Adheres to Food Safety and Standards Authority of India (FSSAI) animal product safety regulations.

### Dynamic Countdown & Collection Authorization Logic
```javascript
const pDate = new Date(record.prescriptionDate || Date.now());
const diffTime = today.getTime() - pDate.getTime();
const daysElapsed = Math.max(0, Math.floor(diffTime / (1000 * 60 * 60 * 24)));
const daysRemaining = Math.max(0, withdrawalPeriod - daysElapsed);
const resumeDate = new Date(pDate.getTime() + withdrawalPeriod * 24 * 60 * 60 * 1000);
const canCollect = isMrlSafe && daysRemaining === 0;
```

### UI Components & Controls
1. **Safety Status Banner (Per Card):**
   - If `canCollect === true`: Green header and badge `🟢 SAFE TO COLLECT / SUPPLY`.
   - If `canCollect === false`: Red header and badge `🔴 DO NOT COLLECT / SUPPLY` (Withdrawal Active).
2. **MRL Residue Status Box:**
   - `WITHDRAWAL PERIOD`: e.g. `7 Days`.
   - `DAYS REMAINING`: Large bold countdown in red if > 0, green if 0.
   - `COLLECTION RESUME DATE`: Exact calendar date when milk/eggs can safely be supplied to dealers.
   - `ESTIMATED RESIDUE`: e.g. `150 µg/kg (Limit: 100 µg/kg)`.
   - `FSSAI COMPLIANCE`: `Compliant` or `Non-Compliant`.
   - `REASON & SAFETY RULE`: Explanation of drug breakdown and residue hazard.
3. **Animal Filter & Error Handling:** Dropdown filter by Animal Tag; Error state with retry button.

---

## 11. Vaccination Management Audit

**Route:** `/farmer/vaccination`  
**Page Component:** `frontend/src/pages/farmer/Vaccination.jsx`  
**Modals:** `RecordVaccinationModal.jsx`, `VaccinationDetailModal.jsx`  

### Metrics & Coverage
- **Coverage Calculation:** `Math.round((overallVaccinated / overallTotal) * 100)%`
- **4 Summary Cards:**
  1. `TOTAL VACCINATED`: Count of protected livestock.
  2. `UPCOMING`: Count of vaccinations due within 30 days.
  3. `OVERDUE`: Count of vaccinations past nextDueDate.
  4. `COVERAGE`: Overall percentage with protection shield icon.

### Species Selector Cards
Visual cards for `Cattle`, `Buffalo`, `Goat`, `Sheep`, and `Poultry` showing species icon, total count, vaccinated count, and coverage percentage.

### Modals
1. **Record Vaccination Modal (`RecordVaccinationModal.jsx`):**
   - Animal selection dropdown from registered livestock.
   - Vaccine selection: `FMD (Foot & Mouth)`, `Rabies Vaccine`, `Brucellosis Vaccine`, `Anthrax Spore Vaccine`, `PPR`, `HS (Hemorrhagic Septicemia)`, `Blackleg`, or Custom name.
   - Vaccination Date (Default: Today).
   - Next Due Date (Calculated automatically based on vaccine protocol or manual picker).
   - Dose Quantity (e.g. `2 ml`) and Route (`Subcutaneous`, `Intramuscular`, `Oral`, `Intranasal`).
   - Administered By: `Self`, `Veterinarian`, `Paraveterinary Worker`.
   - Batch / Lot Number (Optional).
   - Notes / Adverse Reactions textarea.
   - Submits to `POST /vaccinations`.
2. **Vaccination Detail Modal (`VaccinationDetailModal.jsx`):**
   - Displays full record details, administering professional, lot number, next due countdown.
   - Delete action: Calls `DELETE /vaccinations/:id`.

---

## 12. Veterinary Assistance Audit

**Route:** `/farmer/veterinary-assistance`  
**Page Component:** `frontend/src/pages/farmer/VeterinaryAssistance.jsx`  
**Components:** `frontend/src/components/farmer/veterinary/`  

### 1. Request Assistance Form (`RequestAssistanceForm.jsx`)
- **Animal Picker:** Select from farmer's registered livestock. Shows tag, species, and breed.
- **Health Issue Dropdown:** `Fever`, `Loss of Appetite`, `Diarrhea`, `Breathing Difficulty`, `Injury / Wound`, `Lameness`, `Reduced Milk Yield`, `Skin Lesions`, `Swelling`, `Other`.
- **Assistance Type:** `Farm Visit`, `Clinic Visit`, `Tele-consultation`, `Emergency Visit`.
- **4-Level Location Hierarchy (Powered by `locationService.js`):**
  1. `State`: Dropdown defaulting to `Maharashtra`.
  2. `District`: Loaded dynamically based on state (`GET /locations/districts?state=...`).
  3. `Taluka / Block`: Loaded based on district (`GET /locations/talukas?district=...`).
  4. `Village`: Loaded based on taluka (`GET /locations/villages?taluka=...`).
  5. `Landmark / House No.`: Text input.
- **Attending Professional Selector:**
  - Fetches nearby veterinarians and paravets via `GET /veterinary-assistance/professionals?state=...&district=...&taluka=...`.
  - **Important Rule:** Vets are filtered by **Taluka / Block**. Village is not sent to professional filter to ensure wider coverage.
- **Submit Action:** Submits payload to `POST /veterinary-assistance`.

### 2. Emergency Assistance (SOS 1-Click Dispatch)
- **Component:** `EmergencyAssistanceCard.jsx`
- **Trigger:** Immediate red emergency dispatch button.
- **API Call:** `POST /veterinary-assistance/emergency`.
- **Payload:** Dispatches priority SOS alert with farm coordinates, contact number, and emergency alert notification to on-duty field officers.

### 3. My Requests Table & Detail Modal
- **Table Columns:** Request ID, Date, Animal, Issue, Assistance Type, Assigned Doctor, Status badge (`Submitted`, `Assigned`, `In Progress`, `Completed`, `Cancelled`).
- **Request Detail Modal (`RequestDetailModal.jsx`):** Complete request review with "Cancel Request" action calling `PATCH /veterinary-assistance/:id/cancel`.
- **TeleConsultation Modal (`TeleConsultationModal.jsx`):** Schedule or open remote teleconsultation session.

---

## 13. Profile & Settings Audit

**Route:** `/farmer/profile`  
**Page Component:** `frontend/src/pages/farmer/FarmerProfile.jsx`  
**Authoritative UI Component:** `frontend/src/components/common/UnifiedProfileSettings.jsx`  
*(Note: As verified in Section 1, the 17 files in `components/farmer/profile/` are legacy and inactive).*

### Profile Features & Form Fields
1. **Identity Hero:**
   - Avatar with `PersistentProfilePhoto` (Upload, edit, camera capture via `POST /auth/profile/photo`, max 2MB).
   - Farmer Name, Role badge (`Farmer`), Workspace (`Farmer Workspace`).
   - "Edit Profile" button opening `EditProfileModal`.
2. **Personal & Contact Card:**
   - `Email`: `user.email || profile.email`
   - `Mobile`: `user.mobile || profile.mobile`
   - `Location`: `village, taluka, district, state`
3. **Role & Workspace Card:**
   - `Account ID`: `user.farmerId || user.id`
   - `Role`: `Farmer`
   - `Workspace`: `Farmer Workspace`
4. **Language Preferences Card:**
   - Interface Language dropdown:
     - `English` (`en`)
     - `हिन्दी` (`hi`)
     - `मराठी` (`mr`)
   - Immediately persists language preference across all screens.
5. **Notification Toggles:**
   - `In-app notifications` (checkbox)
   - `Email notifications` (checkbox)
   - `SMS notifications` (checkbox, default true for Farmer)
6. **Privacy & Security Card:**
   - Informs user that role permissions and data access are enforced cryptographically by the backend.
7. **Account Session Danger Card:**
   - "Sign out" button: Clears authentication tokens and redirects to `/login`.

---

## 14. My Farm / Herd Audit

**Route:** `/farmer/farm-herd`  
**Page Component:** `frontend/src/pages/farmer/MyFarmHerd.jsx`  
**Components:** `frontend/src/components/farmer/FarmInformation.jsx`, `LivestockSummary.jsx`, `OverallFarmHealth.jsx`, `RecentHealthEvents.jsx`, `FarmHealthAlerts.jsx`, `FarmQuickActions.jsx`  

### Sections
1. **Farm Profile Information:** Farm Name, Village, District, State, Pincode, Registration Date. Includes modal to edit farm details calling `farmerDataService.saveFarm()`.
2. **Livestock Summary:** Total livestock count, species breakdown cards (Cattle, Buffalo, Goat, Sheep, Poultry).
3. **Overall Farm Health:** Herd health index score, status badge, proportion of healthy vs under-treatment animals.
4. **Recent Health Events:** Chronological log of recent clinical incidents, recoveries, and vaccinations.
5. **Farm Health Alerts:** Active quarantine notices, vaccination reminders, and clinical alerts with navigation to `/farmer/alerts`.
6. **Quick Actions Grid:** Direct shortcuts to Report Health Issue, Add Livestock, Request Vet Visit, and View Records.

---

## 15. Alerts & Advisories Audit

**Route:** `/farmer/alerts` (and alias `/farmer/alerts-advisories`)  
**Page Component:** `frontend/src/pages/farmer/AlertsAdvisories.jsx`  
**Components:** `frontend/src/components/farmer/alerts/`  

### Sections & Cards
1. **Hero Header:** Status indicator `🟢 Monitoring Active`, title and subtitle.
2. **Alert Summary Cards (4 Cards):**
   - `High Priority Alerts` (Critical disease warnings)
   - `Medium Priority Alerts` (Area advisories)
   - `General Advisories` (Best practices)
   - `Unread Alerts` (Pending notifications)
3. **Filter Bar:** Search query, Type filter, Severity filter (`Critical`, `High`, `Medium`, `Info`), Status filter (`All`, `Unread`, `Read`), Sort order (`Latest`, `Oldest`), "Clear Filters".
4. **Priority Alerts Grid:** High-risk alert cards with direct "Mark as Read" action and "View Details" modal trigger.
5. **Disease Alerts Table:** Tabular listing of active regional diseases, affected species, and threat levels.
6. **Area Risk & Nearby Cases Card:** Outbreak proximity warning showing confirmed disease cases within 5km, 10km, and 25km.
7. **Weather Advisories Grid:** Heat-stress warnings, monsoon flood precautions, humidity advisories.
8. **Vaccination Advisories Card:** Reminders for upcoming district-wide vaccination campaigns.
9. **Preventive Advisories Grid:** Biosecurity guidelines, feed management, and hygiene protocols.
10. **Disease Risk Map Card:** Visual map/cluster indicator showing alert zones.
11. **Alert History Table Card:** Historical log of resolved and read advisories.
12. **Alert Detail Modal (`AlertDetailModal.jsx`):** Detailed description, preventive steps, "Contact District Vet Office" button.

---

## 16. Complete Farmer API Map

| Web Page | Component | Service Function | Method | API Endpoint | Backend Route File | Controller / Service | DB Model | Response Data |
|---|---|---|---|---|---|---|---|---|
| **Dashboard** | `FarmerDashboard` | `farmerDataService.hydrate` | `POST` | `/data/hydrate` | `routes/dataRoutes.js` | `dataController.hydrate` | `RoleRecord` | `{ collections: { livestock, farm, health_records, ... } }` |
| **Dashboard** | `DashboardHeader` | `apiFetch` | `GET` | `/notifications` | `routes/notificationRoutes.js` | `notificationController.list` | `Notification` | `{ items: [...] }` |
| **Dashboard** | `DashboardHeader` | `apiFetch` | `PATCH` | `/notifications/read-all` | `routes/notificationRoutes.js` | `notificationController.readAll` | `Notification` | `{ success: true }` |
| **Livestock** | `MyLivestock` | `farmerDataService.getLivestock` | `GET` | `/data/livestock` | `routes/dataRoutes.js` | `dataController.list` | `RoleRecord` | `{ items: [...] }` |
| **Livestock** | `AddLivestockModal` | `farmerDataService.addAnimal` | `POST` | `/data/livestock` | `routes/dataRoutes.js` | `dataController.create` | `RoleRecord` | `{ item: { _recordId, ... } }` |
| **Livestock** | `MyLivestock` | `farmerDataService.updateAnimal` | `PUT` | `/data/livestock` | `routes/dataRoutes.js` | `dataController.replace` | `RoleRecord` | `{ items: [...] }` |
| **Livestock** | `MyLivestock` | `farmerDataService.deleteAnimal` | `DELETE` | `/data/livestock/:id` | `routes/dataRoutes.js` | `dataController.remove` | `RoleRecord` | `{ success: true }` |
| **Animal Profile** | `AnimalProfile` | `farmerDataService.getAnimalHistory` | `GET` | `/animals/:animalId/history` | `routes/animalRoutes.js` | `animalController.getAnimalHistory` | `Animal, Case, Treatment, Sample, LabResult` | `{ animal, cases, treatments, vaccinations, samples, timeline }` |
| **Health Report** | `EvidenceUploader` | `apiFetch` (multipart) | `POST` | `/evidence/upload` | `routes/evidenceRoutes.js` | `evidenceController.upload` | GridFS (`fs.files`) | `{ items: [{ fileId, id, name, mimeType, size, url }] }` |
| **Health Report** | `ReportHealthIssue` | `farmerDataService.submitHealthReport` | `POST` | `/health/reports` | `routes/healthRoutes.js` | `healthController.createHealthReport` | `RoleRecord, Case, Alert` | `{ report: { caseId }, healthRecord, alert, updatedAnimals }` |
| **Mortality** | `MortalityReport` | `farmerDataService.submitMortalityReport` | `POST` | `/mortality/reports` | `routes/mortalityRoutes.js` | `mortalityController.createMortalityReport` | `RoleRecord, Animal, Alert` | `{ report: { reportId, caseId }, alert, updatedAnimals }` |
| **Health Records** | `CaseIntelligencePanel` | `intelligenceService.caseRisk` | `GET` | `/v2/risk/case/:caseId` | `routes/v2Routes.js` | `v2Controller.caseRisk` | `Case, ML Model` | `[{ riskLevel, predictedDisease, confidence, factors }]` |
| **Health Records** | `CaseIntelligencePanel` | `intelligenceService.caseFingerprint` | `GET` | `/v2/cases/:caseId/fingerprint` | `routes/v2Routes.js` | `v2Controller.caseFingerprint` | `Case, Telemetry` | `{ vitals, baseline, recommendations }` |
| **AMU** | `FarmerAmu` | `apiFetch` | `GET` | `/ml/amu/history` | `routes/mlRoutes.js` | `mlcontroller.getAMUHistory` | `Prescription, Treatment` | `{ success: true, records: [...] }` |
| **MRL** | `FarmerMrl` | `apiFetch` | `GET` | `/ml/mrl/history` | `routes/mlRoutes.js` | `mlcontroller.getFarmerMRLHistory` | `Prescription, MRLRef` | `{ success: true, records: [...] }` |
| **Vaccination** | `Vaccination` | `farmerDataService.fetchVaccinations` | `GET` | `/vaccinations` | `routes/vaccinationRoutes.js` | `vaccinationController.listVaccinations` | `Vaccination` | `{ items: [...] }` |
| **Vaccination** | `RecordVaccinationModal` | `farmerDataService.createVaccination` | `POST` | `/vaccinations` | `routes/vaccinationRoutes.js` | `vaccinationController.createVaccination` | `Vaccination` | `{ item: { id, ... } }` |
| **Vaccination** | `VaccinationDetailModal` | `farmerDataService.deleteVaccination` | `DELETE` | `/vaccinations/:id` | `routes/vaccinationRoutes.js` | `vaccinationController.deleteVaccination` | `Vaccination` | `{ success: true }` |
| **Vet Assistance** | `RequestAssistanceForm` | `locationService` | `GET` | `/locations/districts`, `/talukas`, `/villages` | `routes/v2Routes.js` | Location Controllers | Location cache | Array of strings |
| **Vet Assistance** | `RequestAssistanceForm` | `farmerDataService.fetchAssignedProfessionals`| `GET` | `/veterinary-assistance/professionals` | `routes/veterinaryAssistanceRoutes.js` | `veterinaryAssistanceController.listProfessionals`| `User` | `{ items: [{ id, name, role, hospital, mobile }] }` |
| **Vet Assistance** | `RequestAssistanceForm` | `farmerDataService.createAssistanceRequest` | `POST` | `/veterinary-assistance` | `routes/veterinaryAssistanceRoutes.js` | `veterinaryAssistanceController.createRequest` | `VeterinaryAssistance` | `{ item: { id, status: 'Submitted', ... } }` |
| **Vet Assistance** | `EmergencyAssistanceCard`| `farmerDataService.triggerEmergencyAssistance`| `POST` | `/veterinary-assistance/emergency` | `routes/veterinaryAssistanceRoutes.js` | `veterinaryAssistanceController.triggerEmergency` | `VeterinaryAssistance, Alert` | `{ item: { id, isEmergency: true } }` |
| **Vet Assistance** | `RequestDetailModal` | `farmerDataService.cancelAssistanceRequest` | `PATCH` | `/veterinary-assistance/:id/cancel` | `routes/veterinaryAssistanceRoutes.js` | `veterinaryAssistanceController.cancelRequest` | `VeterinaryAssistance` | `{ item: { id, status: 'Cancelled' } }` |
| **Profile** | `UnifiedProfileSettings` | `authService.updateProfile` | `PUT` | `/auth/profile` | `routes/authRoutes.js` | `authController.updateProfile` | `User` | `{ user: { fullName, mobile, ... } }` |
| **Profile** | `PersistentProfilePhoto` | `authService.uploadPhoto` | `POST` | `/auth/profile/photo` | `routes/authRoutes.js` | `authController.uploadProfilePhoto` | GridFS (`fs.files`) | `{ success: true, photoUrl }` |
| **Alerts** | `AlertsAdvisories` | `farmerDataService.refreshAlerts` | `GET` | `/notifications` | `routes/notificationRoutes.js` | `notificationController.list` | `Notification` | `{ items: [...] }` |
| **Alerts** | `AlertsAdvisories` | `farmerDataService.markAlertRead` | `PATCH` | `/notifications/:id/read` | `routes/notificationRoutes.js` | `notificationController.markRead` | `Notification` | `{ success: true }` |

---

## 17. Mobile Gap Analysis

We inspected the current mobile application implementation in `d:/jeevraksha app/mobile/` (`App.js`, `src/components/ActionPanel.js`, `src/components/DetailViews.js`, `src/services/data.js`).

| Web Farmer Feature | Current Mobile Implementation | Parity Status | Concrete Gap & Deficiencies |
|---|---|---|---|
| **Dashboard** | Single scrollable screen in `App.js` with 4 basic stats and a grid of features. | **PARTIAL** | Missing dynamic time-based greeting, farm health status badge (Good vs Attention Needed), language switcher (English/Hindi/Marathi), notification popup, important alerts priority sorting, and daily farm health tip. |
| **My Livestock** | Inline component `Livestock` in `App.js`. Has species chips and add form. | **PARTIAL** | 1. **Poultry Batch/Flock Workflow completely missing**: cannot add multiple poultry blocks or manage bird count.<br>2. Age selection is hardcoded to single digits (`1–10 yr`) instead of web age brackets (`Below 1 yr`, `1–2 yr`, `3–5 yr`, etc.).<br>3. Missing breed lists matching web.<br>4. Missing table sorting, breed filter, and status filters. |
| **Animal Profile (`:id`)** | Rendered via `AnimalDetail` in `DetailViews.js`. | **PARTIAL** | Shows basic fields and key-values. **Missing complete clinical timeline** from `GET /animals/:id/history` (which aggregates health cases, treatments, vaccinations, and lab tests chronologically). Missing edit and deactivate operations. |
| **Report Health Issue** | Multi-step form `FarmerReport` in `App.js`. | **PARTIAL** | 1. Only handles single animals; **Group/Flock reporting missing**.<br>2. IoT sensor capture is missing from Step 2.<br>3. Draft saving (`saveHealthReportDraft`) is missing.<br>4. Validation does not allow editing previous steps directly like the web review step. |
| **Mortality Report** | Generic collection view with `ActionPanel` (`farmer-mortality`). | **BROKEN / UI ONLY** | **Severe regression**: On web, this is a dedicated 6-step clinical workflow with sudden death toggle, pre-death symptom checklist, probable cause dropdown, post-mortem request, carcass evidence upload, and biosecurity disposal screen. In mobile, it is a single-step 3-field form in `ActionPanel.js` with NO evidence upload and NO multi-step review. |
| **Health Records** | Generic `Collection` card list. | **MISSING / NON-FUNCTIONAL** | 1. Missing tabbed separation between active Health Records and Mortality Records.<br>2. **Completely missing JeevRaksha AI Health Assessment** (`CaseIntelligencePanel`, `RiskExplanationCard`, `AnimalFingerprintPanel`).<br>3. Missing explainable disease risk predictions, ML confidence score, vitals comparison.<br>4. Missing CSV/PDF export. |
| **AMU Assessment** | Merged into mock bundle collection `amu_mrl`. | **WRONG DATA / MISSING** | Web has a dedicated read-only audit page (`/farmer/amu`) fetching `GET /ml/amu/history`, showing AMU Risk Score (0-100), Target Tissue, Recommended Dose (ml/100kg), Max Treatment Days, FSSAI compliance, and reason. Mobile displays generic key-value items with no AMU risk calculations. |
| **MRL / Milk Safety** | Merged into mock bundle collection `amu_mrl`. | **WRONG DATA / MISSING** | Web has a dedicated page (`/farmer/mrl`) with a **live mathematical countdown** of withdrawal days remaining, exact collection resume date, estimated residue vs limit, and a prominent banner `🟢 SAFE TO COLLECT` vs `🔴 DO NOT COLLECT`. In mobile, this is completely absent. |
| **Vaccination** | Generic `Collection` view with `ActionPanel` form. | **PARTIAL / BROKEN** | 1. Missing overall herd coverage percentage badge.<br>2. Missing species category cards (Cattle, Buffalo, Goat, Sheep, Poultry).<br>3. Missing upcoming scheduled vaccinations and overdue list.<br>4. Form in `ActionPanel` lacks automatic next due date calculation, route selection, and dose quantity. |
| **Veterinary Assistance** | Generic `Collection` view with `ActionPanel` form. | **MISSING / BROKEN** | 1. **1-Click SOS Emergency Veterinary Dispatch missing** (`POST /veterinary-assistance/emergency`).<br>2. Missing location cascade (State -> District -> Taluka -> Village).<br>3. Missing nearby attending veterinarian selection filtered by Taluka.<br>4. Missing teleconsultation booking flow. |
| **Profile & Settings** | Custom `Profile` screen in `App.js`. | **PARTIAL** | Supports photo upload and basic name/contact details. **Missing language switcher** (Hindi/Marathi/English), **missing notification toggles** (In-app, Email, SMS), and missing security policy card from `UnifiedProfileSettings`. |
| **My Farm / Herd** | Generic `Collection` view with `ActionPanel`. | **MISSING** | Missing facility details, herd composition summary, farm health breakdown, and recent event timeline. |
| **Alerts & Advisories** | Generic `Collection` view. | **MISSING** | In mobile, it only displays a plain list of alerts with "Mark all alerts read". Web has 14 distinct cards: Priority Alerts, Disease Alerts, Nearby Outbreak Risk (5km/10km/25km), Weather Advisories, Vaccination Advisories, Disease Risk Map, and Alert History. |

---

## 18. Exact Farmer Mobile Implementation Plan

To achieve 100% feature and visual parity with the Web application without creating unrouted/legacy files, the Farmer mobile application will be organized into the following exact screen structure:

### 1. Farmer Home / Dashboard (`FarmerDashboardScreen`)
- **Header:**
  - Dynamic time-based greeting (`Good morning`, `Good afternoon`, `Good evening`).
  - Farmer name and `Farm Health Status` badge (Good vs Attention Needed).
  - Language selection modal trigger (EN / HI / MR).
  - Notification Bell with unread badge opening Notifications Drawer.
- **Summary Cards Carousel / Grid:**
  - Total Livestock, Healthy Animals (with % bar), Under Treatment, Vaccinations Due, Health Issues.
- **Important Alerts Banner:**
  - Cards sorted by priority (Critical, Attention Required).
  - "View All Alerts →" button navigating to `AlertsScreen`.
- **Daily Farm Health Tip Card:**
  - Styled card with actionable daily observation guidance.
- **Quick Action Speed-Dial / Buttons:**
  - "＋ Report Health Issue"
  - "🚨 Report Mortality"
  - "💉 Record Vaccination"
  - "🩺 Request Vet Visit"

### 2. My Livestock Screen (`MyLivestockScreen`)
- **Category Tabs:** Cattle (`🐄`), Buffalo (`🐃`), Goat (`🐐`), Sheep (`🐑`), Poultry (`🐔`).
- **Search & Filters:** Search by Tag/Billa/Breed, Filter by Health Status and Gender.
- **Livestock Cards List:**
  - Animal Tag/Billa, Name, Species, Breed, Age, Health badge.
  - "View Profile →" navigating to `AnimalProfileScreen`.
- **Add Livestock Flow (`AddLivestockModal` / `AddLivestockScreen`):**
  - **Species Selection:** Cattle, Buffalo, Goat, Sheep, Poultry.
  - **Individual Flow (Cattle/Buffalo/Goat/Sheep):** Billa/Tag number, Breed selection, Gender, Age bracket (`Below 1 yr`, `1–2 yr`, `3–5 yr`, `6–10 yr`, `Above 10 yr`), Health status.
  - **Poultry Flow:** Dynamic block builder. Add Block Name (Preset or custom), Quantity of birds, Breed, Health status. Live total birds counter.

### 3. Animal Profile Screen (`AnimalProfileScreen`)
- **Route:** Loaded with `animalId`.
- **Header:** Tag/Billa, Species, Breed, Age, Gender, Health badge.
- **Action Buttons:** "Edit Animal", "Report Health Issue for Animal", "Request Vet Visit".
- **Logged Symptoms Banner:** Highlight of symptoms logged in past cases.
- **Clinical Records Overview Counters:** Health Cases, Treatments & Rx, Vaccinations, Lab Reports, Vet Visits, AMU/MRL Checks.
- **Consolidated Clinical Timeline:** Fetches `GET /animals/:animalId/history`. Chronological cards for each clinical event with actor badge (`Farmer`, `Vet`, `Paravet`, `Lab`).

### 4. Report Health Issue Flow (`ReportHealthIssueScreen`)
- **Step 1: Affected Livestock:**
  - Affected type: Single Animal vs Group/Flock.
  - Category selector & Registered animal picker.
- **Step 2: Symptoms & IoT Capture:**
  - Species-specific symptom checklist & free-text input.
  - **IoT Sensor Card:** Real-time sensor vitals capture from active session (`GET /v2/telemetry/sessions/active/:animalId`).
- **Step 3: Symptom Details:**
  - Symptom start date, time noticed, severity segment (Mild / Moderate / Severe), notes.
- **Step 4: Evidence & Location:**
  - Camera & Gallery picker (Max 5 photos/videos).
  - Farm location verification (Farm name, village, district, state).
- **Step 5: Review & Submit:**
  - Structured summary with edit buttons for each step.
  - Submission via `POST /evidence/upload` + `POST /health/reports`.
  - Offline queue support.
- **Success Screen:** Displays Case ID, sync state, and quick links.

### 5. Mortality Report Flow (`MortalityReportScreen`)
- **Step 1: Affected Animal:** Single vs Group, category, select registered animal or enter poultry flock count.
- **Step 2: Death Details:** Date of death, time of death / unknown toggle, number of deaths, location of death.
- **Step 3: Symptoms & Cause:** "Sudden death without symptoms" toggle, symptom checklist, probable cause dropdown, post-mortem request toggle.
- **Step 4: Carcass Evidence:** Camera / Gallery upload of carcass and surroundings.
- **Step 5: Review & Confirm:** Full breakdown of incident with edit buttons.
- **Step 6: Success Screen:** Case ID, biosecurity & disposal guidelines.

### 6. Health & Mortality Records Screen (`HealthRecordsScreen`)
- **Top Tabs:**
  - `🩺 Health Records` (Active non-deceased records)
  - `⚰️ Mortality Records` (Historical death incidents)
- **Search & Filters:** Search by animal or symptom; filter by species and date.
- **Records List:** Displays date, Tag, Issue/Cause, Diagnosis, Status badge.
- **Detail Modal (`HealthRecordDetailModal`):**
  - Animal & case details.
  - **AI-Assisted Health Assessment (`CaseIntelligencePanel`):**
    - Explainable disease risk score, predicted condition, ML confidence % (`RiskExplanationCard`).
    - Biometric vitals vs baseline comparison (`AnimalFingerprintPanel`).

### 7. AMU Assessment Screen (`FarmerAmuScreen`)
- **Read-Only Banner:** `🔒 READ ONLY VERIFIED` - Official veterinary prescription audit.
- **Filter:** Filter by Animal Tag.
- **Prescription Cards (`GET /ml/amu/history`):**
  - Drug name, Dose (ml), Duration (days), Date, Status.
  - **AMU Risk Score Box:** Risk score / 100, Target tissue, Recommended dose, Max treatment days, FSSAI compliance badge.
  - Reason & official guidelines text.

### 8. MRL Food Safety Screen (`FarmerMrlScreen`)
- **Read-Only Banner:** Food safety compliance audit.
- **Status Banner:** Prominent `🟢 SAFE TO COLLECT` or `🔴 DO NOT COLLECT / SUPPLY`.
- **Withdrawal Countdown Card (`GET /ml/mrl/history`):**
  - Total withdrawal period.
  - **Days Remaining countdown**.
  - **Collection Resume Date**.
  - Estimated residue level vs FSSAI maximum limit.
  - Regulatory safety rule description.

### 9. Vaccination Management Screen (`VaccinationScreen`)
- **Coverage Hero:** Overall percentage coverage badge based on registered herd.
- **Summary Row:** Total Vaccinated, Upcoming, Overdue, Coverage %.
- **Species Cards:** Quick filter by Cattle, Buffalo, Goat, Sheep, Poultry.
- **Vaccination Records List:** Animal Tag, Vaccine Name, Date Administered, Next Due Date, Status pill (`Up to Date`, `Due Soon`, `Overdue`).
- **Record Vaccination Modal:**
  - Animal picker, Vaccine dropdown, Date, Next Due Date, Dose (ml), Route (Subcutaneous, Intramuscular, Oral), Administered By, Batch/Lot number. Submits to `POST /vaccinations`.
- **Record Detail Modal:** Full record details with "Delete" action (`DELETE /vaccinations/:id`).

### 10. Veterinary Assistance Screen (`VeterinaryAssistanceScreen`)
- **Emergency SOS Card:** Large red button for 1-click emergency veterinary dispatch (`POST /veterinary-assistance/emergency`).
- **Request Assistance Form:**
  - Animal selection, Health issue, Description, Assistance Type (Farm Visit, Clinic Visit, Tele-consult).
  - Location hierarchy: State -> District -> Taluka -> Village -> Landmark.
  - Attending veterinarian picker filtered by Taluka (`GET /veterinary-assistance/professionals`).
  - Submits to `POST /veterinary-assistance`.
- **My Assistance Requests Table:** Active requests, status badge (`Submitted`, `Assigned`, `Completed`, `Cancelled`), assigned doctor details.
- **Request Detail Modal:** Shows full status, assigned vet contact, and "Cancel Request" action.

### 11. Alerts & Advisories Screen (`AlertsAdvisoriesScreen`)
- **Summary Cards:** High Priority, Medium Priority, General, Unread.
- **Alert Tabs / Filter:** Critical Outbreak Alerts, Area Risk (nearby cases within 5km/10km/25km), Weather Advisories, Vaccination Advisories.
- **Alert Cards:** Title, urgency, affected species, location, timestamp.
- **Alert Detail Modal:** Detailed preventive action steps, "Mark as Read" action (`PATCH /notifications/:id/read`).

### 12. My Farm / Herd Screen (`MyFarmHerdScreen`)
- **Farm Profile:** Farm Name, Village, District, State, Pincode. "Edit Farm" modal.
- **Herd Composition:** Breakdown of livestock by species and health status.
- **Recent Health Events:** Chronological audit log of farm health activities.

### 13. Profile & Settings Screen (`FarmerProfileScreen`)
- **Avatar & Identity:** Photo upload and camera capture (`POST /auth/profile/photo`).
- **Personal Details:** Full Name, Mobile, Email, District, Village, State (`PUT /auth/profile`).
- **Language Preference:** English, Hindi (हिन्दी), Marathi (मराठी).
- **Notification Toggles:** Push notifications, Email notifications, SMS notifications.
- **Account Security:** Role policy notice and Sign Out button.

---

## CONCLUSION

This document represents the complete, verified, and unambiguous audit of the JeevRaksha Farmer web application. Every page, route, modal, field, API endpoint, and business rule is cataloged directly from the codebase. It serves as the authoritative blueprint for constructing the Farmer mobile application with zero feature drift and complete behavioral parity.
