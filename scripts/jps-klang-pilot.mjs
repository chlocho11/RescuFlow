// Node 24: node scripts/jps-klang-pilot.mjs
// Add --include-browser-sources for a separate rainfall and warning check in Edge on Windows.
import { spawn } from "node:child_process";
import { mkdtemp, readFile, realpath, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { setTimeout as sleep } from "node:timers/promises";

const base = "https://publicinfobanjir.water.gov.my";
const rainPage = `${base}/hujan-cfop/?state=SEL`;
const warningPage = `${base}/ramalan/amaran-banjir/?lang=en`;
const riverEndpoint = `${base}/wp-content/themes/enlighten/query/getwaterlevellast7dayslead.php`;
const stations = [
  { name: "Kg. Lombong", riverGauge: "0232961WL", rainGauge: "0232961RF", history: "27233", heading: "Kg. Lombong" },
  { name: "Taman Desa Kemuning", riverGauge: "3015402", rainGauge: "3015002", history: "DESAKEMUNING", heading: "Taman Desa Kemuning" },
  { name: "Kg. Perepat, Kapar", riverGauge: "0220301WL", rainGauge: "0220301RF", history: "26558", heading: "Kg. Perepat" },
];

function observationTime(value) {
  const match = typeof value === "string" && value.match(/^(\d{2})\/(\d{2})\/(\d{4})\s+(\d{2}:\d{2})(?::(\d{2}))?$/);
  if (!match) return null;
  const [, day, month, year, time, seconds = "00"] = match;
  const timestamp = `${year}-${month}-${day}T${time}:${seconds}+08:00`;
  return Number.isFinite(Date.parse(timestamp)) ? timestamp : null;
}

function reading(value) {
  if (!/^-?\d+(?:\.\d+)?$/.test(value ?? "")) return null;
  const number = Number(value);
  return Number.isFinite(number) && number !== -9999 ? number : null;
}

export function readRiver(rows, now) {
  const observations = rows.map(row => ({
    observedAt: observationTime(row?.dt), meters: reading(row?.clean),
  })).filter(row => {
    const time = Date.parse(row.observedAt);
    return time <= now && time % (15 * 60_000) === 0;
  })
    .sort((a, b) => b.observedAt.localeCompare(a.observedAt));
  const latest = observations[0] ?? { observedAt: null, meters: null };
  return { latest, lastAvailable: observations.find(row => row.meters !== null) ?? null };
}

async function fetchRiver(station) {
  const source = `${base}/wl-graph/?stationid=${station.history}&lang=en`;
  const endpoint = new URL(riverEndpoint);
  endpoint.search = new URLSearchParams({ extra: "", station: station.history });
  try {
    const response = await fetch(endpoint, { signal: AbortSignal.timeout(15000) });
    if (!response.ok) throw new Error(`JPS returned HTTP ${response.status}`);
    const payload = await response.json();
    if (!Array.isArray(payload?.values) || typeof payload.info?.name !== "string" ||
        !payload.info.name.includes(station.heading)) throw new Error("Unexpected JPS station history");
    const history = readRiver(payload.values, Date.now());
    if (!history.latest.observedAt) throw new Error("No usable station timestamps");
    return { source, sourceStatus: "read", ...history };
  } catch (error) {
    return { source, sourceStatus: "unavailable", reason: error.message, ...readRiver([], Date.now()) };
  }
}

export function readRain(rows, gauge, now) {
  const matches = rows.filter(row => row.length >= 10 && row.slice(1, 3).includes(gauge) && row[5]?.toLowerCase() === "klang")
    .map(row => {
      const gaugeStatus = row.at(-1);
      const measured = reading(row.at(-2));
      return {
        observedAt: observationTime(row[6]), gaugeStatus,
        millimeters: gaugeStatus === "ON" && measured !== null && measured >= 0 ? measured : null,
      };
    }).filter(row => row.observedAt && Date.parse(row.observedAt) <= now)
    .sort((a, b) => b.observedAt.localeCompare(a.observedAt) || Number(b.gaugeStatus === "ON") - Number(a.gaugeStatus === "ON"));
  return matches[0] ?? { observedAt: null, gaugeStatus: null, millimeters: null };
}

export function readWarnings(rows) {
  if (rows.some(row => row.length === 1 && row[0] === "No flood forecasted")) return { status: "none_listed" };
  const records = rows.filter(row => row.length >= 8 && /^\d+$/.test(row[0])).map(row => ({
    area: row[1], state: row[2], alertType: row[4], issued: row[5], forecastStart: row[6], forecastEnd: row[7],
  }));
  return records.length ? { status: "listed", records } : { status: "unavailable" };
}

async function until(read, timeout = 22000) {
  const end = Date.now() + timeout;
  while (Date.now() < end) {
    const value = await read().catch(() => null);
    if (value) return value;
    await sleep(350);
  }
  throw new Error("Timed out reading the public page");
}

async function readPage(call, url, expression) {
  try {
    await call("Page.navigate", { url });
    const { pathname, search } = new URL(url);
    return await until(async () => {
      const source = `location.pathname === ${JSON.stringify(pathname)} && location.search.startsWith(${JSON.stringify(search)}) && (${expression})`;
      const { result } = await call("Runtime.evaluate", { expression: source, returnByValue: true });
      return result.value;
    });
  } catch {
    return null;
  }
}

async function readBrowserPages(call) {
  const rows = `[...document.querySelectorAll("tr")].map(row=>[...row.cells].map(cell=>cell.innerText.trim()))`;
  const rainRows = await readPage(call, rainPage, `(() => {
    if (![...document.querySelectorAll("th")].some(cell=>/Jumlah 1 Jam|Total 1 Hour/i.test(cell.innerText))) return null;
    const rows = ${rows}.filter(row=>row[5]?.toLowerCase()==="klang" && row.slice(1,3).some(id=>${JSON.stringify(stations.map(station => station.rainGauge))}.includes(id)));
    return rows.length ? rows : null;
  })()`);
  const warningRows = await readPage(call, warningPage, `(() => {
    const table = [...document.querySelectorAll("table")].find(table=>[...table.rows].some(row=>
      [...row.cells].some(cell=>cell.innerText.trim()==="Forecast Start")));
    const rows = table && [...table.rows].map(row=>[...row.cells].map(cell=>cell.innerText.trim()))
      .filter(row=>row[0]==="No flood forecasted" || /^\\d+$/.test(row[0]));
    return rows?.length ? rows : null;
  })()`);
  return { rainRows, warningRows };
}

async function fetchBrowserSources() {
  const programFiles = process.env["ProgramFiles(x86)"] ?? "C:\\Program Files (x86)";
  const edgePath = join(programFiles, "Microsoft", "Edge", "Application", "msedge.exe");
  const temporaryRoot = await realpath(tmpdir());
  const profile = await mkdtemp(join(temporaryRoot, "rescuflow-jps-"));
  const browser = spawn(edgePath, ["--headless=new", "--disable-gpu", "--no-first-run", "--remote-debugging-port=0",
    `--user-data-dir=${profile}`, "about:blank"], { windowsHide: true, stdio: "ignore" });
  let spawnError;
  browser.on("error", error => { spawnError = error; });
  const browserExited = new Promise(resolve => browser.once("exit", resolve));
  let socket;
  try {
    const port = await until(async () => (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split(/\r?\n/)[0]);
    const target = await until(async () => {
      const response = await fetch(`http://127.0.0.1:${port}/json/list`, { signal: AbortSignal.timeout(3000) });
      return (await response.json()).find(tab => tab.type === "page" && tab.url === "about:blank");
    });
    socket = new WebSocket(target.webSocketDebuggerUrl);
    await until(async () => socket.readyState === WebSocket.OPEN, 5000);
    let id = 0;
    function call(method, params) {
      return new Promise((resolve, reject) => {
        const requestId = ++id;
        const timeout = setTimeout(() => {
          socket.removeEventListener("message", handle);
          reject(new Error("Edge did not respond"));
        }, 3500);
        function handle({ data }) {
          const message = JSON.parse(data);
          if (message.id !== requestId) return;
          clearTimeout(timeout);
          socket.removeEventListener("message", handle);
          if (message.error) reject(new Error(message.error.message));
          else resolve(message.result);
        }
        socket.addEventListener("message", handle);
        socket.send(JSON.stringify({ id: requestId, method, params }));
      });
    }
    return await readBrowserPages(call);
  } catch (error) {
    throw spawnError ?? error;
  } finally {
    if (socket?.readyState === WebSocket.OPEN) {
      socket.send(JSON.stringify({ id: 0, method: "Browser.close" }));
      await Promise.race([browserExited, sleep(1800)]);
    }
    socket?.close();
    if (browser.exitCode === null && !spawnError) browser.kill();
    const resolved = await realpath(profile);
    if (dirname(resolved) === temporaryRoot && resolved === profile) {
      await rm(resolved, { recursive: true, force: true, maxRetries: 5, retryDelay: 200 }).catch(() => {});
    }
  }
}

async function main(args) {
  const includeBrowserSources = args.length === 1 && args[0] === "--include-browser-sources";
  if (args.length && !includeBrowserSources) {
    throw new Error("Usage: node scripts/jps-klang-pilot.mjs [--include-browser-sources]");
  }
  const results = [];
  for (const { name, riverGauge, rainGauge, ...station } of stations) {
    results.push({ location: name, riverGauge, rainGauge, cleanedRiver: await fetchRiver(station) });
  }
  const { rainRows, warningRows } = includeBrowserSources ? await fetchBrowserSources() : {};
  for (const result of results) {
    result.measuredRainLastHour = {
      source: rainPage,
      sourceStatus: includeBrowserSources ? rainRows ? "read" : "unavailable" : "not_checked",
      ...readRain(rainRows ?? [], result.rainGauge, Date.now()),
    };
  }
  console.log(JSON.stringify({
    retrievedAt: new Date().toISOString(), stations: results,
    officialFloodWarnings: {
      source: warningPage,
      ...(includeBrowserSources ? readWarnings(warningRows ?? []) : { status: "not_checked" }),
    },
  }, null, 2));
  if (results.some(result => result.cleanedRiver.sourceStatus === "unavailable")) process.exitCode = 1;
}

if (import.meta.main) await main(process.argv.slice(2));
