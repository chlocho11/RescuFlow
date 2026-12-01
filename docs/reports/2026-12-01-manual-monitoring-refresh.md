# Manual monitoring refresh — 1 December 2026

## Implemented

- Shared Guest/Citizen/Volunteer Home uses a downward pull from the top, with a release threshold and keyboard-accessible refresh action. Ordinary scrolling, horizontal swipes, cancelled gestures and repeated taps do not start duplicate refreshes.
- Water-level and rainfall Map panels use the existing small refresh icon, with hover/press feedback, visible keyboard focus, pending state, reduced-motion support and an inline outcome. Map position is preserved.
- Explicit manual actions reach the localhost Vite server. Existing JPS collectors validate station identity and actual observation timestamps. One shared operation collects both datasets, bounded to a 60-second upstream budget plus collector pauses, with a 15-minute cooldown. Reading saved snapshots and production builds never collect from JPS.
- Immutable local generations avoid Windows file-replacement locks and page reloads. Canonical snapshot routes and production builds select the latest validated generation. Failed, older and missing readings never overwrite a valid newer measurement. Partial failure is visible.
- Latest validated observations replace the selected 30 November peaks. Their original files are archived alongside this report's evidence; historical evidence in saved SOS assessments is unchanged.

## Actual live result

Home refresh at **1 December 2026, 16:38:44 MYT** saved 67 water stations (66 numeric readings) and 306 rainfall stations (300 numeric readings). No rainfall historical-peak markers remain. Subang Home and Map displayed **USJ 1: 0.0 mm at 16:30 MYT** and **Sg. Klang di Puchong Drop: 5.37 m at 16:15 MYT**. Six rainfall stations and one water station had no numeric reading; they were not filled with invented zeros. The outcome correctly reported a partial update.

## Verification

- 14 offline server tests passed: duplicate requests/cooldown, station identity, missing/failed sources, monotonic readings, deadline, write failure, request restrictions, immutable storage, canonical GET and production publication.
- 34 focused UI tests passed across gesture handling, shared request state, Home, nearby readings and Map. The final Map focus refinement was rechecked separately.
- Chrome at **375 × 812**, touch emulation: pull indicator, normal Home entry, shared latest readings, Map reload and no horizontal overflow. Map refresh retained keyboard focus. Reduced-motion mode removed icon animation and transition.
- Vite production bundle and node configuration type check passed. Full application TypeScript build remains blocked by the pre-existing unsupported `exact` option in `src/test/AdminAiRoute.test.tsx:120`; no unrelated test edit was made.
- No paid AI calls, Supabase writes, recurring JPS schedule, hosted deployment or real-phone acceptance test.

## Scope and view

[Home](http://127.0.0.1:5173/) — pull down from the top and release, or focus the Refresh readings control with the keyboard.

[Water-level Map](http://127.0.0.1:5173/map?area=Subang+Jaya&category=station) — use the small refresh icon in the panel heading. Rainfall uses the same operation.

Interactive collection is currently a **localhost server capability**. A static deployed frontend needs a separately deployed trusted refresh endpoint. This increment does not update the already deployed AI worker image or rewrite saved assessment evidence. Production builds include the latest saved readings; local generations remain on this machine under `scripts/.monitoring-snapshots/`.

## Icon-only feedback refinement

Owner requested removal of refresh wording. Home now shows a circular loader during refresh; pull, outcome and error wording are screen-reader-only. Map retains its spinning refresh icon and has no visible status banner. A minimum 1.2-second cue prevents cached results from flashing; longer requests stay pending until complete. Completion collapses the Home indicator. 25 focused tests passed, Vite bundle passed, and controlled Chrome verification at 375 px confirmed pending/completion without a new JPS collection. General read/freshness errors and observation timestamps remain unchanged.
