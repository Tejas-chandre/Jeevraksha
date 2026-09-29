# JeevRaksha 2.0 Testing and Demo Guide

## 1. Backend validation

```bash
cd backend
npm install
npm run validate:syntax
npm test
```

`npm test` includes release-core contract/RBAC/schema tests and repository AMU/MRL inference tests.

Start backend after configuring `.env`:

```bash
npm run dev
```

Verify `GET http://localhost:5001/api/health`.

## 2. Python model runtime

Recommended model-compatible environment:

```bash
python -m pip install pandas numpy joblib "scikit-learn==1.9.0"
cd backend
npm run test:ml
```

The serialized AMU/MRL artifacts identify scikit-learn 1.9.0. If run under another version, the JS adapters intentionally surface `runtimeCompatibility: { status: "WARNING", ... }`.

No real-world clinical accuracy claim is made by this repository.

## 3. Frontend validation

```bash
cd frontend
npm install
npm run test:static
npm run lint
npm run build
npm run dev
```

If native Rolldown/Oxlint bindings are missing after moving `node_modules` across operating systems, delete `node_modules` and install dependencies on the current machine. Do not copy a Windows dependency tree to Linux or vice versa.

## 4. Demo data

The demo seed is synthetic. It refuses production execution and requires an explicit flag.

In `backend/.env`:

```env
NODE_ENV=development
ALLOW_DRAFT_DISEASE_SEED=true
ALLOW_DEMO_SEED=true
DEMO_SEED_PASSWORD=JeevRakshaDemo!2026
```

Then:

```bash
npm run seed:diseases
npm run seed:demo
```

Synthetic role accounts seeded by the script:

| Role | Login |
| --- | --- |
| Farmer | mobile `9000000001`; request Farmer development OTP |
| Dealer | mobile `9000000002`; request Dealer development OTP |
| Veterinarian | `vet.demo@jeevraksha.local` / value of `DEMO_SEED_PASSWORD` |
| Para-veterinary | `para.demo@jeevraksha.local` / value of `DEMO_SEED_PASSWORD` |
| Laboratory | `lab.demo@jeevraksha.local` / value of `DEMO_SEED_PASSWORD` |
| Government | `gov.demo@jeevraksha.local` / value of `DEMO_SEED_PASSWORD` |
| System Authority | `admin.demo@jeevraksha.local` / value of `DEMO_SEED_PASSWORD` |

For local non-production OTP flows, the API may return a `devOtp` field; raw OTP values are not written to application logs.

## 5. DB-backed acceptance sequence

Run this only against a disposable development/test DB, never production seed data.

1. Login Farmer and load owned animals.
2. Upload test evidence and submit Health Report with a unique `clientSubmissionId`.
3. Assert returned ID matches `JR-YYYY-######` and exists in `Case` plus compatibility report record.
4. Assert Evidence and HealthEvent reference the same Case.
5. Re-submit the exact `clientSubmissionId`; assert the existing canonical Case is returned and no duplicate Case is inserted.
6. Login assigned Vet; assert case visible; load fingerprint/risk; verify/request sample.
7. Assign Para-vet; assert only that assigned worker can access the case.
8. Para-vet starts field review, creates sample and dispatches it.
9. Assert sample ID matches `JR-YYYY-######-S##`.
10. Login assigned Lab; receive sample, start testing, publish result.
11. Assert `LabResult`, `Sample`, `Case.timeline` and notifications all reference the same Case; Dealer must receive 403 for clinical LabResult access.
12. Vet records Treatment; for antimicrobial input assert Treatment has AMU/MRL output and missing withdrawal can never produce `SAFE`.
13. Record Follow-up and verify Farmer notification/case status.
14. Government login: verify only in-jurisdiction surveillance/GIS/containment/campaign data.
15. System login: verify users/audit/platform health/data quality and restricted simulators.

Also test invalid status, unauthorized cross-farmer access, incorrect Lab custody order, repeated evidence/telemetry/sync IDs, out-of-jurisdiction containment/campaign requests and unavailable disease-ML/CV behavior.

## 6. Offline health-report check

In browser DevTools, disable network, submit the supported Farmer health-capture flow, confirm an IndexedDB queue item is `PENDING`, restore network, then confirm it becomes `SYNCED` only after the server returns the canonical result. Replaying the same `clientSubmissionId` must not create a second Case.

This verifies the supported capture flow only; JeevRaksha does **not** claim the whole web UI is offline-capable.

## 7. Release-environment results (2026-09-10)

- Backend syntax: PASS.
- Backend release/model tests: PASS (11/11 at time of release packaging).
- Frontend static relative-import/fake-clinical-ID check: PASS.
- Frontend JSX/JS parsing using the available TypeScript parser: PASS for 274 source files.
- Frontend dependency tree (`npm ls --depth=0`): PASS.
- Frontend `vite build`: ENVIRONMENT-BLOCKED because the supplied dependency tree lacks Linux `@rolldown/binding-linux-x64-gnu`; registry access was unavailable to fetch it.
- Frontend `oxlint`: ENVIRONMENT-BLOCKED because Linux Oxlint native binding is absent for the same copied dependency-tree/network reason.
- MongoDB connectivity/E2E: ENVIRONMENT-BLOCKED; no local `mongod`/Docker/memory server was available and the configured DB endpoint was unreachable from the execution environment.

These blocked items are not reported as passes.
