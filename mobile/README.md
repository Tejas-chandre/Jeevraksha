# JeevRaksha Mobile (React Native + Expo)

This folder is the field mobile client for the existing JeevRaksha platform. It uses the same Express API, MongoDB, users, cases, samples, treatments, evidence, AMU/MRL logic and RBAC as the web portal.

## Authentication

- Farmer — mobile number + OTP
- Dealer — mobile number + OTP
- Paraveterinary Worker — email + password
- Veterinarian — email + password
- Laboratory Officer — email + password
- Government Veterinary Authority / System Authority — web only

There is no role selection at login. The backend infers the role from the account. Account creation still selects a role because registration fields differ by profession.

## Run on a physical Android phone

1. Use Node 22.13+ for Expo SDK 57.
2. Copy `.env.example` to `.env`.
3. Run `ipconfig` on Windows and use the laptop Wi-Fi IPv4 address, for example:

```env
EXPO_PUBLIC_API_URL=http://10.188.137.33:5001/api
```

4. Start the existing backend:

```bash
cd backend
npm install
npm start
```

5. Start the mobile client:

```bash
cd mobile
npm install
npx expo start
```

6. Put phone and laptop on the same Wi-Fi/hotspot and scan the Expo QR code using Expo Go.

For a physical phone, do not use `localhost`. Always configure `EXPO_PUBLIC_API_URL` with your laptop's Wi-Fi LAN IPv4 address.

## Architecture

```text
React Native screens
      ↓
mobile/src/services/api.js
      ↓
Existing JeevRaksha Express backend :5001
      ↓
Existing MongoDB + canonical workflows
```

## Important files

- `App.js` — authentication, role routing, dashboards and mobile flows
- `src/components/UI.js` — shared mobile design system
- `src/components/ActionPanel.js` — field action forms
- `src/config/roles.js` — mobile role/feature map
- `src/services/api.js` — central API client
- `src/services/auth.js` — login/session/registration/password reset
- `src/services/data.js` — existing backend workflow integrations

See `../MOBILE_APP_BUILD_NOTES.md` for the complete implementation/validation notes.
