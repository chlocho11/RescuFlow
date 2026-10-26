import { useRef, useState } from "react";
import { useSession } from "../app/context";
import { HomeHeader } from "../components/navigation/HomeHeader";
import { SideNavigation } from "../components/navigation/SideNavigation";
import { BottomNavigation } from "../components/navigation/BottomNavigation";
import { VolunteerHome } from "../pages/volunteer/VolunteerHome";
import { createVolunteerHomePreview } from "./previewVolunteerHome";
export function VolunteerHomePreview({ active }: { active: boolean }) {
  const [source] = useState(() => createVolunteerHomePreview(active));
  const [drawer, setDrawer] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const { signOut } = useSession();
  return <div className="rf-app rf-volunteer rf-home-screen"><HomeHeader onMenu={() => setDrawer(true)} expanded={drawer} menuRef={menu} /><main className="rf-main"><VolunteerHome preview dataSource={source} /></main><BottomNavigation volunteer preview />{drawer && <SideNavigation volunteer signedIn={false} openerRef={menu} onClose={() => setDrawer(false)} onSignOut={signOut} />}</div>;
}
