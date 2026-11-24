# Shared chat contrast fix — 24 November 2026

The global paragraph rule in `styles/experience.css` sets `color: var(--rf-muted)`.
Message bubbles already set the correct foreground, but their paragraph did not
override that global rule. Sent messages consequently rendered grey on blue.

The shared `.rescue-message p` rule now explicitly inherits its bubble foreground.
This applies to Citizen and Volunteer messages, existing history, and both sent and
received variants without changing stored messages, navigation or the composer.

## Actual checks

- Read-only live browser inspection reproduced the reported problem: eight
  messages included sent and received variants; sent-text contrast was **1.26:1**.
- After the fix, sent text is white (`#fff`) on `#365f7d`, **6.80:1**. Received text
  is `#1c1c1e` on white, **17.01:1**. Timestamp contrast remains **6.80:1 / 6.38:1**.
- The same computed-style check passed under both Citizen and Volunteer frame
  classes. The original frame class was restored afterward. This was a CSS context
  check, not another sign-in or a message send; no message contents were captured.
- **25 existing tests / 3 files passed**: chat UI, conversation transport, Citizen
  route/Back and approved/pending Volunteer route access. Evidence: `evidence/2026-11-24-chat-contrast/verified/`.
- Shared app type/build/lint passed. The existing bundle-size advisory and three
  unrelated shared lint warnings remain.
- An additional mobile-emulation attempt timed out and yielded no rendered message
  samples; it does not establish a mobile pass. Viewport overrides were reset.
  Physical-phone acceptance was not performed. The corrected rule is shared and
  has no viewport-specific colour override.

The read-only browser regression function is retained at
`evidence/2026-11-24-chat-contrast/check-chat-contrast.js`. Invoke it on a populated
chat page; require `pass`, `hasSent`, and `hasReceived` for full variant coverage.
It reads computed colours/geometry only, never message text, identities or tokens.

## Where to check

1. Refresh the local app in the browser.
2. Citizen: **Track → assigned request → Message**.
3. Volunteer: **Missions → assigned mission → Message**.
4. Existing sent bubbles now have white text; received bubbles use dark text.

No messages or hosted data were changed. No push, deployment or paid API calls.
The pre-existing `user-web/src/lib/firebase.ts` edit was preserved.
