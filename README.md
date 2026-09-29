# JeevRaksha 2.0

JeevRaksha 2.0 is a seven-role livestock health decision-support, case-management, surveillance and food-safety platform for SIH problem statement 26128.

This repository intentionally uses **one connected case/event architecture**. Role screens are different views of the same domain data; they are not separate case systems.

## Core flow

```text
Farmer / assisted channel / telemetry
  -> HealthEvent
  -> canonical Case (JR-YYYY-######)
  -> Animal Health Fingerprint + Baseline
  -> Explainable Signal-Fusion Risk
  -> Veterinarian verification
  -> Para-veterinary field work / Sample
  -> Laboratory result
  -> Treatment
  -> AMU -> Withdrawal/MRL -> Dealer food-safety state
  -> Follow-up
  -> Government surveillance / response
```

Clinical Case status changes are centralized in `backend/src/services/v2/caseService.js` through `transitionCase()`. Samples use case-scoped identifiers such as `JR-2026-000123-S01`. Browser `clientSubmissionId` values are idempotency identifiers only and are never official Case IDs.

## Seven roles

1. Farmer
2. Dealer / Milk Dealer
3. Veterinarian
4. Para-veterinary Worker
5. Laboratory / Diagnostic Center
6. Government Veterinary Authority
7. System Authority / Administrator

## Quick local setup

### Backend

```bash
cd backend
cp .env.example .env
npm install
# Edit .env: set MONGODB_URI and a strong JWT_ACCESS_SECRET
npm run validate:syntax
npm test
npm run dev
```

Backend default: `http://localhost:5001`; health check: `GET /api/health`.

### Python model runtime

The included AMU/MRL inference runners require Python plus pandas, NumPy, joblib and scikit-learn. The serialized model artifacts report scikit-learn **1.9.0**. Use that version for compatibility verification before production use.

```bash
python -m pip install pandas numpy joblib "scikit-learn==1.9.0"
cd backend
npm run test:ml
```

The release environment used for this package had scikit-learn 1.8.0. Inference completed, but the adapters now surface the model/runtime version mismatch as `runtimeCompatibility.status = WARNING` rather than silently hiding it.

### Frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run test:static
npm run build
npm run dev
```

Frontend default: `http://localhost:5173`.

> If a copied `node_modules` directory came from another OS, delete it and run `npm install` on the target machine. Vite/Rolldown and Oxlint use platform-native optional packages.

## MongoDB

For the complete workflow, use MongoDB Atlas or a local MongoDB deployment reachable from the backend. Some legacy health/mortality operations use transactions, so a **replica set / Atlas deployment is recommended** for full parity. Never run with `ALLOW_DB_DEGRADED=true` when validating database persistence.

## Synthetic demo seed

Demo seed data is synthetic and deliberately guarded.

```bash
cd backend
# In backend/.env:
# ALLOW_DEMO_SEED=true
# ALLOW_DRAFT_DISEASE_SEED=true
npm run seed:diseases
npm run seed:demo
```

The demo seeder refuses production execution. See [docs/TESTING.md](docs/TESTING.md) for credentials and the validation sequence.

## Important safety / integration status

- Disease-risk ML: adapter boundary exists; no validated deployable disease-risk model contract is included. Safe result is `INCONCLUSIVE/MODEL_UNAVAILABLE`.
- Computer vision: adapter boundary exists; no validated deployable CV model is included. It does not fake visual disease predictions.
- AMU/MRL: actual repository model artifacts are present and inference is testable. They are antimicrobial-use/food-safety functions, not general disease diagnosis.
- Weather: deterministic simulator in this release; not live weather.
- WhatsApp: simulator/integration-ready unless real Meta credentials and an approved webhook contract are configured.
- IVR: simulator/integration-ready unless a real telephony provider is configured.
- IoT: real ingestion contract + simulator; no claim of physical deployed hardware.
- GIS: v2 GeoJSON/aggregation pipeline is present. Final risk heat-map redesign is intentionally outside this release.

## Documentation

- [Architecture](docs/ARCHITECTURE.md)
- [API overview](docs/API.md)
- [Testing / seed / release validation](docs/TESTING.md)
- [36-feature evidence matrix](docs/FEATURE_MATRIX.md)
- [Release limitations](docs/LIMITATIONS.md)

## Security notes

Do not commit `.env`. Access tokens are short-lived, refresh tokens use an HTTP-only cookie/session record, role/object authorization is enforced server-side, simulator endpoints are System Authority-only, evidence is access-controlled, and sensitive errors are sanitized by centralized error middleware.
