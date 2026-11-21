# Selected-town official weather notifications

21 November 2026. In-app Citizen notice plus browser Web Push, separate from SOS.

## Where to check

1. Citizen Home: select Klang in the location picker, which saves the town.
2. Settings: enable SOS & weather notifications and allow the browser prompt.
3. A fresh active matching MET bulletin appears as an in-app notice while another
   Citizen page is open. View warning opens the selected-town Alerts page.
4. Reading Alerts or dismissing the notice acknowledges that bulletin locally.
5. The hosted sender runs every minute using the existing citizen-push job. An
   enabled device receives one weather notification per bulletin; its click opens
   Alerts for the saved town. SOS notifications continue to open Track.

## Contracts

- The existing authenticated device registration remains unchanged. A new trusted
  command saves the selected town for that UID-owned push endpoint. Server maps
  the verified town list to warning districts. No device GPS is collected.
- Changing town synchronizes existing permitted devices without prompting again.
  Client writes serialize; superseded selections are skipped. Pending deliveries
  follow town changes; delivered bulletin receipts prevent repeat sends.
- Fresh cache <30 minutes, issued/validity times and explicit district match are
  required at claim and immediately before sending. TTL uses the absolute cache
  freshness/validity deadline, capped at five minutes.
- Delivery receipts are private, keyed per device/bulletin and retained 30 days
  after expiry. Retries are bounded and use a stable notification tag. This is
  not a guarantee of exactly-once physical delivery.
- The worker upgrades existing tabs, routes weather to Alerts, preserves SOS
  Track routing and suppresses expired delayed weather payloads.
- In-app notices are scoped to account/town/bulletin, stay in the app frame,
  and use existing cache freshness and expiry rules. They do not depend on push
  permission. Local acknowledgement is browser-specific, not a synced read receipt.

## Verification

- 10 push tests passed: worker lifecycle/routing/expiry, preference sync and
  actual serialized client RPC behaviour, UID changes, failure and retry.
- Two in-app notice tests passed: display/dismissal persistence and Alerts reading.
- Hosted transaction tests in supabase/tests/weather_push.sql executed against
  the proposed migration, rolled back successfully and sent no notifications.
  Cases: UID spoofing, unknown towns, KL mapping, repeated/duplicate records,
  claim leases, stale/expired/future warnings, town changes and pre-send area check.
- Type checking, focused lint and production build passed. Existing large-bundle
  advisory remains. Source station files retain lazy chunks.
- Applied only migration 202611210001_weather_push.sql after dry-run confirmation.
  Deployed citizen-push sender. Existing one-minute job was active, unchanged.
- Live Chrome Settings showed Notifications are on for this browser after owner
  permission. Saved preference was Klang. The real current MET warning produced
  one private receipt, one send attempt and one provider acceptance. A second
  sender invocation left all counts at one, verifying duplicate suppression.
- Owner confirmed receiving RescuFlow weather warning for Klang in Windows.
  The browser was open during this test; closed-tab weather delivery and phone
  delivery are not claimed.

## Phone support

After HTTPS deployment, supported phone browsers can display phone OS
notifications with permission. iPhone/iPad requires iOS/iPadOS 16.4+ and a Home
Screen web app. Add-to-Home-Screen installation compatibility and actual phone
delivery remain unverified; deploying alone does not prove phone push support.

[Apple web push requirements](https://developer.apple.com/documentation/usernotifications/sending-web-push-notifications-in-web-apps-and-browsers).
