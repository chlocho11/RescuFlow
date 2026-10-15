import { useScenario, useSession } from "../../user-web/src/experience/context";
import { Heading } from "../../user-web/src/experience/ui";
import "./AdminSettings.css";
export function AdminSettings() {
  const s=useScenario(); const {run}=useSession();
  return <><Heading title="Settings" subtitle="Workspace preferences for the local development scenario."/><div className="admin-settings"><section><header><h2>In-app updates</h2><p>Keep rescue updates visible in the workspace.</p></header><label><span><strong>Show in-app updates</strong><small>Critical mission status remains available in the mission queue.</small></span><input type="checkbox" checked={s.settings.inApp} onChange={e=>run({type:"settings",...s.settings,inApp:e.target.checked})}/></label><footer>Web push is not connected. Permission and browser support remain integration work.</footer></section><section><header><h2>Location preference</h2><p>Foreground browser location only.</p></header><label><span><strong>Enable location actions</strong><small>Permission is requested when a location action is used.</small></span><input type="checkbox" checked={s.settings.location} onChange={e=>run({type:"settings",...s.settings,location:e.target.checked})}/></label><footer>This preference does not grant browser permission or enable background tracking.</footer></section></div></>;
}
