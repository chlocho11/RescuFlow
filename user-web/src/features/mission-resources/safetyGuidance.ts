// Logic and data helpers for safety Guidance.
export type SafetyContext = {
  emergency?: string;
  waterLevel?: string;
  extraHelp?: string[];
};

// General safety reminders selected from confirmed form fields, never inferred
// from free text or presented as Admin-approved rescue instructions.
// Handles flood Safety Reminders for this feature.
export function floodSafetyReminders(context?: SafetyContext): string[] {
  const reminders = [
    "Stay out of floodwater. Do not walk or drive through flooded roads; water can hide strong currents, debris and open drains.",
    "Keep away from fallen power lines and electrical equipment near water.",
  ];
  if (
    context?.emergency === "Trapped by floodwater" ||
    context?.waterLevel === "Above waist"
  ) {
    reminders.push(
      "Coordinate with Admin for trained water-rescue support. Do not attempt a water rescue beyond your training and equipment.",
    );
  } else if (context?.emergency === "Evacuation help") {
    reminders.push(
      "Confirm the evacuation arrangements with Admin before moving anyone. Do not use a flooded road as an evacuation route.",
    );
  }
  if (
    context?.extraHelp?.some((value) =>
      ["Child", "Older adult", "Person with disability"].includes(value),
    )
  ) {
    reminders.push(
      "Keep children and people needing extra assistance away from floodwater. Coordinate suitable assistance with Admin rather than asking them to wade.",
    );
  }
  if (
    context?.emergency === "Medical help" ||
    context?.extraHelp?.includes("Medical needs")
  ) {
    reminders.push(
      "Alert Admin to the reported medical needs so medical support can be arranged. Provide first aid only within your training.",
    );
  }
  return reminders;
}
