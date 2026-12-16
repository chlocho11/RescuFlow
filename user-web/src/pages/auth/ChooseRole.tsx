// UI component for Choose Role.
import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { pageReturn, appBackState } from "../../app/navigation";
import { accessQuery, safeReturnTo } from "./accessFlow";

const roles = [
  {
    value: "citizen",
    title: "Citizen",
    description: "Request help and track your rescue.",
  },
  {
    value: "volunteer",
    title: "Volunteer",
    description: "Apply to help with flood response.",
  },
];

// Handles Choose Role for this feature.
export function ChooseRole() {
  const location = useLocation();
  const destination = pageReturn(location.state, "/", "Home");
  const [role, setRole] = useState("citizen");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  return (
    <section className="access-page role-page">
      <Link
        className="access-back"
        to={destination.to}
        state={appBackState(location.state)}
      >
        <ArrowLeft size={19} />
        Back
      </Link>
      <header>
        <h1 className="role-title">Choose your role</h1>
      </header>
      <fieldset className="access-roles">
        <legend className="citizen-map-sr">Your role</legend>
        {roles.map(({ value, title, description }) => (
          <label key={value} className={role === value ? "is-selected" : ""}>
            <span className={`role-art role-art-${value}`} aria-hidden="true" />
            <strong>{title}</strong>
            <small>{description}</small>
            <input
              type="radio"
              name="role"
              value={value}
              checked={role === value}
              onChange={() => setRole(value)}
            />
          </label>
        ))}
      </fieldset>
      <button
        className="access-primary role-continue"
        onClick={() =>
          navigate(
            `${role === "volunteer" ? "/volunteer" : ""}/${params.get("intent") === "signup" ? "signup" : "login"}${accessQuery(safeReturnTo(params.get("returnTo") ?? "/"))}`,
            { state: location.state },
          )
        }
      >
        Continue
      </button>
      <Link className="access-guest" to="/">
        Continue as guest
      </Link>
    </section>
  );
}
