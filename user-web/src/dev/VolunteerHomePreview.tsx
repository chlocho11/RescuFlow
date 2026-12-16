// UI component for Volunteer Home Preview.
import { useRef, useState } from "react";
import { useSession } from "../app/context";
import { HomeHeader } from "../components/navigation/HomeHeader";
import { SideNavigation } from "../components/navigation/SideNavigation";
import { BottomNavigation } from "../components/navigation/BottomNavigation";
import { VolunteerHome } from "../pages/volunteer/VolunteerHome";
import { createVolunteerHomePreview } from "./previewVolunteerHome";
import { CitizenHome } from "../pages/citizen/CitizenHome";
// Handles Home Preview for this feature.
export function HomePreview({
  active,
  volunteer,
}: {
  active: boolean;
  volunteer: boolean;
}) {
  const [source] = useState(() => createVolunteerHomePreview(active));
  const [drawer, setDrawer] = useState(false);
  const menu = useRef<HTMLButtonElement>(null);
  const { signOut } = useSession();
  return (
    <div
      className={`rf-app rf-home-screen ${volunteer ? "rf-volunteer" : "rf-citizen"}`}
    >
      <HomeHeader
        onMenu={() => setDrawer(true)}
        expanded={drawer}
        menuRef={menu}
      />
      <main className="rf-main">
        {volunteer ? (
          <VolunteerHome preview dataSource={source} />
        ) : (
          <CitizenHome />
        )}
      </main>
      <BottomNavigation volunteer={volunteer} preview />
      {drawer && (
        <SideNavigation
          volunteer={volunteer}
          signedIn={false}
          openerRef={menu}
          onClose={() => setDrawer(false)}
          onSignOut={signOut}
        />
      )}
    </div>
  );
}
