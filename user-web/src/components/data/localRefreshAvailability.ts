// Logic and data helpers for local Refresh Availability.
// These manual collection endpoints exist only in the loopback Vite server.
// A static Hosting build must retain its snapshots without promising a refresh.
// Handles local Snapshot Refresh Available for this feature.
export function localSnapshotRefreshAvailable(
  dev = import.meta.env.DEV,
  hostname = window.location.hostname,
) {
  return dev && ["localhost", "127.0.0.1", "[::1]"].includes(hostname);
}
