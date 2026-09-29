# JeevRaksha 2.0 Backend

Express/Mongoose backend for the connected JeevRaksha 2.0 livestock health, laboratory, surveillance and food-safety workflow.

## Setup

```bash
cp .env.example .env
npm install
npm run validate:syntax
npm test
npm run dev
```

Configure `MONGODB_URI` and `JWT_ACCESS_SECRET` before startup. See the repository root `README.md` and `docs/` for architecture, API, demo seed, model runtime and release limitations.

## Canonical clinical workflow

- Official Case IDs: `JR-YYYY-######`, backend-generated with atomic counters.
- Case lifecycle authority: `src/services/v2/caseService.js::transitionCase()`.
- Sample IDs: case-scoped, for example `JR-2026-000123-S01`.
- First-class domain data: Case, HealthEvent, Sample, LabResult, Treatment, Alert, Notification, Evidence, AuditLog and related v2 models.
- `RoleRecord` remains only where older screens require compatibility data.

## Development OTP

Farmer/Dealer OTP values are never written to logs. In non-production mode the OTP service can return the generated value as the explicit `devOtp` response field so local UI testing can complete without pretending an SMS provider is connected. Production requires a real delivery provider.

## Model tests

```bash
python -m pip install pandas numpy joblib "scikit-learn==1.9.0"
npm run test:ml
```

The included AMU/MRL artifacts are food-safety/antimicrobial-use decision-support components. Disease-risk/CV adapters are not a substitute for veterinary diagnosis.
