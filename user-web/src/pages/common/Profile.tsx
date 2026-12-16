// UI component for Profile.
import { useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { useScenario, useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";

// Handles Profile for this feature.
export function Profile({ volunteer = false }: { volunteer?: boolean }) {
  const s = useScenario();
  const { run } = useSession();
  const profile = volunteer ? s.profiles.volunteer : s.profiles.citizen;
  const [name, setName] = useState(profile.name);
  const [email, setEmail] = useState(s.profiles.volunteer.email);
  const navigate = useNavigate();
  const returnTo = new URLSearchParams(useLocation().search).get("returnTo");
  return (
    <MobilePage
      title="Your profile"
      back={volunteer ? "/volunteer/more" : "/"}
      backLabel={volunteer ? "More" : "Home"}
    >
      <div className="ios-profile-identity">
        <span>{profile.name.slice(0, 1) || "?"}</span>
        <h2>{profile.name || "Your account"}</h2>
        <p>{volunteer ? "Volunteer" : "Citizen"}</p>
      </div>
      <form
        className="ios-profile-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const ok = await run({
            type: "profile",
            role: volunteer ? "volunteer" : "citizen",
            name,
            phone: profile.phone,
            email,
          });
          if (ok && returnTo === "/sos") navigate("/sos");
        }}
      >
        <label>
          Full name
          <input
            autoComplete="name"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Authenticated phone
          <input value={profile.phone} readOnly />
        </label>
        <p className="ios-footer-copy">
          Phone changes require a separate verified flow in the final system.
        </p>
        {volunteer && (
          <label>
            Contact email
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </label>
        )}
        <button className="rf-button primary">Save changes</button>
      </form>
    </MobilePage>
  );
}
