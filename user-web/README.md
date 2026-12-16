# RescuFlow user web

Citizen and Volunteer React + Vite + TypeScript application.

## Local development

Use Node.js 24 LTS and npm. From the repository root, open PowerShell and run:

```powershell
cd user-web
npm install
Copy-Item .env.example .env.local
```

Create `.env.local` only on first setup. If it already exists, keep your existing values and compare it with [the environment template](.env.example). Fill in the Supabase URL and publishable key for the environment you intend to use. See the [Supabase setup checklist](../docs/Supabase_Setup_Checklist.md) and [Google Maps setup guide](../docs/Google_Maps_Setup.md) for configuration details. Firebase sign-in and protected workflows require access to the configured backend.

From `user-web/`, start the app with:

```powershell
npm run dev
```

Open `http://127.0.0.1:5173`. In a separate terminal in `user-web/`, run the build or lint checks as needed:

```powershell
npm run build
npm run lint
```

## Manually update JPS snapshots

Run these commands from the **repository root**. From `user-web/`, run `cd ..` first.

```powershell
# Rainfall observations
node scripts/jps-rainfall-manual.mjs

# Selangor river water levels
node scripts/jps-selangor-manual.mjs
```

The scripts write `user-web/public/data/jps-rainfall.json` and `user-web/public/data/jps-water-levels.json`, respectively. Review the updated files and refresh the local app. See the [rainfall update guide](../docs/JPS_RAINFALL_MANUAL_UPDATES.md) and [water-level update guide](../docs/JPS_MANUAL_UPDATES.md) for source details and verification.
