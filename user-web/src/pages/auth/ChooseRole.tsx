import { useState } from "react";
import { Link, useLocation, useNavigate, useSearchParams } from "react-router";
import { ArrowLeft, House, LifeBuoy } from "lucide-react";
import { pageReturn, appBackState } from "../../app/navigation";
import { accessQuery, safeReturnTo } from "./accessFlow";

const roles = [
  { value: "citizen", title: "Citizen", description: "Request help and track your rescue.", Icon: House },
  { value: "volunteer", title: "Volunteer", description: "Apply to help with flood response.", Icon: LifeBuoy },
];

export function ChooseRole() {
  const location = useLocation();
  const destination = pageReturn(location.state, "/", "Home");
  const [role, setRole] = useState("citizen");
  const [params] = useSearchParams();
  const navigate = useNavigate();
  return <section className="access-page role-page">
    <Link className="access-back" to={destination.to} state={appBackState(location.state)}><ArrowLeft size={19} />Back</Link>
    <header><h1 className="role-title">Choose your role</h1></header>
    <fieldset className="access-roles"><legend className="citizen-map-sr">Your role</legend>
      {roles.map(({ value, title, description, Icon }) => <label key={value} className={role === value ? "is-selected" : ""}>
        <span className="role-art" aria-hidden="true"><Icon size={44} strokeWidth={1.5} /></span>
        <strong>{title}</strong><small>{description}</small>
        <input type="radio" name="role" value={value} checked={role === value} onChange={() => setRole(value)} />
      </label>)}
    </fieldset>
    <button className="access-primary role-continue" onClick={() => navigate(`${role === "volunteer" ? "/volunteer" : ""}/${params.get("intent") === "signup" ? "signup" : "login"}${accessQuery(safeReturnTo(params.get("returnTo") ?? "/"))}`, { state: location.state })}>Continue</button>
    <Link className="access-guest" to="/">Continue as guest</Link>
    {import.meta.env.DEV && <Link className="access-guest" to="/dev/preview">Skip login · development preview</Link>}
  </section>;
}
