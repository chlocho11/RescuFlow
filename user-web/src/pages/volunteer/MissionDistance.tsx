// UI component for Mission Distance.
import { useState } from "react";
import { townDistanceKm } from "../citizen/nearbyStationReadings";
import type { RescuePoint } from "../citizen/sosModel";

type DistanceState =
  | { status: "idle" | "checking" }
  | { status: "ready"; kilometres: number; accuracy: number }
  | { status: "unavailable"; reason: string };

const displayDistance = new Intl.NumberFormat("en-MY", {
  style: "unit",
  unit: "kilometer",
  maximumFractionDigits: 1,
});

// Handles Mission Distance for this feature.
export function MissionDistance({ pickup }: { pickup: RescuePoint }) {
  const [estimate, setEstimate] = useState<DistanceState>({ status: "idle" });
  // Handles measure for this feature.
  function measure() {
    if (!navigator.geolocation) {
      setEstimate({
        status: "unavailable",
        reason: "Device location is unavailable in this browser.",
      });
      return;
    }
    setEstimate({ status: "checking" });
    navigator.geolocation.getCurrentPosition(
      ({ coords, timestamp }) => {
        const kilometres = townDistanceKm(
          { lat: coords.latitude, lng: coords.longitude },
          pickup,
        );
        if (
          !Number.isFinite(kilometres) ||
          !Number.isFinite(timestamp) ||
          Date.now() - timestamp > 30_000 ||
          !Number.isFinite(coords.accuracy) ||
          coords.accuracy < 0 ||
          coords.accuracy > 1000
        ) {
          setEstimate({
            status: "unavailable",
            reason:
              "A recent, accurate enough location is unavailable. Try again.",
          });
          return;
        }
        setEstimate({ status: "ready", kilometres, accuracy: coords.accuracy });
      },
      (error) =>
        setEstimate({
          status: "unavailable",
          reason:
            error.code === 1
              ? "Allow location access in your browser to check distance."
              : "Could not get your current location. Try again.",
        }),
      { maximumAge: 0, timeout: 10_000, enableHighAccuracy: true },
    );
  }

  return (
    <section className="volunteer-distance" aria-label="Distance to pickup">
      <h3>Distance to pickup</h3>
      <p>Uses your device location for this estimate.</p>
      <button
        className="rf-button"
        type="button"
        onClick={measure}
        disabled={estimate.status === "checking"}
        aria-busy={estimate.status === "checking"}
      >
        {estimate.status === "ready"
          ? "Update distance"
          : "Check distance from me"}
      </button>
      <div role="status">
        {estimate.status === "checking" && "Checking your location…"}
        {estimate.status === "ready" && (
          <>
            <strong>
              {estimate.kilometres < 0.1
                ? "Under 100 m"
                : displayDistance.format(estimate.kilometres)}
            </strong>{" "}
            straight-line distance
            <br />
            <small>Location accuracy ±{Math.round(estimate.accuracy)} m</small>
          </>
        )}
        {estimate.status === "unavailable" && estimate.reason}
      </div>
    </section>
  );
}
