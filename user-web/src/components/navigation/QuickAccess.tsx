// UI component for Quick Access.
import { GripVertical, Pencil } from "lucide-react";
import {
  Fragment,
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type PointerEvent,
  type ReactNode,
} from "react";
import { Dialog } from "../ui";
import "./QuickAccess.css";

type Shortcut = { id: string; label: string; content: ReactNode };
type Props = { scope: string; actions: Shortcut[]; volunteer?: boolean };

// Handles Quick Access for this feature.
export function QuickAccess(props: Props) {
  return <QuickAccessForProfile key={props.scope} {...props} />;
}

// Handles Quick Access For Profile for this feature.

function QuickAccessForProfile({ scope, actions, volunteer = false }: Props) {
  const storageKey = `rescuflow:quick-access:${scope}`;
  const titleId = useId();
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(
        localStorage.getItem(storageKey) ?? "[]",
      );
      return Array.isArray(value)
        ? value.filter((id): id is string => typeof id === "string")
        : [];
    } catch {
      return [];
    }
  });
  const [draft, setDraft] = useState<string[] | null>(null);
  const [error, setError] = useState(false);
  const [announcement, setAnnouncement] = useState("");
  const list = useRef<HTMLOListElement>(null);
  const drag = useRef<{
    id: string;
    pointer: number;
    grab: number;
    y: number;
    row: HTMLLIElement;
  } | null>(null);
  const positions = useRef<Map<Element, number>>(new Map());
  const keyboardHandle = useRef<HTMLButtonElement | null>(null);
  const byId = new Map(actions.map((action) => [action.id, action]));
  const order = [...new Set([...saved, ...byId.keys()])].filter((id) =>
    byId.has(id),
  );
  const visible = order.filter((id) => Boolean(byId.get(id)?.content));

  // Handles move for this feature.

  function move(index: number, target: number) {
    if (
      !draft ||
      index < 0 ||
      target < 0 ||
      target >= draft.length ||
      index === target
    )
      return;
    if (!window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
      positions.current = new Map(
        Array.from(list.current?.children ?? [], (row) => [
          row,
          row.getBoundingClientRect().top,
        ]),
      );
    }
    const next = [...draft];
    next.splice(target, 0, next.splice(index, 1)[0]);
    setDraft(next);
  }

  const positionDraggedRow = useCallback(() => {
    const active = drag.current;
    if (
      !active ||
      !list.current ||
      window.matchMedia?.("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const shift =
      active.y -
      list.current.getBoundingClientRect().top -
      active.grab -
      active.row.offsetTop;
    active.row.style.transform = `translateY(${shift}px)`;
  }, []);

  useLayoutEffect(() => {
    for (const [row, top] of positions.current) {
      if (row === drag.current?.row) continue;
      for (const animation of row.getAnimations?.() ?? []) {
        if (animation.id === "quick-access-shift") animation.cancel();
      }
      const distance = top - row.getBoundingClientRect().top;
      if (distance) {
        const animation = row.animate?.(
          [{ transform: `translateY(${distance}px)` }, { transform: "none" }],
          { duration: 180, easing: "ease-out" },
        );
        if (animation) animation.id = "quick-access-shift";
      }
    }
    positions.current.clear();
    positionDraggedRow();
    keyboardHandle.current?.focus({ preventScroll: true });
    keyboardHandle.current = null;
  }, [draft, positionDraggedRow]);

  // Handles start Drag for this feature.

  function startDrag(event: PointerEvent<HTMLButtonElement>, id: string) {
    const row = event.currentTarget.closest("li");
    if (!row || event.button !== 0 || drag.current) return;
    drag.current = {
      id,
      row,
      pointer: event.pointerId,
      grab: event.clientY - row.getBoundingClientRect().top,
      y: event.clientY,
    };
    row.dataset.dragging = "";
    list.current?.setPointerCapture?.(event.pointerId);
  }

  // Handles drag Row for this feature.

  function dragRow(event: PointerEvent<HTMLOListElement>) {
    const active = drag.current;
    if (!active || event.pointerId !== active.pointer || !draft) return;
    active.y = event.clientY;
    const centre =
      event.clientY -
      event.currentTarget.getBoundingClientRect().top -
      active.grab +
      active.row.offsetHeight / 2;
    const rows = Array.from(event.currentTarget.children) as HTMLLIElement[];
    // Handles distance for this feature.
    const distance = (row: HTMLLIElement) =>
      Math.abs(row.offsetTop + row.offsetHeight / 2 - centre);
    const target = rows.reduce(
      (nearest, row) => (distance(row) < distance(nearest) ? row : nearest),
      active.row,
    );
    move(draft.indexOf(active.id), rows.indexOf(target));
    positionDraggedRow();
  }

  // Handles clear Drag for this feature.

  function clearDrag() {
    const active = drag.current;
    if (!active) return;
    drag.current = null;
    delete active.row.dataset.dragging;
    active.row.style.transform = "";
    return active.id;
  }

  // Handles drop for this feature.

  function drop(event: PointerEvent<HTMLOListElement>) {
    if (event.pointerId !== drag.current?.pointer) return;
    const id = clearDrag();
    if (!id) return;
    setAnnouncement(
      `${byId.get(id)?.label} is in position ${(draft?.indexOf(id) ?? 0) + 1}.`,
    );
  }

  // Handles save for this feature.

  function save() {
    if (!draft) return;
    let index = 0;
    const next = order.map((id) => (draft.includes(id) ? draft[index++] : id));
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(next);
      clearDrag();
      setDraft(null);
    } catch {
      setError(true);
    }
  }

  return (
    <section
      className={volunteer ? undefined : "home-quick-panel"}
      aria-labelledby={titleId}
    >
      <div className="quick-access-heading">
        <h2 id={titleId}>{volunteer ? "Quick Actions" : "Quick access"}</h2>
        <button
          type="button"
          aria-label="Edit Quick access order"
          aria-haspopup="dialog"
          onClick={() => {
            setError(false);
            setAnnouncement("");
            setDraft(visible);
          }}
        >
          <Pencil size={16} aria-hidden="true" />
          Edit
        </button>
      </div>
      <nav
        className={volunteer ? "volunteer-dashboard-actions" : "home-shortcuts"}
        aria-label="Quick actions"
      >
        {visible.map((id) => (
          <Fragment key={id}>{byId.get(id)?.content}</Fragment>
        ))}
      </nav>
      {draft && (
        <div className="quick-access-editor">
          <Dialog
            title="Reorder Quick access"
            onClose={() => {
              clearDrag();
              setDraft(null);
            }}
          >
            <ol
              ref={list}
              aria-label="Shortcut order"
              onPointerMove={dragRow}
              onPointerUp={drop}
              onPointerCancel={drop}
              onLostPointerCapture={drop}
            >
              {draft.map((id, index) => {
                const label = byId.get(id)?.label ?? id;
                return (
                  <li key={id}>
                    <span>{label}</span>
                    <button
                      type="button"
                      className="quick-access-grip"
                      aria-label={`Reorder ${label}`}
                      aria-keyshortcuts="ArrowUp ArrowDown"
                      onPointerDown={(event) => startDrag(event, id)}
                      onKeyDown={(event) => {
                        if (
                          event.key !== "ArrowUp" &&
                          event.key !== "ArrowDown"
                        )
                          return;
                        event.preventDefault();
                        const target =
                          index + (event.key === "ArrowUp" ? -1 : 1);
                        if (target < 0 || target >= draft.length) return;
                        keyboardHandle.current = event.currentTarget;
                        move(index, target);
                        setAnnouncement(
                          `${label} is in position ${target + 1}.`,
                        );
                      }}
                    >
                      <GripVertical size={21} aria-hidden="true" />
                    </button>
                  </li>
                );
              })}
            </ol>
            <span className="ios-visually-hidden" role="status">
              {announcement}
            </span>
            {error && (
              <p role="alert">
                Couldn’t save this order on your device. Try again.
              </p>
            )}
            <button className="quick-access-save" type="button" onClick={save}>
              Save order
            </button>
          </Dialog>
        </div>
      )}
    </section>
  );
}
