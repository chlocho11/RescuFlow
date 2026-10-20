import {
ArrowUpRight
} from "lucide-react";
import {
Link
} from "react-router";
import {
useScenario
} from "../../../user-web/src/app/context";
import { MapView } from "../../../user-web/src/components/maps/MapView";
import {
Heading,
Section
} from "../../../user-web/src/components/ui";
import { Audit } from "../components/Audit";
import { Escalation } from "../components/Escalation";

export function Overview() {
  const s = useScenario();
  return (
    <div className="admin-overview">
      <Heading
        title="Operational overview"
        subtitle="Review what needs attention, then open its workspace."
      />
      <nav className="rf-overview-summary" aria-label="Operational queues">
        {[
          [
            s.requests.filter((r) => r.status === "Under review").length,
            "Awaiting SOS review",
            "/sos",
          ],
          [
            s.requests.filter((r) =>
              ["Assigned", "En route", "Assistance in progress"].includes(
                r.status,
              ),
            ).length,
            "Active missions",
            "/missions",
          ],
          [
            s.volunteers.filter((v) => v.status === "Pending").length,
            "Pending applications",
            "/volunteers",
          ],
          [
            s.sources.filter(
              (v) => v.status !== "Healthy" && v.status !== "Disabled",
            ).length,
            "Sources need attention",
            "/sources",
          ],
        ].map(([number, text, href]) => (
          <Link key={String(text)} to={String(href)}>
            <strong>{number}</strong>
            <span>{text}</span>
            <ArrowUpRight size={17} />
          </Link>
        ))}
      </nav>
      <div className="rf-admin-columns">
        <Section title="Rescue situation">
          <MapView role="admin" compact />
          <Link className="rf-button secondary" to="/operations">
            Open Live Operations
          </Link>
        </Section>
        <Section title="Additional assistance">
          {s.escalations.length ? (
            s.escalations.map((e) => <Escalation key={e.id} id={e.id} />)
          ) : (
            <p className="rf-note">
              No assistance requests. Volunteer escalations appear here without
              automatically dispatching another responder.
            </p>
          )}
        </Section>
      </div>
      <Section title="Recent operations">
        <Audit limit={6} />
      </Section>
    </div>
  );
}
