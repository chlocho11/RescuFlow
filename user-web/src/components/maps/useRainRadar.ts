// Logic and data helpers for use Rain Radar.
import { useEffect, useState } from "react";
import {
  loadRadarFrames,
  readRadarCoverage,
  type RadarFrame,
} from "./rainViewer";

type Coverage = "covered" | "missing" | "error";

// Handles use Rain Radar for this feature.
export function useRainRadar(
  enabled: boolean,
  { lat, lng }: google.maps.LatLngLiteral,
) {
  const [revision, setRevision] = useState(0);
  const [frames, setFrames] = useState<RadarFrame[] | "error" | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [coverage, setCoverage] = useState<{
    lat: number;
    lng: number;
    value: Coverage;
  } | null>(null);
  const coverageStatus =
    coverage?.lat === lat && coverage.lng === lng ? coverage.value : null;

  useEffect(() => {
    if (!enabled) {
      setFrames(null);
      setCoverage(null);
      setPlaying(false);
      return;
    }
    const controller = new AbortController();
    void loadRadarFrames(controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setIndex(result.length - 1);
        setFrames(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFrames("error");
      });
    return () => controller.abort();
  }, [enabled, revision]);

  useEffect(() => {
    if (!enabled) return;
    const controller = new AbortController();
    void readRadarCoverage({ lat, lng }, controller.signal)
      .then((covered) => {
        if (!controller.signal.aborted)
          setCoverage({ lat, lng, value: covered ? "covered" : "missing" });
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setCoverage({ lat, lng, value: "error" });
      });
    return () => controller.abort();
  }, [enabled, lat, lng, revision]);

  useEffect(() => {
    if (
      !enabled ||
      !playing ||
      coverageStatus !== "covered" ||
      !Array.isArray(frames) ||
      frames.length < 2
    )
      return;
    const timer = window.setInterval(
      () => setIndex((value) => (value + 1) % frames.length),
      1000,
    );
    return () => window.clearInterval(timer);
  }, [enabled, playing, frames, coverageStatus]);

  return {
    reload: () => {
      setPlaying(false);
      setFrames(null);
      setCoverage(null);
      setRevision((value) => value + 1);
    },
    frames,
    index,
    playing,
    frame:
      enabled && coverageStatus === "covered" && Array.isArray(frames)
        ? frames[index]
        : undefined,
    status:
      coverageStatus === "missing"
        ? "No radar coverage at the map centre."
        : coverageStatus === "error"
          ? "Radar coverage could not be checked. Turn radar off and on to retry."
          : frames === "error"
            ? "Radar frames are unavailable. Turn radar off and on to retry."
            : !frames || !coverageStatus
              ? "Loading radar…"
              : null,
    seek(value: number) {
      setPlaying(false);
      setIndex(value);
    },
    togglePlayback() {
      if (!Array.isArray(frames) || frames.length < 2) return;
      if (!playing && index === frames.length - 1) setIndex(0);
      setPlaying(!playing);
    },
  };
}
