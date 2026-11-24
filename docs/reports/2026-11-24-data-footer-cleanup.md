# Compact data footers — 24 November 2026

Owner request: remove repeated small source/technical paragraphs and present a
clean last-updated date and time. This side-conversation increment changes only
presentation, with its own files/commit; it does not continue the parent task.

## Result and viewing guide

- Citizen and Volunteer **Home → Rainfall forecast**: one line,
  `Last updated: 24 Nov 2026, 11:00 am MYT`, with a compact accessible credit icon.
- **Alerts → Official weather warnings**: compact update footer. Warning issue,
  validity and expired/stale states remain separate operational information.
- **Home → Nearby updates**: station rows retain their actual observation dates;
  the overview retains its last-check timestamp. Re-reading does not relabel an
  old station observation with the current time.
- **Map → Water level / Rainfall / Shelters / Forecast**: consistent update
  presentation instead of repeated provider/source paragraphs.
- **Admin → Alerts**: the same update treatment for weather panels. The dedicated
  Data Sources and AI evidence-review functions retain their substantive audit
  information; those are not decorative attribution footers.
- **More → About RescuFlow → Data credits**: provider links and licence details.

Open-Meteo requires a nearby attribution link. The forecast footer keeps an
accessible info link with credit/licence/change information in its label and
tooltip. The About page provides the full provider/licence links. Google Maps
and RainViewer map credits remain. Licence source checked read-only:
https://open-meteo.com/en/licence .

The formatter uses Asia/Kuala_Lumpur, includes the year, retains the actual
supplied timestamp and says Unavailable when no valid timestamp exists. It never
substitutes the current clock for a missing observation. Example-data markers and
stale/missing-data notices remain; source names/timestamps in underlying models
and backend records are untouched.

## Verification

- New formatter tests: RED 3 failures before implementation, then 3 passed.
- Focused consumer checks: **43 passed across seven files**, covering formatter,
  Home forecast, map/shelters/playback, Nearby updates, official warnings and About.
- Legacy Home check after replacing its old source-text assertion: **7 passed**.
  Together these are **50 distinct focused tests across eight files**, verified
  across the targeted runs, not a new full-project regression.
- Earlier runs reproduced old presentation assertions and slow Windows test
  timeouts. Assertions now verify the requested labels and unchanged timestamps.
  The confirming run used a 20-second per-test deadline; the cold manual-station
  test allows a 10-second query wait. Application network timeouts are unchanged.
- Both applications built and linted successfully. The existing three shared
  lint warnings and large bundle advisories remain; no new lint errors.
- Read-only browser inspection in a separate isolated context: real Home footers
  at **320 px, 390 px and 1365 px**, plus **320 px / 200% root text size**. Update
  text stayed within the frame with no footer/document horizontal overflow.
  Desktop retained the existing 640 px frame. Emulation was reset and that test
  tab was closed; other browser sessions were not used.
- No physical-phone test or new full-suite run. No deployment, database commands,
  new ingestion jobs or AI calls. Browser verification used the app's ordinary
  existing data reads.

Evidence: `docs/reports/evidence/2026-11-24-data-footers/confirmed/` records the
seven passing files and the old Home assertion before correction;
`home-final/` records all seven corrected Home checks passing. Historical failed
runs remain separate; no failed run is relabelled green.

The parent Volunteer preparation work, its documentation/checklist edits, and
the pre-existing Firebase edit were excluded from this increment.
