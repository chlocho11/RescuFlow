import "./ActionSpinner.css";

/** The adjacent button label announces the pending action. */
export function ActionSpinner() {
  return <span aria-hidden="true" className="action-spinner" />;
}
