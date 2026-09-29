# JeevRaksha Mobile — Final Connected Client

This mobile app is a React Native/Expo client of the existing JeevRaksha backend. It uses the same authenticated APIs and MongoDB-backed records as the web portal.

## Mobile roles
- Farmer
- Dealer
- Veterinarian
- Paraveterinary Worker
- Laboratory Officer

Government and System Authority remain web-first.

## Run
1. Start the JeevRaksha backend on port 5001.
2. Copy `.env.example` to `.env`.
3. Physical phone: `EXPO_PUBLIC_API_URL=http://10.188.137.33:5001/api` (ensure phone and laptop are on the same Wi-Fi network).
4. Run `npm install` then `npx expo start -c` (clear bundler cache).

## Important mobile workflows
- Farmer livestock selection: Cattle, Buffalo, Goat, Sheep, Poultry. No arbitrary animal-name requirement; tag/billa can be auto-generated when omitted.
- Farmer health report: registered animal -> species-specific symptoms -> severity -> evidence -> backend health/case workflow.
- Farmer vaccination, mortality and veterinary assistance use existing backend APIs.
- Farmer IoT: animal-specific temporary monitoring session using the existing TelemetrySession API; simulator device is the current development source. Physical BLE hardware can replace the simulator later.
- Veterinarian: case selection comes from authorized backend cases; case/animal identifiers are not manually typed for treatment/sample workflows.
- Paraveterinary: assigned case selection and canonical sample creation use existing APIs.
- Laboratory: canonical sample custody and result APIs are used.
- Dealer: authorized farmer selection and withdrawal/safety restrictions remain backend-controlled.

## ML boundary
Disease Risk, AMU and MRL models are not retrained or restructured by the mobile app. Mobile calls their existing backend contracts.
