import { MapPin } from "lucide-react";
import "./LocationLoading.css";

export function LocationLoading({ children }: { children: string }) {
  return <p className="location-loading" role="status"><MapPin aria-hidden="true" size={24} />{children}</p>;
}
