// UI component for Quick Access Icon.
// Handles Quick Access Icon for this feature.
export function QuickAccessIcon({
  name,
}: {
  name: "sos" | "favourite" | "preparedness" | "map" | "alarm" | "checklist";
}) {
  return (
    <img
      src={`${import.meta.env.BASE_URL}quick-access-icons/${name}.png`}
      width={26}
      height={26}
      alt=""
    />
  );
}
