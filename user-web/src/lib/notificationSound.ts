// Logic and data helpers for notification Sound.
let playback: HTMLAudioElement | undefined;

// Handles play Notification Sound for this feature.
export function playNotificationSound() {
  playback ??= new Audio(`${import.meta.env.BASE_URL}notification.wav`);
  // A burst of alerts shares the sound already playing.
  if (!playback.paused) return;
  playback.currentTime = 0;
  void playback.play()?.catch(() => {
    // Browsers may block sound until the user interacts with the app.
  });
}
