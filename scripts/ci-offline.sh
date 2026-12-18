#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."

# Dummy public configuration only. Never use production credentials in CI.
export VITE_SUPABASE_URL=http://127.0.0.1:9
export VITE_SUPABASE_PUBLISHABLE_KEY=ci-offline-placeholder
unset OPENAI_API_KEY SUPABASE_SERVICE_ROLE_KEY GOOGLE_APPLICATION_CREDENTIALS

npm --prefix user-web run build
npm --prefix admin-web run build
npm --prefix user-web test -- src/features/live-location/routeGuidance.test.ts src/features/live-location/RescueRouteEstimate.test.tsx src/features/live-location/ShareRescueLocation.test.tsx src/pages/citizen/sosModel.test.ts src/pages/citizen/nearbyTownReadings.test.ts src/pages/citizen/weatherWarningSummary.test.ts src/lib/citizenPushWorker.test.ts src/pages/citizen/WeatherWarningNotice.test.tsx
./user-web/node_modules/.bin/vitest run --config admin-web/src/features/ai/vitest.config.ts savedEvidenceComparison.test.ts
python -m pytest ai-service/tests -q
