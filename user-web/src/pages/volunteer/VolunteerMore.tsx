import { BookOpen, ChevronRight, FileCheck, Info, LogOut, Map, Phone } from "lucide-react";
import { navigationOrigin } from "../../app/navigation";
import { Link, useLocation } from "react-router";
import { useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";

export function VolunteerMore() {
  const location = useLocation();
  const { signOut } = useSession();
  const groups = [
    { title: "Account", links: [
      { to: "/volunteer/application-status", text: "Application and credentials", icon: FileCheck, color: "var(--rf-blue-strong)" },
      { to: "/", text: "Public flood awareness", icon: Map, color: "var(--rf-blue-strong)" },
    ] },
    { title: "Emergency", links: [
      { to: "/volunteer/contacts", text: "Emergency contacts", icon: Phone, color: "#a83540" },
      { to: "/volunteer/preparedness", text: "Preparedness guide", icon: BookOpen, color: "#287657" },
    ] },
    { title: "About", links: [
      { to: "/volunteer/about", text: "About RescuFlow", icon: Info, color: "var(--rf-blue-strong)" },
    ] },
  ];
  return <MobilePage title="More" large back="/volunteer/home" backLabel="Home">
    <div className="ios-more">
      {groups.map(group => <section key={group.title}>
        <h2 className="ios-section-caption">{group.title}</h2>
        <div className="ios-inset-group">{group.links.map(({ to, text, icon: Icon, color }) =>
          <Link to={to} state={navigationOrigin(location)} key={to}>
            <span style={{ background: color }}><Icon size={20} aria-hidden="true" /></span>
            <strong>{text}</strong><ChevronRight size={17} aria-hidden="true" />
          </Link>
        )}</div>
      </section>)}
      <Link className="ios-signout" to="/" onClick={signOut}><LogOut size={20} aria-hidden="true" />Sign out</Link>
    </div>
  </MobilePage>;
}
