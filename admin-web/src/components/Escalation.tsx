import {
Link
} from "react-router";
import { timeLabel } from "../../../dev-mocks/scenario";
import {
useScenario,
useSession
} from "../../../user-web/src/app/context";
import {
Badge
} from "../../../user-web/src/components/ui";

export function Escalation({ id }: { id: string }) {
  const s = useScenario();
  const { run } = useSession();
  const e = s.escalations.find((e) => e.id === id)!;
  return (
    <div className="rf-escalation">
      <Badge>{e.acknowledged ? "Acknowledged" : "Assistance required"}</Badge>
      <Link to={`/missions/${e.requestId}`}>
        <h3>{e.requestId}</h3>
      </Link>
      <p>{e.reason}</p>
      <small>{timeLabel(e.time)} MYT</small>
      {!e.acknowledged && (
        <button
          className="rf-button secondary"
          onClick={() => run({ type: "acknowledge", id: e.id })}
        >
          Acknowledge for review
        </button>
      )}
    </div>
  );
}
