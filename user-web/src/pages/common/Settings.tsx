import { Link, useLocation } from "react-router";
import { useEffect } from "react";
import { useSession } from "../../app/context";
import { MobilePage } from "../../app/layouts/MobilePage";
import { CitizenPushSettings } from "./CitizenPushSettings";
import { TownPreferences } from "./TownPreferences";

export function Settings() {
  const { session } = useSession();
  const { pathname, hash } = useLocation();
  const volunteer = pathname.startsWith("/volunteer");
  useEffect(() => {
    if (hash === "#town-preferences") document.getElementById("town-preferences")?.focus();
  }, [hash]);
  return (
    <MobilePage title="Settings" large back={volunteer?"/volunteer/home":"/"} backLabel="Home">
      {!volunteer && <>
        <h2 className="ios-section-caption">Notifications</h2>
        <CitizenPushSettings key={session?.uid} uid={session?.uid} />
      </>}
      <h2 className="ios-section-caption">Location</h2>
      <TownPreferences uid={session?.uid} />
      <div className="ios-inset-group"><p className="ios-settings-row">Choose Use current location on Home to request location permission from your browser.</p></div>
      {session && <><h2 className="ios-section-caption">Account</h2>
        <div className="ios-inset-group"><Link className="ios-settings-row" to={volunteer ? "/volunteer/profile" : "/profile"}>Profile information</Link></div></>}
      <h2 className="ios-section-caption">Help</h2>
      <div className="ios-inset-group"><Link className="ios-settings-row" to={volunteer ? "/volunteer/home?guide=replay" : "/?guide=replay"}>Replay guide</Link></div>
    </MobilePage>
  );
}
