# Approved Citizen and Volunteer flow fixes

Owner approved all eight designs in chat on 22 November 2026: start with SOS
contact, work step by step, test and commit each fix, no push or deployment.
This is the binding scope; no repeat approval is needed for routine choices.

1. SOS uses authenticated owner's saved Profile name/phone by default. Explicit
   Edit changes this request only, never Profile. Preserve manual edits against
   late loads, receipt immutability, UID isolation and private profile projections.
2. Back restores the originating Home position after async content settles.
   A fresh Home navigation starts normally. Volunteer Home order is dashboard,
   available cases, quick actions, forecast; keep shared frame and availability.
3. In-app Refresh latest for warnings/Nearby; real MET updates use the existing
   public provider with validation and bounded requests. JPS refresh reloads the
   latest manually published file, not a new scrape. Display observed date/source
   separately from checked time. Keep latest available observations with actual
   date/age; expired warnings are previous updates, not active warnings. Never
   fabricate records to fill a genuinely absent source.
4. Citizen shell gets shared owned rescue events, in-app notice and nav counts.
   Alerts counts unread events; Track counts requests containing unseen updates.
   Viewing an update/request acknowledges relevant events. Initial history does
   not emit a burst of popups. Keep UID/browser-scoped read persistence, live
   updates, reconnect recovery, and push as a separate delivery channel.
5. Every approved Volunteer goes straight to Home (or safe mission intent) on
   both sign-in methods, including first approval. No approval/ID interstitial.
   Pending/rejected/unapproved users remain blocked. Preserve operational ID in
   records. This supersedes AGENTS' previous show-approval-once owner decision.
6. One Volunteer Missions route with Available, Active and Completed views.
   Rename nav Track to Missions; Home case links go here; legacy activity links
   redirect. Case detail sheets remain inside this same shared app frame.
7. Real private text chat and telephone handoff after assignment. Only submitting
   Citizen and assigned, currently approved Volunteer may access the conversation
   and active contact. Messages are durable, bounded and idempotent; use trusted
   commands, restrictive RLS and verified Firebase ownership. Completed history
   is read-only, phone actions stop. No attachment chat or Admin monitoring added.
8. Approved Volunteers see available/ongoing map summaries, including others'
   assignments, with status legend and an ownership outline/icon for their own.
   Other cases use server-generated coarse positions (about a 1 km grid), never
   private address/contact/photo/UID projections. Own assigned exact destination
   remains private and available for Google Maps navigation. Provide list fallback.

No new service/provider, no hosted migration, role grant, push or deployment.
Prepare local migrations/tests for 7/8. Attempt existing local database runtime
only without privileged configuration changes; record unavailable verification
honestly and continue independent work. No schema deployment inferred from approval.

Use fresh focused red/green tests, independent review and normal browser entry
checks where sessions permit. Keep automated, local database, live hosted reads
and physical-phone evidence separate. Final combined regression uses the Windows
keep-awake runner. Preserve all unrelated pre-existing edits.
