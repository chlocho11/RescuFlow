// Logic and data helpers for rain Viewer.
// Handles radar Zoom for this feature.
export const radarZoom = 7;
const tileSize = 256;
const tileHost = "https://tilecache.rainviewer.com";
const metadata = "https://api.rainviewer.com/public/weather-maps.json";
const tileCount = 2 ** radarZoom;

export type RadarFrame = { time: number; path: string };

// Handles load Radar Frames for this feature.
export async function loadRadarFrames(
  signal: AbortSignal,
): Promise<RadarFrame[]> {
  const response = await fetch(metadata, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  });
  if (!response.ok) throw new Error("RainViewer frames unavailable");
  // Handles payload for this feature.
  const payload = (await response.json()) as {
    host?: string;
    radar?: { past?: RadarFrame[] };
  };
  if (payload.host !== tileHost || !Array.isArray(payload.radar?.past))
    throw new Error("Invalid radar metadata");
  const frames = new Map<number, RadarFrame>();
  for (const frame of payload.radar.past) {
    if (
      Number.isSafeInteger(frame?.time) &&
      frame.time > 0 &&
      frame.time <= Date.now() / 1000 &&
      typeof frame.path === "string" &&
      /^\/v2\/radar\/[a-z0-9]+$/i.test(frame.path)
    ) {
      frames.set(frame.time, frame);
    }
  }
  const recent = [...frames.values()].sort((a, b) => a.time - b.time).slice(-6);
  if (!recent.length) throw new Error("No recent radar frames");
  return recent;
}

// Handles radar Tile Url for this feature.
export function radarTileUrl(
  frame: RadarFrame,
  point: google.maps.Point,
  zoom: number,
) {
  if (zoom !== radarZoom || point.y < 0 || point.y >= tileCount) return null;
  // Handles x for this feature.
  const x = ((point.x % tileCount) + tileCount) % tileCount;
  return `${tileHost}${frame.path}/${tileSize}/${zoom}/${x}/${point.y}/2/1_0.png`;
}

// Handles read Radar Coverage for this feature.
export async function readRadarCoverage(
  point: google.maps.LatLngLiteral,
  signal: AbortSignal,
) {
  const lat = Math.max(-85.05112878, Math.min(85.05112878, point.lat));
  // Handles lon for this feature.
  const lon = (((point.lng + 180) % 360) + 360) % 360;
  // Handles world X for this feature.
  const worldX = (lon / 360) * tileCount;
  const worldY = Math.max(
    0,
    Math.min(
      tileCount - 1 / tileSize,
      ((1 - Math.asinh(Math.tan((lat * Math.PI) / 180)) / Math.PI) / 2) *
        tileCount,
    ),
  );
  const x = Math.floor(worldX),
    y = Math.floor(worldY);
  const url = `${tileHost}/v2/coverage/0/${tileSize}/${radarZoom}/${x}/${y}/0/0_0.png`;
  const response = await fetch(url, {
    signal: AbortSignal.any([signal, AbortSignal.timeout(8000)]),
  });
  if (!response.ok) throw new Error("RainViewer coverage unavailable");
  const bitmap = await createImageBitmap(await response.blob());
  try {
    if (bitmap.width !== tileSize || bitmap.height !== tileSize)
      throw new Error("Invalid radar coverage tile");
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("Coverage decoding unavailable");
    context.drawImage(
      bitmap,
      Math.floor((worldX - x) * tileSize),
      Math.floor((worldY - y) * tileSize),
      1,
      1,
      0,
      0,
      1,
      1,
    );
    const [red, green, blue, alpha] = context.getImageData(0, 0, 1, 1).data;
    if (alpha === 0) return true;
    if (red === 0 && green === 0 && blue === 0) return false;
    throw new Error("Unrecognised radar coverage mask");
  } finally {
    bitmap.close();
  }
}
