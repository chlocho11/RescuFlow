import { timeLabel } from "../../../dev-mocks/scenario";
import {
useScenario
} from "../../../user-web/src/app/context";

export function Audit({ limit }: { limit?: number }) {
  const s = useScenario();
  return (
    <div className="rf-list">
      {s.audit.slice(0, limit || 100).map((a, i) => (
        <div className="rf-list-row" key={i}>
          <span>{a.text}</span>
          <small>{timeLabel(a.time)} MYT</small>
        </div>
      ))}
    </div>
  );
}
