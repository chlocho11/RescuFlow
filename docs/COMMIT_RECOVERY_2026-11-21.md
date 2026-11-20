# Feature commit recovery — 21 November 2026

The owner requested separate local commits for the accumulated implementation
backlog, followed by one commit per completed, verified feature going forward.
Existing history through `6389b83` was preserved. Nothing was pushed or deployed.

## Implementation commits, in dependency order

| Commit | Feature |
| --- | --- |
| `73f2461` | Trusted Volunteer approval migration and SQL checks |
| `700e162` | Mission progress migration and Citizen Track labels |
| `f78edf2` | Remove ID confirmation; acknowledge approval once |
| `3441f8d` | Opt-in Citizen browser push, sender and subscription settings |
| `cce8ff6` | Live SOS updates in Citizen Alerts |
| `e78a9da` | MET cache, district warnings and Home rainfall forecasts |
| `88df544` | Deduplicated selected-town 80% rain advisories |
| `eed85c7` | Volunteer Home, case acceptance and mission navigation |
| `2445f83` | Dialog and mission-sheet app-frame containment |
| `b79b2bd` | Admin live SOS and Volunteer review dashboards |
| `57390cb` | Google Maps loading/retry and radar-marker stability |
| `49c6ee0` | Manual JPS water levels for 67 Selangor stations |
| `54c2d6f` | Manual JPS measured rainfall and district filtering |
| `bfa6f51` | JKM active flood shelters, cards and navigation |
| `4015adb` | Existing experimental Google Flood lookup; unavailable state |
| `dd93b7f` | Isolated Selangor/KL coarse rain-grid preview |
| `0ccb097` | Isolated nationwide spatial forecast preview and quota evidence |

Shared map, configuration, routing and documentation changes were staged by
feature rather than bundled into one commit. Staging did not overwrite working
application files. Database migration commits preserve implemented work; they
do not indicate that migrations were reapplied or hosted behaviour retested today.

## Verification for this commit pass

- User web production build passed; existing large-bundle warning remains.
- Admin web production build passed; existing large-bundle warning remains.
- Full UI suite passed: 45 test files / 163 tests. Most of the 1,039.72-second
  runtime was per-file test-environment startup, not test failures.
- All 17 manual JPS water/rainfall and JKM collector tests passed.
- Each water-level, rainfall and shelter staged source snapshot independently
  passed TypeScript checking against the Git index, before its commit.
- Earlier live preview evidence remains in `OPEN_METEO_SPATIAL_PREVIEW.md`.
- Changed text was checked for credential patterns; no privileged credential
  match was found. The public Firebase config has only an unrelated newline diff
  and was left outside these commits. No keys were printed or committed.

## Deliberately uncommitted unrelated files

- `.vscode/`: local editor configuration.
- `admin-web/src/pages/ReviewerPage.tsx`: unused draft, not referenced by routes.
- `docs/RescuFlow_Sign_In_Flows_2026-10-27.docx`: older binary document.
- `user-web/src/lib/firebase.ts`: newline-only change to existing configuration.

View in VS Code **Source Control → Graph**, or run
`git log --oneline 6389b83..HEAD` from the repository root.
