// Logic and data helpers for animate Map Reload.
// Handles animate Map Reload for this feature.
export function animateMapReload(trigger: HTMLElement) {
  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) return;
  const panel = trigger.closest(
    ".citizen-map-sheet-content, .citizen-map-radar, .citizen-map-forecast",
  );
  if (!panel) return;
  for (const content of panel.children) {
    if (content.matches(".citizen-map-sheet-header, .ios-visually-hidden"))
      continue;
    for (const animation of content.getAnimations?.() ?? []) {
      if (animation.id === "map-reload-fade") animation.cancel();
    }
    const fade = content.animate?.(
      [{ opacity: 1 }, { opacity: 0.42, offset: 0.28 }, { opacity: 1 }],
      { duration: 620, easing: "ease-in-out" },
    );
    if (fade) fade.id = "map-reload-fade";
  }
}
