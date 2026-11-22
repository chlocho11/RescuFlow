import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, ChevronRight } from "lucide-react";
import { pageReturn, appBackState } from "../../app/navigation";
import { accessQuery, safeReturnTo } from "./accessFlow";
export function ChooseRole() {
  const location = useLocation();
  const destination = pageReturn(location.state, "/", "Home");
  const [role, setRole] = useState("citizen");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  return <section className="access-page role-page">
    <Link className="access-back" to={destination.to} state={appBackState(location.state)}><ArrowLeft size={19} />Back</Link>
    <header><h1 className="role-title">Choose your role</h1><p>Choose a role to continue.</p></header>
    <fieldset className="access-roles"><legend className="citizen-map-sr">Your role</legend>
      {[["citizen", "Citizen", "Request help and track your rescue"], ["volunteer", "Volunteer", "Apply to help with flood response"]].map(([value, title, description]) => <label key={value} className={role === value ? "is-selected" : ""}>
        <span><strong>{title}</strong><small>{description}</small></span><input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} /><ChevronRight size={18} aria-hidden="true" />
      </label>)}
    </fieldset>
    <button className="access-primary role-continue" onClick={() => navigate(`${role === "volunteer" ? "/volunteer" : ""}/${params.get("intent") === "signup" ? "signup" : "login"}${accessQuery(safeReturnTo(params.get("returnTo") ?? "/"))}`, { state: location.state })}>Continue</button>
    <Link className="access-guest" to="/">Continue as guest</Link>
    {import.meta.env.DEV && <Link className="access-guest" to="/dev/preview">Skip login · development preview</Link>}
  </section>;
}
