# RescuFlow user web

Citizen and Volunteer React + Vite + TypeScript application.

## Local development

Use Node 24 LTS and npm. Run commands from this folder:

```powershell
npm install
npm run dev
npm run build
npm run lint
```

Build runs TypeScript project checks before producing the static app.
This first increment contains only the application foundation. No Firebase,
backend, deployment, admin application or Flutter changes are included.

Increment 2 adds role selection, React Router and local Source Sans 3 fonts.
Run npm test for routing checks. Authentication destinations are placeholders.

Increment 3 adds a local phone OTP demo. No SMS is sent. Use demo code 123456.
The code is an example only; future Firebase OTP behaviour determines the contract.
Demo sessions are memory-only and disappear on refresh. No backend is configured.
