# JeevRaksha 2.0 — Final 36-Feature Evidence Matrix

> Status is evidence-based. Because authenticated MongoDB E2E could not be run in the release sandbox, database-dependent workflows are not inflated to `IMPLEMENTED`.

| # | Capability | Status | Evidence / limitation |
|---:|---|---|---|
| 1 | Animal Health Fingerprint | **PARTIALLY IMPLEMENTED** | First-class fingerprint service aggregates animal/case/vaccination/treatment/telemetry/risk context; connected to case/Vet UI. MongoDB E2E blocked in release environment. |
| 2 | Rolling Baseline Engine | **PARTIALLY IMPLEMENTED** | Telemetry baseline service calculates rolling signal statistics and insufficiency states. DB-backed runtime not verified here. |
| 3 | Sensor Telemetry + Simulator | **SIMULATED** | Real ingestion contract/device association plus restricted System simulator feeds the same telemetry service. No physical hardware deployment verified. |
| 4 | Signal Fusion Risk Engine | **PARTIALLY IMPLEMENTED** | Hybrid rule/statistical/knowledge/adaptor risk service stores contributing evidence and can triage canonical Case. No validated disease-risk ML model; DB E2E blocked. |
| 5 | Explainable Risk/Triage | **PARTIALLY IMPLEMENTED** | Risk results expose evidence, missing evidence, confidence and next action; Vet case UI consumes risk. DB E2E blocked. |
| 6 | Disease Knowledge Base | **PARTIALLY IMPLEMENTED** | Structured model/admin service and DRAFT starter seed covers project species. Starter content requires veterinary/authority review before production. |
| 7 | Computer Vision Screening | **INTEGRATION-READY** | Evidence-authorized CV adapter boundary and safe failure state exist. Validated deployable CV model unavailable. |
| 8 | Confidence/Inconclusive Safety Gate | **PARTIALLY IMPLEMENTED** | Risk/model adapters support INCONCLUSIVE and MODEL_UNAVAILABLE rather than forced diagnosis. End-to-end persistence not DB-verified here. |
| 9 | Individual→Farm→Village→Block→District | **PARTIALLY IMPLEMENTED** | Canonical geography and hierarchy aggregation services/API exist. DB aggregation E2E blocked. |
| 10 | Spatial Cluster Detection | **PARTIALLY IMPLEMENTED** | Time/distance cluster service and persisted Cluster model feed GIS/alerts/risk context. Real-data DB execution not verified here. |
| 11 | Exposure Network | **PARTIALLY IMPLEMENTED** | Exposure model/service validates referenced case access and supports actual recorded relationships. No fabricated movement; UI is limited. |
| 12 | Risk Heatmap/GIS | **PARTIALLY IMPLEMENTED** | Government existing map consumes v2 GeoJSON/canonical geographic data. Final heat-map redesign intentionally deferred. |
| 13 | Early-Warning Statistical Engine | **PARTIALLY IMPLEMENTED** | Statistical early-warning service/model supports report trend signals and alert integration. Historical DB-series E2E not verified. |
| 14 | Weather Intelligence | **SIMULATED** | Deterministic cached weather adapter provides contextual covariates and explicit SIMULATED status. No live provider integration. |
| 15 | Regional Risk Score | **PARTIALLY IMPLEMENTED** | Regional scoring/aggregation service returns risk and contributing metrics. DB-backed validation blocked. |
| 16 | Alert & Escalation Engine | **PARTIALLY IMPLEMENTED** | First-class Alert model/service supports severity, recipients, acknowledgement, resolution and dedupe. SLA timer/external delivery not fully production-verified. |
| 17 | Officer/Vet Verification Loop | **PARTIALLY IMPLEMENTED** | Canonical verification service/Vet workflow supports human decision and audit. Authenticated DB E2E blocked. |
| 18 | Outbreak Simulation/Digital Drill | **SIMULATED** | Restricted demo orchestration uses production domain services and synthetic data. Not a real outbreak or hardware feed. |
| 19 | Case Escalation & Timeline | **PARTIALLY IMPLEMENTED** | Atomic canonical IDs, strict transitionCase lifecycle, shared timeline and compatibility projection implemented. Full MongoDB role-to-role acceptance blocked by environment. |
| 20 | Sample Barcode + Chain of Custody | **PARTIALLY IMPLEMENTED** | Case-scoped atomic sample IDs, barcode SVG, custody sequence/role validation and canonical Case transitions. MongoDB E2E blocked. |
| 21 | Lab Result Feedback | **PARTIALLY IMPLEMENTED** | First-class LabResult links Sample/Case, advances via transitionCase, creates HealthEvent/risk update/notifications. MongoDB E2E blocked. |
| 22 | Containment/Movement Restriction | **PARTIALLY IMPLEMENTED** | Government/System containment model/service with case link, status validation and jurisdiction checks. Planning/recording only; no real legal enforcement. |
| 23 | Vaccination Campaign Response | **PARTIALLY IMPLEMENTED** | Campaign model/service validates geography, workers, progress and links canonical cases where applicable. Coverage workflow DB E2E blocked. |
| 24 | Follow-up/Recovery Monitoring | **PARTIALLY IMPLEMENTED** | First-class FollowUp model/service, scoped listing, updates, notifications and controlled case progression. MongoDB E2E blocked. |
| 25 | Offline-First Capture & Sync | **PARTIALLY IMPLEMENTED** | IndexedDB health-report queue + clientSubmissionId + retry/idempotent backend sync. Scope is selected capture flows, not entire website; browser+DB E2E not run here. |
| 26 | Multilingual UI/Disease Content | **PARTIALLY IMPLEMENTED** | Existing language context persists language selection; starter disease/advisory fields include localized content where curated. Not every newly added v2 string is translated. |
| 27 | Voice/IVR Reporting | **SIMULATED** | Restricted common-pipeline IVR simulator plus legacy limited endpoint exists. No live telephony provider verified. |
| 28 | WhatsApp/Assisted Channel | **SIMULATED** | Persisted conversation/message models and restricted simulator feed common Case/event/evidence context. No live Meta Cloud API credentials/verification. |
| 29 | Digital Advisory & Tele-vet | **PARTIALLY IMPLEMENTED** | Case/species/risk-aware advisory/assistance paths preserve human-vet responsibility. AI/external tele-vet provider features depend on configuration. |
| 30 | Real-Time Sync/Idempotency | **PARTIALLY IMPLEMENTED** | SyncEvent/clientSubmissionId paths deduplicate offline/channel/telemetry operations; controlled polling architecture remains. No production WebSocket/SSE validation. |
| 31 | Dairy/Milk Yield Anomaly Surveillance | **PARTIALLY IMPLEMENTED** | MilkCollection persistence/anomaly service supports observed/expected/deviation context. Longitudinal DB validation blocked. |
| 32 | AMU Monitoring | **PARTIALLY IMPLEMENTED** | Actual repository AMU artifact inference tested; canonical Treatment persists AMU output/compatibility projection. Artifact/runtime sklearn mismatch warning; DB persistence E2E blocked. |
| 33 | MRL + Withdrawal Food-Safety Gate | **PARTIALLY IMPLEMENTED** | Actual MRL artifact inference tested; missing withdrawal cannot become SAFE; Dealer projection scoped. Artifact/runtime sklearn mismatch warning; DB E2E blocked. |
| 34 | Government Command Center & Planning | **PARTIALLY IMPLEMENTED** | Existing Government screens/services consume v2 GIS/data-quality plus surveillance/response APIs. Some legacy views remain; final heat map deferred. |
| 35 | Role-Based Access + Audit Trail | **PARTIALLY IMPLEMENTED** | Seven-role permission matrix, object/jurisdiction checks, first-class AuditLog, secure simulator restrictions and unit/static RBAC regression. Full authenticated MongoDB regression blocked. |
| 36 | Integration/Interoperability Layer | **INTEGRATION-READY** | Versioned v2 REST/domain adapters and integration status boundaries exist for external services. Live external credentials/approved integrations unavailable. |
