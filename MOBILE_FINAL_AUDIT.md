# JeevRaksha Mobile Final Audit

## Changes made
- Reworked Farmer livestock registration to remove arbitrary animal-name entry.
- Added selectable species: Cattle, Buffalo, Goat, Sheep, Poultry.
- Added selectable breed/age/sex/health status choices and automatic tag/billa generation when omitted.
- Added species-specific Farmer health-report symptom lists.
- Added Farmer IoT Monitoring screen using existing telemetry session APIs.
- Added Bluetooth/Wi-Fi transport selection for the existing simulator/physical-sensor architecture.
- Added active-session start/stop, telemetry refresh and telemetry clear controls.
- Added Farmer Farm & Herd creation through the existing `/api/farms` endpoint.
- Reworked veterinarian diagnosis/treatment actions to select an authorized canonical case instead of manually typing Case ID.
- Reworked sample creation to select a canonical case and derive the linked animal from the case.
- Reworked paraveterinary field actions to select cases rather than manually entering system IDs.
- Kept AMU/MRL trained model structures untouched.
- Kept Disease Risk model structures untouched.
- Mobile continues to use the existing backend and MongoDB data model.

## Verification performed
- Mobile JavaScript syntax checks: PASS.
- Expo Android production bundle/export: PASS.
- Expo Metro successfully bundled the mobile application.
- Backend automated test suite: 19/19 PASS.
- Frontend static contract validation: PASS (279 source files, 0 unresolved relative imports).

## Runtime limitation
A live MongoDB Atlas connection cannot be honestly marked VERIFIED from this isolated build environment because the environment cannot reach the configured Atlas DNS/network endpoint. The backend automated tests pass, but final live database verification must be performed on the deployment machine/network.

## Deployment safety
Real `.env` files are excluded from the clean deployment ZIP. Use environment variables on the target machine. For a physical Android phone, set `EXPO_PUBLIC_API_URL` to the backend machine's LAN IPv4 address; for an Android emulator use `10.0.2.2`.
