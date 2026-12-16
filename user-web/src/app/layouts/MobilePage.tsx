// UI component for Mobile Page.
import { ChevronLeft } from "lucide-react";
import type { ReactNode } from "react";
import { pageReturn, appBackState } from "../navigation";
import { Link, useLocation } from "react-router";

// Handles Mobile Page for this feature.
export function MobilePage({
  title,
  back = "/",
  backLabel = "Home",
  large = false,
  desktop = false,
  ignoreOrigin = false,
  children,
}: {
  title: string;
  back?: string;
  backLabel?: string;
  large?: boolean;
  desktop?: boolean;
  ignoreOrigin?: boolean;
  children: ReactNode;
}) {
  const location = useLocation();
  const destination = pageReturn(
    ignoreOrigin ? undefined : location.state,
    back,
    backLabel,
  );
  if (desktop) return <>{children}</>;
  return (
    <div className={`ios-page${large ? " ios-page-large" : ""}`}>
      <header className="ios-navigation">
        <Link
          to={destination.to}
          state={ignoreOrigin ? undefined : appBackState(location.state)}
          aria-label={`Back to ${destination.label}`}
        >
          <ChevronLeft size={25} />
          <span>{destination.label}</span>
        </Link>
        <span className="ios-navigation-title">{large ? "" : title}</span>
        <span className="ios-navigation-balance" aria-hidden="true" />
      </header>
      {large ? (
        <h1 className="ios-large-title">{title}</h1>
      ) : (
        <h1 className="ios-visually-hidden">{title}</h1>
      )}
      {children}
    </div>
  );
}
