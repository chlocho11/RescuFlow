// UI component for Map Puller.
import { useRef, type RefObject } from "react";

// Handles Map Puller for this feature.
export function MapPuller({
  expanded,
  setExpanded,
  controls,
  buttonRef,
}: {
  expanded: boolean;
  setExpanded(value: boolean): void;
  controls: string;
  buttonRef?: RefObject<HTMLButtonElement | null>;
}) {
  const start = useRef<number | null>(null);
  const dragged = useRef(false);
  return (
    <button
      ref={buttonRef}
      type="button"
      className="citizen-map-sheet-toggle"
      aria-controls={controls}
      aria-expanded={expanded}
      aria-label={
        expanded ? "Collapse map information" : "Expand map information"
      }
      onPointerDown={(event) => {
        start.current = event.clientY;
        dragged.current = false;
        event.currentTarget.setPointerCapture?.(event.pointerId);
      }}
      onPointerCancel={() => {
        start.current = null;
      }}
      onPointerUp={(event) => {
        if (
          start.current !== null &&
          Math.abs(event.clientY - start.current) > 20
        ) {
          dragged.current = true;
          setExpanded(event.clientY < start.current);
        }
        start.current = null;
      }}
      onClick={(event) => {
        if (!dragged.current || event.detail === 0) setExpanded(!expanded);
        dragged.current = false;
      }}
    >
      <span className="citizen-map-grabber" aria-hidden="true" />
    </button>
  );
}
