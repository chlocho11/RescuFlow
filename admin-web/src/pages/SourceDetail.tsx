import {
useParams
} from "react-router";
import {
useScenario,
useSession
} from "../../../user-web/src/app/context";
import {
Badge,
Empty,
Heading,
Section
} from "../../../user-web/src/components/ui";

export function SourceDetail() {
  const { id } = useParams();
  const s = useScenario();
  const { run } = useSession();
  const source = s.sources.find((v) => v.id === id);
  if (!source)
    return <Empty title="Source not found">Return to Data Sources.</Empty>;
  return (
    <div className="admin-source-detail">
      <Heading title={source.provider} subtitle={source.type} back="/sources" />
      <div className="admin-source-status"><Badge>{source.status}</Badge><span>{source.method}</span></div>
      <div className="rf-admin-columns">
        <Section title="Health and freshness">
          <dl className="rf-facts">
            {[
              ["Integration method", source.method],
              ["Last checked", source.checked],
              ["Last successful sync", source.synced],
              ["Latest actual source data", source.dataTime],
              ["Expected frequency", source.frequency],
            ].map(([label, value]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>{value}</dd>
              </div>
            ))}
          </dl>
          <button
            className="rf-button secondary"
            onClick={() => run({ type: "sourceCheck", id: source.id })}
          >
            Run sample check
          </button>
        </Section>
        <Section title="Recent failure">
          <p className={source.error ? "rf-error" : "rf-note"}>
            {source.error || "No errors in the latest sample run."}
          </p>
          <p>
            Inspect retrieval, parsing, field validation and source timestamps
            before treating an empty result as a safe condition.
          </p>
        </Section>
      </div>
      <Section title="Sync history">
        <div className="rf-table-wrap">
          <table className="rf-table">
            <thead>
              <tr>
                <th>Attempt time</th>
                <th>Result</th>
                <th>Records processed</th>
              </tr>
            </thead>
            <tbody>
              {source.history.map((h, i) => (
                <tr key={i}>
                  <td>{h.time} MYT</td>
                  <td>{h.result}</td>
                  <td>{h.records}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>
    </div>
  );
}
