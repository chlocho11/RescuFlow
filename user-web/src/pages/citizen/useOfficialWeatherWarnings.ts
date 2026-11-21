import { useEffect, useState } from 'react';
import { currentOfficialWeatherWarnings, loadOfficialWeatherWarnings, officialWarningFreshMs, type OfficialWarningFeed } from './officialWeatherWarnings';
import type { HomeArea } from './homeAreas';

export function useOfficialWeatherWarnings(area?: HomeArea) {
  const [result, setResult] = useState<{ area: HomeArea; feed: OfficialWarningFeed }>();
  const [clock, setClock] = useState(Date.now);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    if (!area) return;
    const selected = area, controller = new AbortController();
    let loading = false;
    async function load() {
      if (loading || controller.signal.aborted) return;
      loading = true;
      try {
        const feed = await loadOfficialWeatherWarnings(selected, controller.signal);
        if (!controller.signal.aborted) { setResult({ area: selected, feed }); setClock(Date.now()); }
      } finally { loading = false; }
    }
    void load();
    const poll = window.setInterval(() => { if (!document.hidden) void load(); }, 60000);
    const resume = () => { setClock(Date.now()); if (!document.hidden) void load(); };
    document.addEventListener('visibilitychange', resume);
    return () => { controller.abort(); window.clearInterval(poll); document.removeEventListener('visibilitychange', resume); };
  }, [area, attempt]);
  // Re-check expiry and cache age even when no newer response arrives.
  useEffect(() => {
    if (!result || !area || result.area !== area) return;
    const now = Date.now(), feed = result.feed;
    const boundaries = [now + 60000,
      ...(feed.fetchedAt ? [Date.parse(feed.fetchedAt) + officialWarningFreshMs] : []),
      ...feed.entries.map(item => Date.parse(item.validTo)),
    ].filter(value => value > now);
    const timer = window.setTimeout(() => setClock(Date.now()), Math.max(1, Math.min(...boundaries) - now));
    return () => window.clearTimeout(timer);
  }, [result, area, clock]);
  return {
    feed: area && result?.area === area ? currentOfficialWeatherWarnings(result.feed, clock) : null,
    retry: () => { setResult(undefined); setAttempt(value => value + 1); },
  };
}
