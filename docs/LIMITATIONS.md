# Release Limitations and Honest Integration Status

This release separates implemented internal workflow from unavailable external dependencies.

## Environment-blocked verification

The release execution environment did not provide a runnable local MongoDB (`mongod`), Docker/Podman, or `mongodb-memory-server`. The configured MongoDB endpoint was unreachable from the sandbox. Therefore the full authenticated MongoDB E2E acceptance sequence was **not verified in the packaging environment**. Static/schema/service tests were maximized instead; run the DB-backed sequence in `docs/TESTING.md` on the target machine.

The archived frontend `node_modules` tree did not contain Linux native Rolldown/Oxlint bindings. Network access to the npm registry returned an environment/network failure, so the missing optional native packages could not be repaired inside this sandbox. Frontend JSX/static/import validation passed, but Vite production build and Oxlint remain environment-blocked here. A clean `npm install` on the target OS is required.

## AMU/MRL model runtime compatibility

The actual repository AMU/MRL artifacts perform inference. The artifacts report scikit-learn 1.9.0, while the packaging runtime has scikit-learn 1.8.0. Python emits `InconsistentVersionWarning`. The Node adapters no longer discard this warning silently: successful output contains safe `runtimeCompatibility` metadata. Install scikit-learn 1.9.0 and rerun model tests before production validation.

This release makes **no model-accuracy or clinical-validation claim**.

## Disease-risk ML and computer vision

No validated deployable disease-risk model artifact/feature contract/evaluation package was found in the repository. The disease model adapter therefore remains integration-ready and returns a safe inconclusive/unavailable state.

No validated deployable computer-vision disease model was found. CV remains an evidence-aware integration adapter and returns `MODEL_UNAVAILABLE/INCONCLUSIVE`; it does not invent image diagnoses.

## External channels

- WhatsApp: simulator/integration-ready; no live Meta Cloud API claim without credentials/provider validation.
- IVR: simulator/integration-ready; legacy limited IVR endpoint remains, but no live telephony claim.
- IoT: ingestion contract and simulator exist; no physical-device deployment claim.
- Weather: deterministic simulator/context adapter; no live-weather claim.
- Government/external systems: adapter boundary only; no claim of approved government API integration.

## Compatibility code

`RoleRecord` remains for older role-screen projections. Mongoose warns that its legacy field name `collection` is reserved; renaming it in this final compatibility pass would be a high-risk breaking migration, so the model is preserved and first-class domain models remain authoritative for Case/Sample/LabResult/Treatment/etc. New clinical workflow should not add another RoleRecord-only source of truth.

The legacy Laboratory replacement API is read/compatibility-only for canonical clinical collections: attempts to replace samples/tests/results are rejected with `CANONICAL_LAB_WORKFLOW_REQUIRED`.

## GIS

The v2 GIS/GeoJSON and geographic aggregation pipeline is present and authorization-aware. The final risk heat-map visual redesign is intentionally not part of this release, per project direction.
