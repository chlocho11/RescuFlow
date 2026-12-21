// UI component for About.
import { useLocation } from "react-router";
import { ShieldCheck } from "lucide-react";
import { MobilePage } from "../../app/layouts/MobilePage";

// Handles About for this feature.
export function About() {
  const volunteer = useLocation().pathname.startsWith("/volunteer/");
  return (
    <MobilePage
      title="About RescuFlow"
      back={volunteer ? "/volunteer/home" : "/"}
    >
      <div className="ios-about-identity">
        <ShieldCheck size={42} />
        <h2>RescuFlow</h2>
        <p>
          Flood awareness and rescue coordination for Selangor and Kuala Lumpur.
        </p>
      </div>
      <h2 className="ios-section-caption">Understand, request, coordinate</h2>
      <div className="ios-inset-group ios-about-copy">
        <p>
          Local flood information, structured SOS reporting and human-reviewed
          rescue coordination in one place.
        </p>
        <p>
          Firebase Authentication and Supabase connect sign-in, saved SOS
          requests, Admin review and approved Volunteer missions.
        </p>
      </div>
      <h2 className="ios-section-caption">Current implementation</h2>
      <div className="ios-inset-group ios-about-copy">
        <p>
          AI-assisted analysis is not connected. Administrators review the
          original reports; rescue decisions remain human-led.
        </p>
      </div>
      <h2 className="ios-section-caption">Data and device support</h2>
      <div className="ios-inset-group ios-about-copy">
        <p>
          River levels, measured rainfall and shelters use manual updates with
          source timestamps. Forecasts, radar and official weather warnings are
          shown separately.
        </p>
        <p>
          Browser notifications depend on permission and device support. Browser
          location is foreground only. Google Maps navigation does not guarantee
          a flood-safe route.
        </p>
      </div>
      <h2 className="ios-section-caption">Data credits</h2>
      <div className="ios-inset-group ios-about-copy">
        <p>
          Weather forecasts:{" "}
          <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">
            Open-Meteo
          </a>
          , including ECMWF map forecasts, under{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noreferrer"
          >
            CC BY 4.0
          </a>
          . Temperatures are rounded and forecast data are visualised for
          display.
        </p>
        <p>
          Official weather warnings:{" "}
          <a href="https://www.met.gov.my/" target="_blank" rel="noreferrer">
            MET Malaysia
          </a>{" "}
          via{" "}
          <a
            href="https://developer.data.gov.my/realtime-api/weather"
            target="_blank"
            rel="noreferrer"
          >
            data.gov.my
          </a>
          .
        </p>
        <p>
          Station observations:{" "}
          <a
            href="https://publicinfobanjir.water.gov.my/"
            target="_blank"
            rel="noreferrer"
          >
            JPS Public Infobanjir
          </a>
          . Shelter information:{" "}
          <a
            href="https://infobencanajkmv2.jkm.gov.my/"
            target="_blank"
            rel="noreferrer"
          >
            JKM Info Bencana
          </a>
          .
        </p>
        <p>
          Rain radar:{" "}
          <a
            href="https://www.rainviewer.com/"
            target="_blank"
            rel="noreferrer"
          >
            RainViewer
          </a>
          . Basemaps and external navigation: Google Maps.
        </p>
        <p>
          Shortcut icons by{" "}
          <a href="https://icons8.com/" target="_blank" rel="noreferrer">
            Icons8
          </a>
          .
        </p>
      </div>
    </MobilePage>
  );
}
