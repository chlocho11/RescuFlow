import { useEffect } from 'react';
import type { HomeArea } from '../pages/citizen/homeAreas';
import { syncCitizenWeatherArea } from './citizenPush';

// Registration/permission stays in Settings. This only updates an existing
// permitted device's selected town and never prompts for permission on navigation.
export function WeatherPushPreferenceSync({ uid, area }: { uid?: string; area: HomeArea }) {
  useEffect(() => {
    if (!uid) return;
    let active = true, pending = false;
    async function sync() {
      if (!active || pending || !uid) return;
      pending = true;
      try { await syncCitizenWeatherArea(uid, area); } catch { /* Settings can retry registration; resume/poll retries preference. */ }
      finally { pending = false; }
    }
    void sync();
    const resume = () => { if (!document.hidden) void sync(); };
    const interval = window.setInterval(resume, 60000);
    document.addEventListener('visibilitychange', resume);
    window.addEventListener('rescuflow:push-enabled', resume);
    return () => { active = false; window.clearInterval(interval); document.removeEventListener('visibilitychange', resume); window.removeEventListener('rescuflow:push-enabled', resume); };
  }, [uid, area]);
  return null;
}
