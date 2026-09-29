# JeevRaksha 2.0 API Overview

Base URL in local development: `http://localhost:5001/api`.

Most APIs require `Authorization: Bearer <access-token>`; refresh uses the HTTP-only refresh cookie. Object-level authorization is enforced by the backend, not inferred from frontend navigation.

Canonical success shape is `{ "success": true, "data": ..., "message": "..." }`. Centralized errors use `{ "success": false, "error": { "code": "...", "message": "...", "details": ... } }`; a top-level `message` is temporarily retained for compatibility with older frontend services.

## Authentication and profile

- `POST /auth/register/request-otp`
- `POST /auth/register/verify-otp`
- `POST /auth/login/password`
- `POST /auth/login/farmer/request-otp`
- `POST /auth/login/farmer/verify-otp`
- `POST /auth/login/dealer/request-otp`
- `POST /auth/login/dealer/verify-otp`
- `POST /auth/refresh`
- `POST /auth/logout`
- `GET /auth/me`
- `PUT /auth/profile`
- `GET|POST|DELETE /auth/profile/photo` — authenticated GridFS-backed profile photo

## Core Farmer reports

- `POST /health/reports` — Farmer health report; backend allocates canonical Case ID.
- `GET /health/records`
- `GET /health/reports/:caseId`
- `POST /mortality/reports` — mortality report; backend allocates canonical Case ID.
- `GET /mortality/reports`
- `GET /mortality/reports/:reportId`
- `POST /evidence/upload` — authenticated evidence staging/attachment.
- `GET /evidence/:fileId` — authorized evidence retrieval.

`clientSubmissionId` is an idempotency key only. It never becomes the official Case ID.

## Canonical v2 Cases

- `GET /v2/cases`
- `GET /v2/cases/:caseId`
- `PATCH /v2/cases/:caseId/status`
- `PATCH /v2/cases/:caseId/assign`
- `GET /v2/cases/:caseId/fingerprint`
- `GET /v2/animals/:animalId/fingerprint` — owner/System scope only
- `GET /v2/baselines/:animalId` — owner/System direct access
- `GET /v2/risk/case/:caseId`
- `POST /v2/cases/:caseId/verify`

## Telemetry

- `POST /v2/telemetry/devices/associate`
- `POST /v2/telemetry/ingest`
- `GET /v2/telemetry/:animalId`
- `POST /v2/telemetry/simulate` — System Authority only

Real-device ingestion validates device/animal association. Simulation is a separate restricted endpoint.

## Samples / Laboratory

- `POST /v2/cases/:caseId/samples` — authorized field sample creation
- `GET /v2/samples`
- `PATCH /v2/samples/:sampleId/custody`
- `POST /v2/samples/:sampleId/results` — Laboratory/System only
- `GET /v2/lab-results`
- `GET /v2/samples/:sampleId/barcode.svg`

Canonical sample custody requires collection/dispatch before laboratory receipt and receipt before testing. Publishing a result updates the same Case through `transitionCase()` and creates timeline/audit/notification data.

Legacy `PUT /laboratory/records/samples|tests|results` is intentionally rejected with `CANONICAL_LAB_WORKFLOW_REQUIRED`.

## Treatments / AMU / MRL

- `POST /v2/cases/:caseId/treatments`
- `GET /v2/cases/:caseId/treatments`
- `GET /v2/treatments` — Vet/System work queue
- `GET /v2/food-safety/dealer` — Dealer food-safety scope

Antimicrobial treatment invokes the actual repository AMU and MRL adapters. Model/runtime compatibility warnings are returned as structured `runtimeCompatibility` metadata rather than hidden.

## Alerts / response

- `POST /v2/alerts`
- `GET /v2/alerts`
- `PATCH /v2/alerts/:alertId/acknowledge`
- `POST /v2/containment`
- `PATCH /v2/containment/:zoneId`
- `GET /v2/containment`
- `POST /v2/campaigns`
- `PATCH /v2/campaigns/:campaignId/progress`
- `GET /v2/campaigns`
- `POST /v2/cases/:caseId/followups`
- `PATCH /v2/followups/:followUpId`
- `GET /v2/followups`

Government mutation endpoints are permission/jurisdiction scoped; System Authority has administrative override.

## GIS / surveillance / intelligence

The v2 router includes authenticated endpoints for cluster detection/listing, exposure, GeoJSON/GIS, geographic hierarchy aggregation, regional risk, early warning, weather context and milk surveillance. Government reads are jurisdiction-scoped where applicable.

## Notifications

- `GET /notifications`
- `PATCH /notifications/:alertId/read`
- `PATCH /notifications/read-all`

Notifications are first-class records with compatibility projection where an older role screen still needs it.

## Channel simulators

- `POST /v2/channels/ivr/simulate` — System Authority only
- `POST /v2/channels/whatsapp/simulate` — System Authority only
- `GET /v2/channels/status`

These are development/integration simulators. They are not evidence of live Exotel/Meta connectivity.

## System / data quality

- `GET /v2/system/platform-health` — System Authority
- `GET /v2/system/data-quality` — System Authority or Government (authorized view)
- `/system/*` — existing System Authority users/roles/audit/settings/monitoring APIs

## Public status

- `GET /health`
- `GET /v2/status/public` — exposes adapter readiness only; no sensitive secrets.
