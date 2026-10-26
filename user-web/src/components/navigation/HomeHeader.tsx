import { MapPin } from "lucide-react";
import type { RefObject } from "react";
import { useSearchParams } from "react-router";
import { homeAreas, resolveHomeArea } from "../../pages/citizen/homeData";
export function HomeHeader({ onMenu, expanded, menuRef }: { onMenu(): void; expanded: boolean; menuRef: RefObject<HTMLButtonElement | null> }) {
  const [params, setParams] = useSearchParams();
  return <header className="rf-user-header"><button className="rf-icon" onClick={onMenu} ref={menuRef} aria-label="Open menu" aria-expanded={expanded} aria-haspopup="dialog"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" aria-hidden="true"><path d="M4 6h16M4 12h11M4 18h6" /></svg></button><label className="home-area-control"><MapPin size={16} aria-hidden="true" /><select aria-label="Selected area" value={resolveHomeArea(params.get("area"))} onChange={event => { const next = new URLSearchParams(params); next.set("area", event.target.value); setParams(next, { replace: true }); }}>{Object.keys(homeAreas).map(area => <option key={area}>{area}</option>)}</select></label></header>;
}
