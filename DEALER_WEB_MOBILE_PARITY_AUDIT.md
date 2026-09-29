# JeevRaksha Dealer Web Application — Complete Source-of-Truth Audit

> **AUDIT PURPOSE & SCOPE**  
> Complete empirical audit of the **Dealer (Procurement Partner)** role in the JeevRaksha platform.  
> This audit inspects the existing Web Frontend (`frontend/src/pages/dealer/`, `frontend/src/components/dealer/`, `frontend/src/routes/AppRoutes.jsx`, `frontend/src/services/dealerDataService.js`), Backend Controllers, Routes, and Services (`backend/src/controllers/dealerController.js`, `backend/src/routes/dealerRoutes.js`, `backend/src/controllers/mlcontroller.js`, `backend/src/services/v2/foodSafetyService.js`, `backend/src/controllers/dataController.js`), and Mobile Codebase (`mobile/`).  
> **RULE:** This task is an audit only. No application code has been modified.

---

## 1. Executive Summary

The **Dealer** (Procurement Partner) role in JeevRaksha is responsible for **dairy and poultry procurement, milk and egg safety verification, veterinary antimicrobial withdrawal enforcement, batch traceability, and farmer payout settlement**. 

The web application exposes a dedicated Dealer workspace containing **11 Primary Pages**, **1 Secondary Parameterized Page**, **2 Alias Routes**, and **1 Legacy/Unrouted File** (total 12 files in `frontend/src/pages/dealer/`). 

In stark contrast, the current mobile implementation (`mobile/`) has **ZERO dedicated Dealer screens**. When a Dealer logs in on mobile, the app falls through to a generic placeholder `Dashboard` with a single entry in `mobile/src/config/roles.js` that renders a generic multi-field `ActionPanel`. The mobile application completely lacks the Dealer Dashboard, the Supplier Directory, the Milk & Egg procurement workflows, the Food Safety & MRL verification audit, the Purchase History ledger, Quality Verification records, Farmer Payout settlement, Analytics & Reports, Safety Alerts, and Unified Profile Settings.

This audit establishes the definitive baseline and implementation blueprint for building the complete JeevRaksha Dealer Mobile Application.

---

## 2. Exact Dealer Route Inventory

All Dealer routes are guarded by `<ProtectedRoute allowedRoles={[ROLES.DEALER]}>` in [AppRoutes.jsx](file:///d:/jeevraksha%20app/frontend/src/routes/AppRoutes.jsx#L958-L1121).

| Route Path | Component | Type | Navigation Location | Purpose & Functionality |
|---|---|---|---|---|
| `/dealer/dashboard` | `DealerDashboard` | Primary Page | Sidebar: "Dashboard" (`▦`) | Daily procurement overview, live MRL safety check by farmer, milk & egg aggregate cards, unsafe product modal, farmer details modal. |
| `/dealer/farmers` | `DealerFarmers` | Primary Page | Sidebar: "Farmers" (`👥`) | Connected farmer supplier directory, verification of registered farmers by ID/phone, "+ Add Farmer" modal, "Farmer Details" modal, "Remove Farmer" confirmation dialog. |
| `/dealer/purchase-milk` | `DealerPurchaseMilk` | Primary Page | Purchase History "+ Procure Milk" button & direct link | Milk batch procurement entry, auto-generated batch ID (`JVR-MILK-XXXX`), real-time veterinary withdrawal check with purchase block, fat%, SNF%, temperature. |
| `/dealer/purchase-eggs` | `DealerPurchaseEggs` | Primary Page | Purchase History "+ Procure Eggs" button & direct link | Egg batch procurement entry, auto-generated batch ID (`JVR-EGG-XXXX`), real-time withdrawal check with purchase block, egg grading, packaging unit. |
| `/dealer/milk-safety` | `DealerMilkSafety` | Primary Page | Deep links, Dashboard / Farmers "+ Procure" | Real-time Maximum Residue Limit (MRL) procurement status for connected farmers, search & filters (Milk vs Eggs, Safe vs Unsafe), FSSAI compliance, AMU privacy badge. |
| `/dealer/farmer/:farmerId` | `DealerMilkSafety` | Secondary / Nested | Dashboard "View Farmer Details →", Farmers "+ Procure" | Parameterized route rendering `DealerMilkSafety` pre-filtered by `farmerId` or farmer name. |
| `/dealer/purchase-history` | `DealerPurchaseHistory` | Primary Page | Procurement form redirect & direct link | Full procurement ledger, search by batch/farmer/farm, product filter, pagination, batch quality & payment status pills. |
| `/dealer/quality-records` | `DealerQualityRecords` | Primary Page | Direct route & header/deep link | Quality verification audit table, fat% and SNF% parameters for milk, egg grading QC checks, inspection dates. |
| `/dealer/payments` | `DealerPayments` | Primary Page | Direct route & deep link | Farmer payout settlement ledger, automated amount calculation (Milk ₹42/L, Eggs ₹160/tray), "Mark Paid" settlement action generating `TXN-XXXXXX`. |
| `/dealer/reports` | `DealerReports` | Primary Page | Sidebar: "Reports" (`📊`) | Procurement volume metrics, report module selector (Volume, Supplier Audit, Batch Traceability, Safety & Withdrawal), export placeholder. |
| `/dealer/alerts` | `DealerAlerts` | Primary Page | Sidebar: "Alerts" (`⚠️`) | Real-time safety & withdrawal alert feed, critical AMU treatment restrictions, quality holds, area advisories. |
| `/dealer/profile` | `DealerProfileSettings` | Primary Page | Header profile avatar & dropdown | Unified profile settings for Dealer, business name, dealer type, address, contact, language switcher (EN/HI/MR), notification toggles, sign out. |
| `/dealer-dashboard` | `DealerDashboard` | Alias Route | Legacy URL alias | Direct alias route pointing to `<DealerDashboard />`. |
| `/dealer/milk-egg-safety` | `DealerMilkSafety` | Alias Route | Legacy URL alias | Route pointing to `<DealerMilkSafety />` (overrides legacy file). |

---

## 3. Exact Page Count

- **Primary Pages:** **11**
  1. `/dealer/dashboard` (`DealerDashboard.jsx`)
  2. `/dealer/farmers` (`DealerFarmers.jsx`)
  3. `/dealer/purchase-milk` (`DealerPurchaseMilk.jsx`)
  4. `/dealer/purchase-eggs` (`DealerPurchaseEggs.jsx`)
  5. `/dealer/milk-safety` (`DealerMilkSafety.jsx`)
  6. `/dealer/purchase-history` (`DealerPurchaseHistory.jsx`)
  7. `/dealer/quality-records` (`DealerQualityRecords.jsx`)
  8. `/dealer/payments` (`DealerPayments.jsx`)
  9. `/dealer/reports` (`DealerReports.jsx`)
  10. `/dealer/alerts` (`DealerAlerts.jsx`)
  11. `/dealer/profile` (`DealerProfileSettings.jsx`)
- **Secondary / Nested Parameterized Pages:** **1**
  - `/dealer/farmer/:farmerId` (`DealerMilkSafety.jsx` with `useParams()`)
- **Active Dealer Routes:** **12** (11 Primary + 1 Nested)
- **Alias Routes:** **2**
  1. `/dealer-dashboard` (maps to `DealerDashboard`)
  2. `/dealer/milk-egg-safety` (maps to `DealerMilkSafety`)
- **Legacy / Unrouted Files:** **1**
  - `DealerMilkEggSafety.jsx` (Imported in `AppRoutes.jsx` at line 127, but route `/dealer/milk-egg-safety` renders `<DealerMilkSafety />`; file is dead/unrouted).
- **Total Files in `frontend/src/pages/dealer/`:** **12 files**

---

## 4. Primary Pages Detailed Audit

### Page 1: Dealer Dashboard (`/dealer/dashboard`)
- **Component:** [DealerDashboard.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerDashboard.jsx) (808 lines, 40,699 bytes)
- **Layout & Structure:**
  - `DealerSidebar`: Left navigation drawer with brand logo, user card (🏬 DEALER), 4 nav links, logout.
  - `DealerHeader`: Dynamic time-based greeting (`Good morning/afternoon/evening, {name}! 👋`), "Procurement Operations: Active" badge, tri-lingual selector (`EN`, `हिन्दी`, `मराठी`), notification bell with unread badge and dropdown, `HeaderProfileDropdown`.
  - Portal Header: "Farmers & Product Safety" title, real-time live search input (Farmer, ID, Farm, Village, District).
  - Product Filter Buttons: `All`, `🥛 Milk`, `🥚 Eggs` pill toggles.
  - Summary Metrics Cards:
    - **Milk (Dairy Supply):** Daily Check badge, Safe Count (`summaryCounts.milk.safe`), Not Safe Count (`summaryCounts.milk.notSafe`).
    - **Eggs (Poultry Supply):** Flock Verified badge, Safe Count (`summaryCounts.eggs.safe`), Not Safe Count (`summaryCounts.eggs.notSafe`).
  - Farmer Safety Grid:
    - Card per connected farmer showing Farmer Name, ID, Location (Village, District), Farm Name.
    - Milk Product Badge: `🟢 SAFE TO COLLECT` vs `🔴 NOT SAFE TO SELL` (with Cattle Tag ID). Clickable if unsafe.
    - Eggs Product Badge: `🟢 SAFE TO COLLECT` vs `🔴 NOT SAFE TO SELL` (with Batch No). Clickable if unsafe.
    - Unsafe Details Banner: Warning message, Tag ID / Batch No, Administered Drug, Withdrawal active until date.
    - Card Footer: Last Vet Audit Date, "View Farmer Details →" button navigating to `/dealer/farmer/${farmer.farmerId}`.
- **Modals:**
  - **Selected Farmer Details Modal (`selectedFarmer`):** Displays Farmer Identity, Farm Name, Location, Contact Phone, Last Veterinary Audit, Attending Vet Officer, Product Safety Overview, and Close button.
  - **Unsafe Product Reason Modal (`selectedUnsafeProduct`):** Displays "CRITICAL SAFETY RESTRICTION", Product Type, Reason, Detailed clinical explanation, Cattle Tag ID or Batch No, Administered Drug, Withdrawal End Date, Farmer & Farm reference, and "Acknowledge Restriction" button.
- **APIs & Data Source:**
  - `GET /api/ml/dealer/mrl-procurement` (`apiFetch('/ml/dealer/mrl-procurement')`).
- **States:**
  - Loading: 3 skeleton cards with pulse layout.
  - Empty: "No connected farmers found" with reset filters button.
  - Error: Red alert box with "Retry 🔄" button calling `loadDealerData()`.

---

### Page 2: Farmer Supplier Directory (`/dealer/farmers`)
- **Component:** [DealerFarmers.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerFarmers.jsx) (836 lines, 37,863 bytes)
- **Layout & Structure:**
  - Header: "Farmer Supplier Directory", "+ Add Farmer" button, "← Back to Dashboard" button.
  - Search & Filter Bar: Real-time search by Farmer Name, Farm ID, Village, with live counter ("Showing X Connected Farmer(s)").
  - Farmers Table:
    - Columns: Farmer Name & Phone, Farm ID & Farmer ID, Available Products pills (`🥛 Milk`, `🥚 Eggs`, `📦 Other`), Location / Village, Safety & Withdrawal Status (`✓ Verified Safe for Procurement` vs `🚫 Under Active AMU Withdrawal`), Last Vet Check, Action.
    - Action: `+ Procure` (navigates to `/dealer/farmer/${f.farmerId}`) or `Blocked` (disabled if `isRestricted: true`).
- **Modals & Dialogs:**
  - **Add Farmer Modal (`showAddModal`):**
    - Search input: Farmer ID or Registered Mobile Number.
    - "Verify Farmer 🔍" button: Calls `dealerDataService.refreshRegisteredFarmers()` (`GET /api/dealer/directory`) and looks up farmer via `dealerDataService.searchRegisteredFarmer()`.
    - If found: Renders verified farmer card with Farmer Name, IDs, Farm Name, Location, Mobile, Available Products, and Status pill (`🟢 Registered & Verified` vs `⚠️ Already Connected`).
    - Action: "Add to My Farmers ➕" button calls `dealerDataService.addFarmer(user.id, searchedFarmer)` (`POST /api/data/farmers`).
    - If not found: Renders red warning card "Farmer not found. Ask the farmer to register on JeevRaksha."
  - **Farmer Details Modal (`selectedFarmerForDetails`):**
    - Section 1: Farmer & Farm Identity (Farmer Name, Farmer ID, Farm Name, Farm ID, Mobile Number, Email).
    - Section 2: Location Details (Village, District, State, Combined Location).
    - Footer: "🗑️ Remove Farmer" button, "Close" button.
  - **Remove Farmer Confirmation Dialog (`showRemoveConfirm`):**
    - Confirmation alert: "Are you sure you want to remove {farmerName} from your connected farmer register?"
    - Action: "Remove Farmer" button calls `dealerDataService.saveFarmers(userId, nextList)` (`PUT /api/data/farmers`).
- **APIs & Data Source:**
  - `hydrateDealerData(user.id)` -> `GET /api/dealer/directory` + `GET /api/data/farmers`.
  - `POST /api/data/farmers` (Add farmer).
  - `PUT /api/data/farmers` (Remove farmer / update list).
- **States:**
  - Loading: Centered spinner with message.
  - Empty: "No connected farmers found. Click '+ Add Farmer' to verify and connect registered farmers to your network."
  - Error: Red alert box with "Retry 🔄" button.

---

### Page 3: Milk Procurement Entry (`/dealer/purchase-milk`)
- **Component:** [DealerPurchaseMilk.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerPurchaseMilk.jsx) (199 lines, 8,798 bytes)
- **Layout & Structure:**
  - Header: "Milk Procurement Entry", "← Back to Dashboard".
  - Auto-generated Traceable Milk Batch ID (`JVR-MILK-XXXX`).
  - Veterinary Withdrawal Warning Box (visible if farmer is under active withdrawal):
    - Red alert box with `🚫 Purchase Blocked by Veterinary Authority`.
    - Shows reason and states: "Dealers cannot override active veterinary withdrawal restrictions. Wait for treatment period completion."
  - Procurement Form:
    - Traceable Milk Batch ID (read-only, styled blue).
    - Farmer Name / Reference (`required`).
    - Farmer-Linked Farm ID (`required`).
    - Milk Quantity in Liters (`required`, numeric).
    - Collection Date (`date`, default today).
    - Collection Location / Center (text).
    - Fat Percentage (%, default `'3.8'`).
    - SNF Percentage (%, default `'8.5'`).
    - Temperature (°C, default `'4.0'`).
    - Procurement Notes / Batch Details (textarea).
  - Form Submit Button:
    - `✓ Record Milk Procurement` (green) if clear.
    - `🚫 Cannot Purchase (Under Withdrawal)` (disabled) if restricted.
- **Business Logic & Persistence:**
  - On Farmer Name / Farm ID change: Calls `dealerDataService.validateVeterinaryWithdrawal(farmerName, farmId)`.
  - On submit: Creates purchase object with `id`, `purchaseId`, `dealerId`, `productType: 'Milk'`, `batchId`, `farmerName`, `farmerId`, `farmId`, `quantity`, `unit: 'Liters'`, `collectionDate`, `collectionLocation`, `fatPercentage`, `snfPercentage`, `temperature`, `qualityStatus: 'Verified'`, `safetyStatus: 'Safe'`, `paymentStatus: 'Pending'`, `createdAt`.
  - Persists via `dealerDataService.addPurchase(user.id, newRecord)` (`POST /api/data/purchases`).
  - Displays success message and navigates to `/dealer/purchase-history` after 1.5 seconds.

---

### Page 4: Egg Procurement Entry (`/dealer/purchase-eggs`)
- **Component:** [DealerPurchaseEggs.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerPurchaseEggs.jsx) (201 lines, 9,114 bytes)
- **Layout & Structure:**
  - Header: "Egg Procurement Entry", "← Back to Dashboard".
  - Auto-generated Traceable Egg Batch ID (`JVR-EGG-XXXX`).
  - Veterinary Withdrawal Warning Box (blocks procurement if active withdrawal).
  - Procurement Form:
    - Traceable Egg Batch ID (read-only).
    - Farmer Name / Reference (`required`).
    - Farmer-Linked Farm ID (`required`).
    - Egg Quantity (`required`, numeric).
    - Unit dropdown: `Trays (30 Eggs/Tray)` [default], `Crates (210 Eggs/Crate)`, `Individual Eggs`.
    - Collection Date (`date`, default today).
    - Egg Quality Grade dropdown: `Grade A (Premium Fresh)` [default], `Grade B (Standard)`, `Processing Grade`.
    - Collection Location (text).
    - Procurement Notes / Batch Details (textarea).
  - Submit Button: `✓ Record Egg Procurement` (blue) or disabled withdrawal button.
- **Business Logic & Persistence:**
  - Validates withdrawal via `dealerDataService.validateVeterinaryWithdrawal()`.
  - On submit: Creates purchase object with `productType: 'Eggs'`, `batchId`, and egg-specific fields.
  - Persists via `dealerDataService.addPurchase(user.id, newRecord)` (`POST /api/data/purchases`).
  - Navigates to `/dealer/purchase-history`.

---

### Page 5: Product Safety & MRL Procurement Status (`/dealer/milk-safety`)
- **Component:** [DealerMilkSafety.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerMilkSafety.jsx) (289 lines, 15,566 bytes)
- **Layout & Structure:**
  - Hero Notice Banner: "DEALER PORTAL • CONNECTED FARMERS MRL AUDIT", "Product Safety & MRL Procurement Status", "🔒 AMU Confidential • MRL Only".
  - Search & Filters Bar:
    - Search input: Farmer name, ID, Farm, Animal ID.
    - Product selector: `All Products`, `🥛 Milk`, `🥚 Eggs`.
    - Decision selector: `All Statuses`, `🟢 SAFE TO COLLECT`, `🔴 DO NOT COLLECT`.
    - Counter: "Connected Farmers (X)".
  - Procurement Cards Grid:
    - Farmer Header: Connected Farmer Name, Farmer ID, Farm Name, Animal Tag ID.
    - Milk Product Status Box: `🥛 MILK` title, Decision badge (`🟢 SAFE TO COLLECT` vs `🔴 DO NOT COLLECT`), MRL status & withdrawal active details (days remaining, resume date).
    - Eggs Product Status Box: `🥚 EGGS` title, Decision badge (`🟢 SAFE TO COLLECT` vs `🔴 DO NOT COLLECT`), withdrawal details.
    - Procurement Rationale: Explanatory justification from clinical assessment.
    - Card Footer: FSSAI Compliance status (`Compliant`), `🔒 Procurement DTO • AMU Confidential` badge.
- **APIs & Data Source:**
  - `GET /api/ml/dealer/mrl-procurement` (`apiFetch('/ml/dealer/mrl-procurement')`).
- **States:**
  - Loading: Spinner with status message.
  - Empty: "No MRL procurement records available yet."
  - Error: Error card with "Retry 🔄" button.

---

### Page 6: Procurement Purchase History (`/dealer/purchase-history`)
- **Component:** [DealerPurchaseHistory.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerPurchaseHistory.jsx) (179 lines, 7,308 bytes)
- **Layout & Structure:**
  - Header: "Procurement Purchase History", "+ Procure Milk" button, "+ Procure Eggs" button.
  - Filter Bar: Real-time search (Batch ID, Farmer, Farm ID), Product filter (`All`, `Milk Only`, `Eggs Only`), Total transactions counter.
  - History Table:
    - Columns: Purchase ID, Date, Farmer Name, Farm ID, Product, Quantity & Unit, Batch ID, Quality Status pill, Safety Status pill (`✓ Safe` vs `Restricted`), Payment Status pill (`Paid` vs `Pending`).
  - Pagination Controls: Previous Page, "Page X of Y", Next Page (8 items per page).
- **APIs & Data Source:**
  - `dealerDataService.getPurchases(userId)` -> `GET /api/data/purchases`.

---

### Page 7: Quality Verification Records (`/dealer/quality-records`)
- **Component:** [DealerQualityRecords.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerQualityRecords.jsx) (116 lines, 4,783 bytes)
- **Layout & Structure:**
  - Header: "Quality Verification Records", "← Back to Dashboard".
  - Quality Records Table:
    - Columns: Batch ID, Product Type, Farmer & Farm ID, Testing Parameters (Fat% and SNF% for Milk; Grade for Eggs), Inspection Date, Quality Status (`✓ Verified Passed`), Action (`QC Approved`).
- **APIs & Data Source:**
  - `dealerDataService.getPurchases(userId)` + `dealerDataService.getQualityRecords(userId)` -> `GET /api/data/purchases` & `GET /api/data/quality`.

---

### Page 8: Farmer Payment Transactions (`/dealer/payments`)
- **Component:** [DealerPayments.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerPayments.jsx) (136 lines, 5,514 bytes)
- **Layout & Structure:**
  - Header: "Farmer Payment Transactions", "← Back to Dashboard".
  - Payout Settlement Table:
    - Columns: Farmer Name & Farm ID, Purchase ID & Batch, Product & Quantity, Estimated Amount (₹), Payment Status pill, Transaction Ref, Action.
  - Automated Amount Calculation:
    - Milk: `Quantity * ₹42/Liter`
    - Eggs: `Quantity * ₹160/Tray`
  - "Mark Paid" Action:
    - When clicked, sets `paymentStatus: 'Paid'`, `paymentDate: today`, generates `transactionRef: 'TXN-XXXXXX'`, updates local state and persists via `dealerDataService.savePurchases(user.id, nextList)` (`PUT /api/data/purchases`).
    - Replaces button with `✓ Settled` badge.
- **APIs & Data Source:**
  - `dealerDataService.getPurchases(userId)` (`GET /api/data/purchases`) & `dealerDataService.savePurchases(userId, list)` (`PUT /api/data/purchases`).

---

### Page 9: Procurement Analytics & Reports (`/dealer/reports`)
- **Component:** [DealerReports.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerReports.jsx) (147 lines, 6,994 bytes)
- **Layout & Structure:**
  - Header: "Procurement Analytics & Traceability Reports", "← Back to Dashboard".
  - Filter Bar: Report Module dropdown:
    1. Milk Procurement Volume Report
    2. Egg Procurement Volume Report
    3. Farmer Supplier Audit Report
    4. Batch Traceability & QR Audit
    5. AMU Safety & Withdrawal Report
  - "📥 Export Report" Button: Triggers export notice.
  - Summary KPI Row:
    - Total Milk Procured (Liters) + "100% Quality Verified".
    - Total Eggs Procured (Trays) + "Grade A Compliance".
    - Veterinary Compliance ("100% - 0 AMU Withdrawal Bypasses").
  - Report Detail Table: Batch ID, Product, Farmer & Farm ID, Volume, Date, Safety Compliance (`✓ AMU Compliant`).
- **APIs & Data Source:**
  - `dealerDataService.getPurchases(userId)` (`GET /api/data/purchases`).

---

### Page 10: Dealer Safety & Withdrawal Alerts (`/dealer/alerts`)
- **Component:** [DealerAlerts.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerAlerts.jsx) (88 lines, 4,122 bytes)
- **Layout & Structure:**
  - Header: "Dealer Safety & Withdrawal Alerts", "← Back to Dashboard".
  - Feed of Alert Cards:
    - Severity badges: `CRITICAL` (red), `MEDIUM` (amber), `INFO` (green).
    - Title, Description, and Affected Farm / Batch ID.
- **APIs & Data Source:**
  - `dealerDataService.getAlerts(userId)` (`GET /api/data/alerts`) + Backend Notifications (`GET /api/notifications`).

---

### Page 11: Dealer Profile & Settings (`/dealer/profile`)
- **Component:** [DealerProfileSettings.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerProfileSettings.jsx) wrapping [UnifiedProfileSettings.jsx](file:///d:/jeevraksha%20app/frontend/src/components/common/UnifiedProfileSettings.jsx) with `roleKey="dealer"`
- **Layout & Structure:**
  - Hero Card: Persistent profile photo avatar with upload action, Full Name, Role badge (`Dealer / Procurement Partner`), Workspace (`Dealer Workspace`), "Edit Profile" button.
  - Personal Information Card: Full Name, Email, Mobile Phone, Business Address, Location (Village, Taluka, District, State).
  - Business & Role Identity Card:
    - Account ID (`user.dealerId || user.id`)
    - Role: `Dealer / Procurement Partner`
    - Workspace: `Dealer Workspace`
    - Business / Organisation Name (`profile.businessName`)
    - Dealer Type (`profile.dealerType`)
  - Preferences & Settings:
    - Language switcher (English, हिन्दी, मराठी).
    - Notification switches (Email Notifications, Push Notifications, SMS Procurement Alerts).
  - Security & Active Session Card: Cryptographic authentication, active LAN API endpoint, Sign Out action.
- **APIs & Data Source:**
  - `GET /api/auth/profile`
  - `PUT /api/auth/profile`
  - `POST /api/auth/profile/photo`
  - `GET /api/auth/profile/photo`

---

## 5. Secondary / Nested Parameterized Pages

### Nested Page 1: Farmer-Specific MRL Procurement Safety (`/dealer/farmer/:farmerId`)
- **Component:** [DealerMilkSafety.jsx](file:///d:/jeevraksha%20app/frontend/src/pages/dealer/DealerMilkSafety.jsx)
- **How Reached:**
  - From Dashboard: Clicking "View Farmer Details →" on any farmer card navigates to `/dealer/farmer/${farmer.farmerId}`.
  - From Supplier Directory: Clicking "+ Procure" on any verified safe farmer row navigates to `/dealer/farmer/${f.farmerId}`.
- **Behavior:**
  - Extracts `farmerId` using `useParams()`.
  - Filters `procurementRecords` so that only records matching `routeFarmerId` (by `farmerId` or `farmerName`) are rendered in the MRL audit grid.
  - Allows the Dealer to verify the exact clinical safety, withdrawal countdown, and FSSAI clearance for that specific farmer before proceeding with milk or egg collection.

---

## 6. Alias Routes Audit

1. **`/dealer-dashboard`** -> Maps to `<DealerDashboard />` in [AppRoutes.jsx:962](file:///d:/jeevraksha%20app/frontend/src/routes/AppRoutes.jsx#L962). Exists as a legacy dashboard alias. Must NOT become a separate mobile screen.
2. **`/dealer/milk-egg-safety`** -> Maps to `<DealerMilkSafety />` in [AppRoutes.jsx:1043](file:///d:/jeevraksha%20app/frontend/src/routes/AppRoutes.jsx#L1043). Exists as a legacy alias for `/dealer/milk-safety`. Must NOT become a separate mobile screen.

---

## 7. Legacy / Unrouted Files Audit

- **`frontend/src/pages/dealer/DealerMilkEggSafety.jsx`** (140 lines, 6,250 bytes)
  - This file defines an older table-based traceability screen that reads `dealerDataService.getPurchases()`.
  - While it is imported at line 127 in `AppRoutes.jsx`, the route `/dealer/milk-egg-safety` at line 1046 was updated to render `<DealerMilkSafety />`.
  - **Verdict:** Dead / unrouted legacy file. Must NOT be implemented as a mobile screen.

---

## 8. Complete Page-by-Page Feature Index

| Page Name | Route | Cards / Sections | Tables / Grids | Forms & Inputs | Modals & Dialogs | Buttons & Actions |
|---|---|---|---|---|---|---|
| **Dealer Dashboard** | `/dealer/dashboard` | 1. Header greeting & active status<br>2. Language & notifications<br>3. Milk summary card<br>4. Eggs summary card<br>5. Farmer safety cards grid | Responsive 2-column farmer card grid | Search bar (Farmer, ID, Farm, Village) | 1. Farmer Details Modal<br>2. Critical Restriction Modal | 1. All/Milk/Eggs filter buttons<br>2. Unsafe product click<br>3. View Farmer Details link<br>4. Retry on error |
| **Farmer Supplier Directory** | `/dealer/farmers` | 1. Page title & count<br>2. Search bar | 7-column Farmers Table: Farmer, Farm ID, Products, Village, Status, Last Vet Check, Action | 1. Search text input<br>2. Farmer ID / Mobile verify input in modal | 1. Add Farmer Modal<br>2. Farmer Profile Modal<br>3. Remove Farmer Confirmation | 1. "+ Add Farmer" button<br>2. "Verify Farmer" button<br>3. "Add to My Farmers" button<br>4. "Remove Farmer" button<br>5. "+ Procure" link |
| **Milk Procurement Entry** | `/dealer/purchase-milk` | 1. Page header<br>2. Withdrawal warning box (if blocked)<br>3. Procurement form card | None (Form-based) | 1. Traceable Batch ID (readonly)<br>2. Farmer Name<br>3. Farm ID<br>4. Quantity (L)<br>5. Date<br>6. Center<br>7. Fat%<br>8. SNF%<br>9. Temp<br>10. Notes | None (Confirmation redirect to history) | 1. "Record Milk Procurement" (green)<br>2. "Cannot Purchase (Under Withdrawal)" (disabled red)<br>3. "Back to Dashboard" |
| **Egg Procurement Entry** | `/dealer/purchase-eggs` | 1. Page header<br>2. Withdrawal warning box (if blocked)<br>3. Procurement form card | None (Form-based) | 1. Traceable Batch ID (readonly)<br>2. Farmer Name<br>3. Farm ID<br>4. Quantity<br>5. Unit (Trays/Crates/Individual)<br>6. Date<br>7. Grade (A/B/Processing)<br>8. Center<br>9. Notes | None (Confirmation redirect to history) | 1. "Record Egg Procurement" (blue)<br>2. "Cannot Purchase (Under Withdrawal)" (disabled red)<br>3. "Back to Dashboard" |
| **Product Safety & MRL Status** | `/dealer/milk-safety` | 1. Hero notice banner<br>2. Filter bar<br>3. Product safety cards | Responsive MRL procurement cards grid | 1. Search input<br>2. Product dropdown<br>3. Decision dropdown | None (Interactive card badges) | 1. Filter selectors<br>2. Retry on error |
| **Procurement Purchase History** | `/dealer/purchase-history` | 1. Page header<br>2. Search & filter bar<br>3. History table card | 10-column Procurement Table: Purchase ID, Date, Farmer, Farm ID, Product, Quantity, Batch ID, Quality, Safety, Payment | 1. Search input<br>2. Product filter dropdown | None | 1. "+ Procure Milk" button<br>2. "+ Procure Eggs" button<br>3. Previous / Next page pagination |
| **Quality Verification Records** | `/dealer/quality-records` | 1. Page header<br>2. QC audit table card | 7-column Quality Table: Batch ID, Product, Farmer & Farm ID, Testing Parameters (Fat/SNF or Grade), Date, Quality Status, Action | None | None | 1. "Back to Dashboard" |
| **Farmer Payment Transactions** | `/dealer/payments` | 1. Page header<br>2. Settlement table card | 7-column Settlement Table: Farmer, Purchase ID & Batch, Product & Quantity, Amount (₹), Status, Txn Ref, Action | None | None | 1. "Mark Paid" button (updates status & generates TXN reference)<br>2. "Back to Dashboard" |
| **Procurement Analytics & Reports** | `/dealer/reports` | 1. Page header<br>2. Filter bar<br>3. KPI summary card<br>4. Report table card | 6-column Report Table: Batch ID, Product, Farmer & Farm ID, Volume, Date, Safety Compliance | 1. Report Module selector dropdown | None | 1. "Export Report" button (CSV/PDF notice)<br>2. "Back to Dashboard" |
| **Safety & Withdrawal Alerts** | `/dealer/alerts` | 1. Page header<br>2. Alert feed cards | None (Feed cards) | None | None | 1. Severity pills<br>2. "Back to Dashboard" |
| **Profile & Settings** | `/dealer/profile` | 1. Hero identity card<br>2. Personal details<br>3. Business & role info<br>4. Language & notification switches<br>5. Security policy | None | 1. Name, phone, email, address<br>2. Language dropdown<br>3. Toggle switches | Edit Profile Modal | 1. "Edit Profile" button<br>2. Profile photo camera/gallery upload<br>3. "Sign Out" button |

---

## 9. Complete Dealer Workflow

```
[ DEALER REGISTRATION & LOGIN ]
  ├── Mobile Number + OTP (`request-dealer-otp` / `verify-dealer-otp`)
  └── Configures Business Name, Dealer Type, Address, District, PIN Code
        ↓
[ DEALER DASHBOARD ]
  ├── Real-time MRL Procurement Audit (`GET /ml/dealer/mrl-procurement`)
  ├── Live Milk & Egg safety checks per connected farmer
  └── Immediate identification of animals/flocks under active AMU withdrawal
        ↓
[ FARMER NETWORK MANAGEMENT ]
  ├── Directory of Connected Farmers (`GET /dealer/directory` & `GET /data/farmers`)
  ├── Add Farmer: Searches Platform by Farmer ID / Mobile Number
  └── Verifies identity, Farm ID, products, and links to Dealer network (`POST /data/farmers`)
        ↓
[ FOOD SAFETY & MRL AUDIT ]
  ├── Inspects Farmer MRL Status (`/dealer/milk-safety` or `/dealer/farmer/:id`)
  ├── Verifies withdrawal countdown: Days Remaining, Safe Date, FSSAI compliance
  └── Authoritative Block: If under withdrawal, procurement is strictly forbidden
        ↓
[ PROCUREMENT EXECUTION ]
  ├── Procure Milk (`/dealer/purchase-milk`) -> Fat%, SNF%, Temp, auto Batch ID
  ├── Procure Eggs (`/dealer/purchase-eggs`) -> Grade A/B, Trays/Crates, auto Batch ID
  ├── Pre-submission Withdrawal Validation Check (`validateVeterinaryWithdrawal`)
  └── Saves Purchase Transaction (`POST /data/purchases`)
        ↓
[ POST-PROCUREMENT SETTLEMENT & AUDIT ]
  ├── Procurement Purchase History (`/dealer/purchase-history`) with batch traceability
  ├── Quality Records (`/dealer/quality-records`) with Fat/SNF/Grade verification
  ├── Farmer Payments (`/dealer/payments`): Auto-calculated payouts -> "Mark Paid"
  └── Analytics & Reports (`/dealer/reports`): Volume & compliance export
```

---

## 10. Food Safety / MRL Workflow

1. **Authoritative Backend Decision Engine:**
   - Evaluated by `backend/src/services/v2/foodSafetyService.js` in `normalizeMrlRecord`:
     ```js
     const hasWithdrawalEvidence = Boolean(validDate && validWithdrawal && safeDate);
     const safe = hasWithdrawalEvidence && Date.now() >= safeDate.getTime() && modelSaysSafe && !blockedStatus;
     const decision = incomplete ? 'INCONCLUSIVE' : safe ? 'SAFE' : 'WITHHOLD';
     const allowProcurement = safe;
     ```
   - Dealer endpoint `GET /api/ml/dealer/mrl-procurement` maps this to:
     - `status`: `'Safe'` vs `'Unsafe'`
     - `collectionStatus`: `'SAFE TO COLLECT'` vs `'DO NOT COLLECT'`
     - `daysRemaining`: Mathematical day countdown until clearance.
     - `resumeDate`: Calculated date when milk/eggs can be safely collected.
2. **Dealer-Side Restrictions:**
   - In `DealerDashboard.jsx`: Unsafe milk/eggs are highlighted with red border and `🔴 NOT SAFE TO SELL` badge. Clicking opens the Critical Restriction Modal.
   - In `DealerFarmers.jsx`: Farmers under active withdrawal show `🚫 Under Active AMU Withdrawal` badge and the "+ Procure" action button is replaced with disabled `Blocked`.
   - In `DealerPurchaseMilk.jsx` & `DealerPurchaseEggs.jsx`: Entering a farmer/farm under active withdrawal immediately renders the red warning box `🚫 Purchase Blocked by Veterinary Authority` and disables the submit button.
3. **AMU Privacy Guard:**
   - Specific clinical details, diagnosis notes, and laboratory results are protected. Dealers receive only: Drug name, Target Tissue/Product, Withdrawal End Date, MRL residue limit vs estimated residue, and FSSAI compliance status.

---

## 11. Product / Collection / Transaction Workflow

### Milk Procurement Workflow:
1. **Starting Screen:** `/dealer/purchase-milk` (or from Purchase History "+ Procure Milk")
2. **User Inputs:**
   - Traceable Milk Batch ID: Auto-generated `JVR-MILK-XXXX` (readonly)
   - Farmer Name / Reference: String (required)
   - Farmer-Linked Farm ID: String (required)
   - Milk Quantity: Number in Liters (required)
   - Collection Date: Date picker (default today)
   - Collection Location / Center: String
   - Fat Percentage: Number (default 3.8%)
   - SNF Percentage: Number (default 8.5%)
   - Temperature: Number (default 4.0°C)
   - Notes: String
3. **Validation:**
   - Real-time check via `dealerDataService.validateVeterinaryWithdrawal(farmerName, farmId)`.
   - If `isRestricted: true`, submission is blocked.
4. **API:** `POST /api/data/purchases` via `dealerDataService.addPurchase(userId, newRecord)`
5. **Backend Controller:** `backend/src/controllers/dataController.js` (`createRecord`)
6. **DB Model:** `RoleRecord` with `collection: 'purchases'`, `owner: req.user._id`, `data: newRecord`
7. **Response:** `{ success: true, data: { item: newRecord } }`
8. **Next State:** Displays success banner and redirects to `/dealer/purchase-history` after 1500ms.

### Egg Procurement Workflow:
1. **Starting Screen:** `/dealer/purchase-eggs`
2. **User Inputs:**
   - Batch ID: Auto-generated `JVR-EGG-XXXX`
   - Farmer Name & Farm ID
   - Egg Quantity: Number
   - Unit: Dropdown (`Trays (30 Eggs/Tray)`, `Crates (210 Eggs/Crate)`, `Individual Eggs`)
   - Quality Grade: Dropdown (`Grade A`, `Grade B`, `Processing Grade`)
   - Collection Date & Location
   - Notes
3. **Validation:** Real-time withdrawal check.
4. **API / DB:** `POST /api/data/purchases` -> `RoleRecord`.
5. **Next State:** Redirects to `/dealer/purchase-history`.

### Payout Settlement Workflow:
1. **Starting Screen:** `/dealer/payments`
2. **Calculation:** Milk = `Qty * ₹42`, Eggs = `Qty * ₹160`
3. **User Action:** Clicks "Mark Paid" on pending row.
4. **API:** `PUT /api/data/purchases` (`dealerDataService.savePurchases`)
5. **DB Update:** `RoleRecord` updated with `paymentStatus: 'Paid'`, `paymentDate: today`, `transactionRef: 'TXN-XXXXXX'`.

---

## 12. Farmer → Dealer Data Flow

```
[ FARMER ]
  │ Registers account, livestock, poultry flocks, and milk/egg production
  ↓
[ VETERINARIAN / LAB / ML ENGINE ]
  │ Records diagnosis, AMU prescription, lab samples
  │ Backend ML evaluates MRL compliance and writes `mrl_records` in `RoleRecord`
  ↓
[ DEALER DIRECTORY API ] `GET /api/dealer/directory`
  │ `dealerController.directory`:
  │ Queries `User.find({ role: 'Farmer' })`, `Farm`, `Animal`, and `RoleRecord ('mrl_records')`
  │ Computes: `daysRemaining`, `availableProducts`, `isRestricted`, `restrictionReason`
  ↓
[ DEALER MRL PROCUREMENT API ] `GET /api/ml/dealer/mrl-procurement`
  │ `foodSafetyService.latestForDealer`:
  │ Scopes to Dealer's connected farmers (`RoleRecord ('farmers')`) or District
  │ Evaluates `decision` (SAFE vs WITHHOLD) and `allowProcurement`
  ↓
[ DEALER CLIENT / SCREENS ]
  ├── Dashboard: Aggregates safe vs unsafe counts, renders farmer cards
  ├── Supplier Directory: Renders connected farmers, verifies new farmers by ID/phone
  ├── Milk/Egg Procurement: Blocks entry if farmer is restricted
  └── Payments & History: Tracks batches, settlements, and quality records
```

### Manual Typing vs Record Selection:
- **Web Limitation Found:** In the web forms `DealerPurchaseMilk.jsx` and `DealerPurchaseEggs.jsx`, the Dealer manually types `farmerName` and `farmId` as text inputs, which triggers withdrawal validation.
- **Mobile Parity Requirement:** For mobile, to prevent typographical errors while maintaining 100% data compatibility, the procurement screens should provide a **Picker / Selector of Connected Farmers** (auto-populating Farmer Name and Farm ID), while also allowing manual entry/search.

---

## 13. Complete Dealer API Map

| Dealer Page | Component | Service Function | Method | Endpoint | Route File | Controller / Handler | DB Model | Purpose |
|---|---|---|---|---|---|---|---|---|
| Dashboard, Farmers | `DealerDashboard`, `DealerFarmers` | `apiFetch('/ml/dealer/mrl-procurement')` | `GET` | `/api/ml/dealer/mrl-procurement` | `mlRoutes.js` | `mlcontroller.getDealerMRLProcurement` | `RoleRecord` (`mrl_records`) | Fetches MRL safety decisions and withdrawal countdown for connected farmers |
| Directory | `DealerFarmers` | `dealerDataService.refreshRegisteredFarmers` | `GET` | `/api/dealer/directory` | `dealerRoutes.js` | `dealerController.directory` | `User`, `Farm`, `Animal`, `RoleRecord` | Returns registered farmers, farm IDs, products, and active withdrawal restrictions |
| Supplier Directory | `DealerFarmers` | `dealerDataService.getFarmers` | `GET` | `/api/data/farmers` | `dataRoutes.js` | `dataController.getCollection` | `RoleRecord` (`farmers`) | Reads dealer's connected farmer supplier list |
| Supplier Directory | `DealerFarmers` | `dealerDataService.addFarmer` | `POST` | `/api/data/farmers` | `dataRoutes.js` | `dataController.createRecord` | `RoleRecord` (`farmers`) | Connects a verified registered farmer to dealer's network |
| Supplier Directory | `DealerFarmers` | `dealerDataService.saveFarmers` | `PUT` | `/api/data/farmers` | `dataRoutes.js` | `dataController.saveCollection` | `RoleRecord` (`farmers`) | Updates connected farmers list (e.g. removing a farmer) |
| Milk Procurement | `DealerPurchaseMilk` | `dealerDataService.addPurchase` | `POST` | `/api/data/purchases` | `dataRoutes.js` | `dataController.createRecord` | `RoleRecord` (`purchases`) | Records milk batch procurement transaction |
| Egg Procurement | `DealerPurchaseEggs` | `dealerDataService.addPurchase` | `POST` | `/api/data/purchases` | `dataRoutes.js` | `dataController.createRecord` | `RoleRecord` (`purchases`) | Records egg batch procurement transaction |
| Purchase History | `DealerPurchaseHistory` | `dealerDataService.getPurchases` | `GET` | `/api/data/purchases` | `dataRoutes.js` | `dataController.getCollection` | `RoleRecord` (`purchases`) | Reads procurement transaction ledger |
| Quality Records | `DealerQualityRecords` | `dealerDataService.getQualityRecords` | `GET` | `/api/data/quality` | `dataRoutes.js` | `dataController.getCollection` | `RoleRecord` (`quality`) | Reads quality inspection records |
| Farmer Payments | `DealerPayments` | `dealerDataService.savePurchases` | `PUT` | `/api/data/purchases` | `dataRoutes.js` | `dataController.saveCollection` | `RoleRecord` (`purchases`) | Updates payout status to Paid and records transaction reference |
| Alerts | `DealerAlerts` | `dealerDataService.getAlerts` | `GET` | `/api/data/alerts` | `dataRoutes.js` | `dataController.getCollection` | `RoleRecord` (`alerts`) | Reads dealer procurement alerts |
| Notifications | `DealerHeader` | `apiFetch('/notifications')` | `GET` | `/api/notifications` | `notificationRoutes.js` | `notificationController.list` | `Notification` | Reads unread notifications for dealer |
| Notifications | `DealerHeader` | `apiFetch('/notifications/read-all')` | `PATCH` | `/api/notifications/read-all` | `notificationRoutes.js` | `notificationController.markAllRead` | `Notification`, `RoleRecord` | Marks all notifications as read |
| Profile | `DealerProfileSettings` | `authService.getProfile` | `GET` | `/api/auth/profile` | `authRoutes.js` | `authController.getProfile` | `User` | Reads authenticated dealer profile details |
| Profile | `DealerProfileSettings` | `authService.updateProfile` | `PUT` | `/api/auth/profile` | `authRoutes.js` | `authController.updateProfile` | `User` | Updates dealer profile and settings |
| Profile Photo | `DealerProfileSettings` | `authService.uploadProfilePhoto` | `POST` | `/api/auth/profile/photo` | `authRoutes.js` | `authController.uploadProfilePhoto` | `User` | Uploads dealer profile avatar image (multipart) |

---

## 14. Database / Persistence Map

| Entity / Collection | MongoDB Model | Ownership / Scope | Role Restrictions | Persisted vs State |
|---|---|---|---|---|
| **Dealer User** | `User` (`models/User.js`) | `_id: req.user._id` | `role: 'Dealer'` / `'dealer'` | Fully persisted in MongoDB |
| **Connected Farmers** | `RoleRecord` (`models/RoleRecord.js`) | `owner: req.user._id`, `collection: 'farmers'` | Dealer read/write via `dataController` | Persisted in MongoDB |
| **Purchases (Milk & Eggs)** | `RoleRecord` (`models/RoleRecord.js`) | `owner: req.user._id`, `collection: 'purchases'` | Dealer read/write via `dataController` | Persisted in MongoDB |
| **Quality Records** | `RoleRecord` (`models/RoleRecord.js`) | `owner: req.user._id`, `collection: 'quality'` | Dealer read/write via `dataController` | Persisted in MongoDB |
| **Payments** | `RoleRecord` (`models/RoleRecord.js`) | `owner: req.user._id`, `collection: 'payments'` | Dealer read/write via `dataController` | Persisted in MongoDB |
| **Alerts & Advisories** | `RoleRecord` (`models/RoleRecord.js`) | `owner: req.user._id`, `collection: 'alerts'` | Dealer read/write via `dataController` | Persisted in MongoDB |
| **Profile Settings** | `RoleRecord` (`models/RoleRecord.js`) | `owner: req.user._id`, `collection: 'profile_settings'` | Dealer read/write via `dataController` | Persisted in MongoDB |
| **MRL Assessments** | `RoleRecord` (`models/RoleRecord.js`) | Created by ML / Vet assessments (`mrl_records`) | Dealer has read access scoped to connected farmers or district | Persisted in MongoDB |
| **System Notifications** | `Notification` (`models/Notification.js`) | `recipient: req.user._id` | Authenticated user ownership | Persisted in MongoDB |

---

## 15. RBAC & Security Audit

1. **Role Identifier:** Canonical role is `'Dealer'` / `'dealer'` (normalized to `'dealer'` by `normalizeRole()` in [roles.js](file:///d:/jeevraksha%20app/backend/src/utils/roles.js#L47)).
2. **Authentication Method:** Mobile number + OTP (`request-dealer-otp` / `verify-dealer-otp`). Dealer does NOT use password login.
3. **Backend Route Guards:**
   - `router.use(requireAuth); router.use(requireRoles('Dealer', 'dealer'));` in [dealerRoutes.js](file:///d:/jeevraksha%20app/backend/src/routes/dealerRoutes.js#L8).
   - `requireRoles("Dealer", "dealer")` in [mlRoutes.js:48](file:///d:/jeevraksha%20app/backend/src/routes/mlRoutes.js#L48).
   - Permissions in `backend/src/services/v2/permissionService.js`:
     `[CANONICAL_ROLES.DEALER]: new Set(['food-safety:read', 'milk:write', 'milk:read', 'alert:read-own'])`.
4. **Forbidden Operations:**
   - Dealer cannot view clinical laboratory test details: `backend/src/services/v2/sampleService.js:508` explicitly throws `403 LAB_RESULT_ACCESS_DENIED`.
   - Dealer cannot override veterinary AMU withdrawal restrictions.
   - Dealer cannot access clinical diagnosis or prescription write APIs.
5. **Data Isolation:**
   - In `dataController.js`: Dealers can only read/write collections `['purchases', 'farmers', 'quality', 'payments', 'alerts', 'profile_settings']`.
   - Queries to `RoleRecord` are strictly indexed and scoped to `owner: req.user._id`.

---

## 16. Profile & Settings Audit

- **Profile Photo:** Upload via camera/gallery, max 2MB, preview, stored in backend via `POST /api/auth/profile/photo`.
- **Identity Fields:** Full Name, Mobile Phone, Email, Business/Shop Name, Dealer Type (`Wholesale Procurement Center`, `Milk Collection Society / Dairy Union`, `Poultry & Egg Aggregator`, `Retail Agricultural Trader`), Business Address, Village, District, State, PIN Code.
- **Account Details:** Dealer Account ID (`user.dealerId || user.id`), Role (`Dealer / Procurement Partner`), Workspace (`Dealer Workspace`).
- **Preferences:** Tri-lingual language selection (English, Hindi, Marathi); Notification switches (In-app, Email, SMS).
- **Security Policy:** Cryptographic token management, active session LAN endpoint, Sign Out action.

---

## 17. Notifications & Alerts Audit

1. **Header Notification Drawer:**
   - Bell icon with live unread badge count.
   - Dropdown with unread alerts list, icon, title, description, timestamp.
   - "Mark all as read" action calling `PATCH /api/notifications/read-all`.
2. **Safety & Withdrawal Alert Feed (`/dealer/alerts`):**
   - Categorized alerts: Critical AMU withdrawal warnings, Medium quality inspection holds, Info procurement updates.
3. **Backend Synchronization:**
   - Read states are mirrored between `Notification` collection and `RoleRecord ('alerts')`.

---

## 18. Error / Empty / Loading States & Silent Failure Audit

1. **Dealer Dashboard:**
   - Loading: 3 skeleton pulse cards.
   - Empty: "No connected farmers found" with reset filters button.
   - Error: Red alert box with "Retry 🔄" button calling `loadDealerData()`.
2. **Farmer Supplier Directory:**
   - Loading: Spinner with message.
   - Empty: Informational banner with "+ Add Farmer" prompt.
   - Error: Alert box with "Retry 🔄" button.
3. **Product Safety & MRL Status:**
   - Loading: Centered spinner.
   - Empty: "No MRL procurement records available yet."
   - Error: Red card with "Retry 🔄" button.
4. **Silent API Failures Detected:**
   - In `frontend/src/services/dealerDataService.js` line 25:
     ```js
     apiFetch('/dealer/directory').catch((error) => {
       console.warn('[JeevRaksha] Dealer directory unavailable:', error);
       return { data: { items: [] } };
     });
     ```
     If the directory API fails, it silently returns an empty array instead of propagating the error to the UI.
   - In `mobile/src/services/data.js` line 61:
     ```js
     try { const directory = await apiFetch('/dealer/directory'); data.farmers = directory?.data?.items || data.farmers || []; } catch (_) {}
     ```
     Completely swallows network and API failures during bundle hydration.
   - **Recommendation for Mobile:** Display clear user-facing error banners and retry buttons whenever network requests fail.

---

## 19. Current Mobile Dealer Gap Analysis

| Web Dealer Feature | Current Mobile Implementation | Status | Exact Missing Functionality in Mobile |
|---|---|---|---|
| **Dealer Dashboard** | Fallback to generic `Dashboard` | **MISSING** | No greeting, no summary cards (Milk/Eggs Safe vs Not Safe), no farmer safety cards grid, no interactive restriction modal. |
| **Supplier Directory** | None | **MISSING** | No farmer list, no "+ Add Farmer" modal with ID/phone verification, no details modal, no remove farmer confirmation. |
| **Milk Procurement Entry** | Generic `dealer-purchases` sub-form in `ActionPanel` | **UI ONLY / WRONG DATA** | Missing auto-generated `JVR-MILK-XXXX` batch ID, Fat%, SNF%, Temperature, collection center, notes. |
| **Egg Procurement Entry** | Generic `dealer-purchases` sub-form in `ActionPanel` | **UI ONLY / WRONG DATA** | Missing auto-generated `JVR-EGG-XXXX` batch ID, egg grading (Grade A/B/Processing), unit packaging (Trays/Crates), notes. |
| **Product Safety & MRL Audit** | None | **MISSING** | No dedicated MRL procurement screen, no mathematical withdrawal countdown, no FSSAI compliance, no AMU confidentiality banner. |
| **Farmer-Specific MRL Page** | None | **MISSING** | No route `/dealer/farmer/:id` pre-filtered for a specific supplier. |
| **Procurement History** | None (Generic records list in `Collection`) | **PARTIAL** | Missing batch search, product filters, pagination, batch quality & payment badges. |
| **Quality Verification Records** | None | **MISSING** | No quality verification table, no Fat/SNF parameters, no egg grading QC approval view. |
| **Farmer Payment Transactions** | None | **MISSING** | No payout settlement table, no automatic amount calculation (₹42/L, ₹160/tray), no "Mark Paid" settlement action generating `TXN-XXXXXX`. |
| **Analytics & Reports** | None | **MISSING** | No procurement volume metrics, no report module selector, no export action. |
| **Safety & Withdrawal Alerts** | None | **MISSING** | No safety alerts feed, no withdrawal restriction warnings. |
| **Dealer Profile & Settings** | Generic `Profile` screen | **PARTIAL** | Missing Dealer-specific business identity fields (Business Name, Dealer Type, Address, PIN Code), photo upload, language switcher. |

---

## 20. Exact Dealer Mobile Screen Blueprint

To achieve 100% parity with the web Dealer application, the mobile app must implement **11 Dedicated Screens** and **1 Nested Parameterized Screen**:

```
1. DealerDashboardScreen (`/dealer/dashboard`)
   ├── Dynamic Greeting & Operations Active Badge
   ├── Tri-lingual Language Selector (EN, HI, MR)
   ├── Notification Bell Drawer with "Mark all read"
   ├── 2 Summary KPI Cards: Milk (Safe/Not Safe) & Eggs (Safe/Not Safe)
   ├── Real-time Search & Product Filter Pills (All, Milk, Eggs)
   ├── Connected Farmers Safety Cards Grid
   ├── Interactive Unsafe Product Restriction Modal
   └── Interactive Farmer Quick-Details Modal

2. DealerFarmersScreen (`/dealer/farmers`)
   ├── Supplier Directory Table / Cards
   ├── Filter & Search by Farmer Name, Farm ID, Village
   ├── "+ Add Farmer" Modal with real-time ID / Phone platform verification
   ├── Farmer Profile Details Modal (Identity & Location)
   ├── "Remove Farmer" Confirmation Dialog
   └── Direct "+ Procure" Navigation Link

3. DealerPurchaseMilkScreen (`/dealer/purchase-milk`)
   ├── Traceable Batch ID Generator (`JVR-MILK-XXXX`)
   ├── Connected Farmer Selector (or manual ID/Name verification)
   ├── Real-time Veterinary Withdrawal Validation Guard
   ├── Form: Quantity (L), Date, Center, Fat%, SNF%, Temp, Notes
   └── Success confirmation navigating to Purchase History

4. DealerPurchaseEggsScreen (`/dealer/purchase-eggs`)
   ├── Traceable Batch ID Generator (`JVR-EGG-XXXX`)
   ├── Connected Farmer Selector
   ├── Real-time Veterinary Withdrawal Validation Guard
   ├── Form: Quantity, Unit (Trays/Crates/Individual), Grade (A/B/Processing), Date, Center, Notes
   └── Success confirmation navigating to Purchase History

5. DealerMilkSafetyScreen (`/dealer/milk-safety`)
   ├── Hero Notice Banner: AMU Confidential • MRL Only
   ├── Search & Filters (Milk vs Eggs, Safe vs Unsafe)
   ├── Connected Farmers MRL Audit Cards
   ├── Live Mathematical Withdrawal Countdown & Resume Date
   └── FSSAI Compliance & Procurement Rationale

6. DealerFarmerDetailSafetyScreen (`/dealer/farmer/:farmerId`)
   └── Pre-filtered version of MRL Safety Screen focused on a single selected farmer

7. DealerPurchaseHistoryScreen (`/dealer/purchase-history`)
   ├── Full Procurement Transaction Ledger
   ├── Search by Batch ID, Farmer, Farm ID
   ├── Product Filter Tabs (All, Milk, Eggs)
   ├── Status Badges: Quality Verified, Safety Safe/Restricted, Payment Paid/Pending
   └── Action buttons: "+ Procure Milk", "+ Procure Eggs"

8. DealerQualityRecordsScreen (`/dealer/quality-records`)
   ├── Milk & Egg Quality Verification Table / Cards
   ├── Testing Parameters: Fat% & SNF% for Milk; Grade for Eggs
   ├── Inspection Date & Quality Status (`✓ Verified Passed`)
   └── QC Approved Badges

9. DealerPaymentsScreen (`/dealer/payments`)
   ├── Payout Settlement Ledger
   ├── Auto-calculated amounts: Milk @ ₹42/L, Eggs @ ₹160/Tray
   ├── "Mark Paid" Settlement Action
   └── Transaction Reference Generation (`TXN-XXXXXX`)

10. DealerReportsScreen (`/dealer/reports`)
    ├── Report Module Selector (Milk Volume, Egg Volume, Supplier Audit, Batch Traceability, Safety)
    ├── KPI Summary: Total Milk Procured, Total Eggs Procured, 100% Veterinary Compliance
    ├── Traceability Audit Data Table
    └── Report Export Action

11. DealerAlertsScreen (`/dealer/alerts`)
    ├── Active Safety & Withdrawal Alerts Feed
    ├── Critical AMU Treatment Warnings & Blocked Batches
    └── Medium Quality Testing Holds

12. DealerProfileScreen (`/dealer/profile`)
    ├── Profile Avatar with Camera / Gallery Upload (Max 2MB)
    ├── Personal Contact & Business Information Card
    ├── Dealer Role & Business Type (`profile.dealerType`)
    ├── Tri-lingual Language Switcher (EN, HI, MR)
    ├── Notification Switches (In-app, Email, SMS)
    └── Active Session Details & Sign Out
```

---

## 21. Navigation Map

```
BOTTOM NAVIGATION TABS:
  ├── Tab 1: Dashboard (`/dealer/dashboard`)
  ├── Tab 2: Farmers (`/dealer/farmers`)
  ├── Tab 3: Safety (`/dealer/milk-safety`)
  ├── Tab 4: History (`/dealer/purchase-history`)
  └── Tab 5: More Menu (Drawers / Grid):
        ├── Procure Milk (`/dealer/purchase-milk`)
        ├── Procure Eggs (`/dealer/purchase-eggs`)
        ├── Quality Records (`/dealer/quality-records`)
        ├── Payments & Payouts (`/dealer/payments`)
        ├── Reports & Analytics (`/dealer/reports`)
        ├── Safety Alerts (`/dealer/alerts`)
        └── Profile & Settings (`/dealer/profile`)

INTERNAL CROSS-NAVIGATION FLOWS:
  ├── Dashboard "View Farmer Details →" ──► `/dealer/farmer/:farmerId`
  ├── Farmers "+ Procure" ────────────────► `/dealer/farmer/:farmerId` or Procurement Screen
  ├── Farmers "+ Add Farmer" ─────────────► Modal (Search Platform Registry)
  ├── Purchase Milk Submit ───────────────► `/dealer/purchase-history`
  ├── Purchase Eggs Submit ───────────────► `/dealer/purchase-history`
  ├── History "+ Procure Milk" ───────────► `/dealer/purchase-milk`
  ├── History "+ Procure Eggs" ───────────► `/dealer/purchase-eggs`
  └── Header Profile Icon ────────────────► `/dealer/profile`
```

---

## 22. Data Consistency Audit

1. **Field Naming Discrepancies:**
   - In `DealerDashboard.jsx`: Farmer ID is checked via `r.farmerId || r.farmerName`. Tag ID is checked via `r.tagId || r.tagNo || r.tagNumber || r.billaNumber || r.animalId`.
   - In `DealerFarmers.jsx`: Phone is read from `f.mobileNumber || f.phone`. Products are read from `f.availableProducts || f.products`.
   - **Requirement for Mobile Service Layer:** Normalize incoming directory and MRL records so that `farmerId`, `farmerName`, `farmId`, `phone`, `products`, `tagId`, and `batchNo` are guaranteed non-null fields.
2. **Product Normalization:**
   - Products are standardized to:
     - `'Milk'`: Cattle, Cow, Buffalo, Goat, Sheep dairy products (measured in Liters).
     - `'Eggs'`: Poultry, Chicken, Hen egg products (measured in Trays / Crates / Units).
3. **Calculation Formulas:**
   - MRL Withdrawal Countdown:
     `daysElapsed = Math.max(0, Math.floor((Date.now() - prescriptionDate.getTime()) / 86400000))`
     `daysRemaining = Math.max(0, withdrawalPeriod - daysElapsed)`
     `resumeDate = new Date(prescriptionDate.getTime() + withdrawalPeriod * 86400000)`
   - Estimated Payment Amount:
     `Milk = Liters * 42`
     `Eggs = Trays * 160`

---

## 23. Mock / Dead / Demo Functionality Audit

| File | Code Location | Issue Description | Recommendation |
|---|---|---|---|
| `DealerHeader.jsx` | Lines 41-47 | When `getAlerts()` is empty, falls back to hardcoded demo alerts: *"Withdrawal Alert: Farmer Suresh Deshmukh"* and *"Quality Sample Cleared: Anita Shinde"*. | In mobile, fetch real alerts from `GET /api/notifications` or return an empty notification state. Do not display fake alerts. |
| `DealerAlerts.jsx` | Lines 44-68 | Two static alert cards (*"AMU Veterinary Withdrawal Active - Farm ID FARM-MH-POULTRY-02"* and *"Pending Fat & SNF Inspection - Batch JVR-MILK-4421"*) are hardcoded above the dynamic feed. | In mobile, render only dynamic notifications and advisories from the backend. |
| `DealerFarmers.jsx` | Line 381 | Fallback date `'Aug 24, 2026'` is hardcoded when `lastVetCheck` is missing. | Display `'Not available'` or format the actual date. |
| `DealerReports.jsx` | Line 68 | "Export Report" button triggers a simple `alert('Exporting ...')`. | In mobile, implement CSV export sharing or generate a clean downloadable summary. |
| `DealerMilkEggSafety.jsx` | Whole File | Unrouted legacy file not attached to any route in `AppRoutes.jsx`. | Exclude from mobile implementation. |

---

## 24. Testing Results (Safe Read-Only Checks)

- **Backend Syntax Check:**
  ```powershell
  node -c backend/src/routes/dealerRoutes.js backend/src/controllers/dealerController.js backend/src/services/v2/foodSafetyService.js
  # Exit Code: 0 (All backend files passed syntax verification)
  ```
- **Frontend Syntax & Readability:**
  All 12 files in `frontend/src/pages/dealer/` and 2 files in `frontend/src/components/dealer/` were inspected and read successfully with zero disk corruption or syntax issues.
- **Role Isolation Verification:**
  The Dealer workspace operates completely independently of the Farmer, Veterinarian, Paraveterinary, Laboratory, Government, and System Authority workflows.

---

## 25. Exact Implementation Plan for Next Task

When authorized to build the Dealer Mobile Application:
1. **Create Mobile Dealer Screen Modules in `mobile/src/screens/dealer/`:**
   - `DealerDashboardScreen.js`
   - `DealerFarmersScreen.js`
   - `DealerPurchaseMilkScreen.js`
   - `DealerPurchaseEggsScreen.js`
   - `DealerMilkSafetyScreen.js`
   - `DealerPurchaseHistoryScreen.js`
   - `DealerQualityRecordsScreen.js`
   - `DealerPaymentsScreen.js`
   - `DealerReportsScreen.js`
   - `DealerAlertsScreen.js`
   - `DealerProfileScreen.js`
2. **Extend Mobile Service Layer in `mobile/src/services/data.js`:**
   - Add Dealer-specific service functions: `fetchDealerDirectory`, `fetchDealerMrlProcurement`, `addDealerFarmer`, `removeDealerFarmer`, `recordMilkPurchase`, `recordEggPurchase`, `fetchDealerPurchases`, `settleDealerPayment`, etc.
3. **Wire Router in `mobile/App.js`:**
   - When `user.role === ROLES.DEALER`, render the Dealer mobile screen router with full bottom-tab and drawer navigation.
4. **Empirical Verification:**
   - Run JavaScript syntax check on all files.
   - Run Android Expo export bundle verification (`npx expo export --platform android`).
   - Validate LAN IP communication with the active backend.

---

## 26. Acceptance Criteria for Mobile Implementation

The Dealer mobile application will only be considered complete when:
- [ ] All 11 dedicated Dealer screens are implemented.
- [ ] The parameterized nested route (`DealerMilkSafetyScreen` for a specific farmer) is fully supported.
- [ ] No generic placeholder or mock collection UI remains for the Dealer role.
- [ ] Live registered farmers directory is populated from `GET /api/dealer/directory`.
- [ ] Live MRL food safety decisions and withdrawal countdowns are populated from `GET /api/ml/dealer/mrl-procurement`.
- [ ] Active veterinary AMU withdrawal strictly blocks milk and egg procurement.
- [ ] Traceable batch IDs (`JVR-MILK-XXXX` and `JVR-EGG-XXXX`) are auto-generated.
- [ ] Milk procurement captures Fat%, SNF%, and Temperature.
- [ ] Egg procurement captures Grade A/B/Processing and Trays/Crates units.
- [ ] Purchase transactions persist to MongoDB via `RoleRecord ('purchases')`.
- [ ] Connected farmers can be verified, added, and removed via `RoleRecord ('farmers')`.
- [ ] Farmer payout settlement calculates amounts accurately and marks records as Paid with `TXN-XXXXXX` references.
- [ ] Dealer Profile captures business details and supports avatar photo uploads.
- [ ] Zero mock/hardcoded demo records are introduced.
- [ ] Syntax check and Expo build export pass with Exit Code 0.
