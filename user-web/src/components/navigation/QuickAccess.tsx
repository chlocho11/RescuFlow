import { ArrowDown, ArrowUp, Pencil } from "lucide-react";
import { Fragment, useId, useState, type ReactNode } from "react";
import { Dialog } from "../ui";
import "./QuickAccess.css";

type Shortcut = { id: string; label: string; content: ReactNode };
type Props = { scope: string; actions: Shortcut[]; volunteer?: boolean };

export function QuickAccess(props: Props) {
  return <QuickAccessForProfile key={props.scope} {...props} />;
}

function QuickAccessForProfile({ scope, actions, volunteer = false }: Props) {
  const storageKey = `rescuflow:quick-access:${scope}`;
  const titleId = useId();
  const [saved, setSaved] = useState<string[]>(() => {
    try {
      const value: unknown = JSON.parse(localStorage.getItem(storageKey) ?? "[]");
      return Array.isArray(value) ? value.filter((id): id is string => typeof id === "string") : [];
    } catch {
      return [];
    }
  });
  const [draft, setDraft] = useState<string[] | null>(null);
  const [error, setError] = useState(false);
  const byId = new Map(actions.map(action => [action.id, action]));
  const order = [...new Set([...saved, ...byId.keys()])].filter(id => byId.has(id));
  const visible = order.filter(id => Boolean(byId.get(id)?.content));

  function move(index: number, direction: -1 | 1) {
    if (!draft || index + direction < 0 || index + direction >= draft.length) return;
    const next = [...draft];
    [next[index], next[index + direction]] = [next[index + direction], next[index]];
    setDraft(next);
  }

  function save() {
    if (!draft) return;
    let index = 0;
    const next = order.map(id => draft.includes(id) ? draft[index++] : id);
    try {
      localStorage.setItem(storageKey, JSON.stringify(next));
      setSaved(next);
      setDraft(null);
    } catch {
      setError(true);
    }
  }

  return <section className={volunteer ? undefined : "home-quick-panel"} aria-labelledby={titleId}>
    <div className="quick-access-heading">
      <h2 id={titleId}>{volunteer ? "Quick Actions" : "Quick access"}</h2>
      <button type="button" aria-label="Edit Quick access order" aria-haspopup="dialog" onClick={() => { setError(false); setDraft(visible); }}>
        <Pencil size={16} aria-hidden="true" />Edit
      </button>
    </div>
    <nav className={volunteer ? "volunteer-dashboard-actions" : "home-shortcuts"} aria-label="Quick actions">
      {visible.map(id => <Fragment key={id}>{byId.get(id)?.content}</Fragment>)}
    </nav>
    {draft && <div className="quick-access-editor">
      <Dialog title="Reorder Quick access" onClose={() => setDraft(null)}>
        <ol aria-label="Shortcut order">
          {draft.map((id, index) => {
            const label = byId.get(id)?.label ?? id;
            return <li key={id}>
              <span>{label}</span>
              <button type="button" aria-label={`Move ${label} up`} disabled={index === 0} onClick={() => move(index, -1)}><ArrowUp size={18} aria-hidden="true" /></button>
              <button type="button" aria-label={`Move ${label} down`} disabled={index === draft.length - 1} onClick={() => move(index, 1)}><ArrowDown size={18} aria-hidden="true" /></button>
            </li>;
          })}
        </ol>
        {error && <p role="alert">Couldn’t save this order on your device. Try again.</p>}
        <button className="quick-access-save" type="button" onClick={save}>Save order</button>
      </Dialog>
    </div>}
  </section>;
}
