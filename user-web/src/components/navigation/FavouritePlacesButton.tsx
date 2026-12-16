// UI component for Favourite Places Button.
import { QuickAccessIcon } from "./QuickAccessIcon";
import { useSearchParams } from "react-router";

// Handles favourite Places Param for this feature.
export const favouritePlacesParam = "favourites";

// Handles Favourite Places Button for this feature.
export function FavouritePlacesButton({
  volunteer = false,
}: {
  volunteer?: boolean;
}) {
  const [, setParams] = useSearchParams();
  return (
    <button
      type="button"
      className={volunteer ? undefined : "home-shortcut"}
      aria-haspopup="dialog"
      onClick={() => {
        setParams(
          (previous) => {
            const next = new URLSearchParams(previous);
            next.set(favouritePlacesParam, "1");
            return next;
          },
          { replace: true, preventScrollReset: true },
        );
      }}
    >
      <span
        className={
          volunteer ? "volunteer-dashboard-action-icon" : "home-shortcut-icon"
        }
        aria-hidden="true"
      >
        <QuickAccessIcon name="favourite" />
      </span>
      <strong>Favourite places</strong>
    </button>
  );
}
