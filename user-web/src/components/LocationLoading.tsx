// UI component for Location Loading.
import { MapPin } from "lucide-react";
import "./LocationLoading.css";

// Handles Location Loading for this feature.
export function LocationLoading({ children }: { children: string }) {
  return (
    <p className="location-loading" role="status">
      <MapPin aria-hidden="true" size={24} />
      <span>
        {children}
        <span className="loading-placeholder" aria-hidden="true" />
      </span>
    </p>
  );
}
