import { useState } from "react";
import { useNavigate } from "react-router";
import { useScenario,useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";

export function VolunteerApplication() {
  const s = useScenario();
  const v = s.volunteers.find((v) => v.id === "V-018")!;
  const { run } = useSession();
  const navigate = useNavigate();
  const [name, setName] = useState(v.name);
  const [email, setEmail] = useState(v.email);
  const [organisation, setOrganisation] = useState(v.organisation);
  const [ic, setIc] = useState("");
  const [cert, setCert] = useState("");
  return (
    <MobilePage title="Volunteer application" back="/volunteer/more" backLabel="More">
      <p className="ios-footer-copy">Submit identity evidence and volunteer or rescue certification for Admin review.</p>
      <form
        className="ios-application-form"
        onSubmit={async (e) => {
          e.preventDefault();
          if (
            await run({
              type: "application",
              name,
              email,
              organisation,
              documents: [ic, cert].filter(Boolean),
            })
          )
            navigate("/volunteer/application-status");
        }}
      >
        <h2 className="ios-section-caption">Your details</h2><div className="ios-inset-group">
        <label>
          Full name as shown on IC
          <input
            required
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Contact email
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Organisation (optional)
          <input
            value={organisation}
            onChange={(e) => setOrganisation(e.target.value)}
          />
        </label>
        </div><h2 className="ios-section-caption">Credentials</h2><div className="ios-inset-group">
        <label>
          Identity document
          <input
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setIc(e.target.files?.[0]?.name || "")}
          />
        </label>
        {ic && <p>{ic}</p>}
        <label>
          Volunteer / rescue certification
          <input
            type="file"
            required
            accept=".pdf,.jpg,.jpeg,.png"
            onChange={(e) => setCert(e.target.files?.[0]?.name || "")}
          />
        </label>
        {cert && <p>{cert}</p>}
        </div>
        <p className="ios-footer-copy">
          Use sample files only. This UI records filenames; nothing is uploaded.
          RescuFlow reviews eligibility and does not legally certify Volunteers.
        </p>
        <label className="rf-check">
          <input type="checkbox" required />I confirm that the submitted
          information is accurate for this application.
        </label>
        <button className="rf-button primary">Submit application</button>
      </form>
    </MobilePage>
  );
}
