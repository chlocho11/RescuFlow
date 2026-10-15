// Synthetic design-validation records. These are not Firestore schemas or security rules.
export type Status =
  | "Under review"
  | "Approved"
  | "Assigned"
  | "En route"
  | "Assistance in progress"
  | "Completed"
  | "Rejected"
  | "Cancelled";
export type Role = "citizen" | "volunteer" | "admin";
export type Position = { lat: number; lng: number };
export type Request = {
  id: string;
  citizenId: string;
  name: string;
  phone: string;
  area: string;
  location: Position;
  approximate: Position;
  people: number;
  description: string;
  vulnerabilities: string[];
  emergency: string;
  status: Status;
  volunteerId?: string;
  photoNames: string[];
  created: string;
  events: { label: string; time: string }[];
  note?: string;
};
export type Analysis = {
  state: "pending" | "ready" | "failed";
  summary?: string;
  facts: string[];
  unknowns: string[];
};
export type Priority = {
  category: "High" | "Medium" | "Low";
  factors: string[];
  policy: string;
};
export type Volunteer = {
  id: string;
  name: string;
  phone: string;
  email: string;
  status: "New" | "Pending" | "Approved" | "Rejected";
  organisation: string;
  documents: string[];
  note?: string;
};
export type Source = {
  id: string;
  provider: string;
  type: string;
  method: string;
  checked: string;
  synced: string;
  dataTime: string;
  frequency: string;
  status: "Healthy" | "Delayed" | "Error" | "Unavailable" | "Disabled";
  error?: string;
  history: { time: string; result: string; records: number }[];
};
export type Scenario = {
  version: 1;
  revision: number;
  requests: Request[];
  analyses: Record<string, Analysis>;
  priorities: Record<string, Priority>;
  missionLocations: Record<
    string,
    { position: Position; time: string; synthetic: true }
  >;
  volunteers: Volunteer[];
  messages: {
    id: string;
    requestId: string;
    author: Role;
    text: string;
    time: string;
  }[];
  notifications: {
    id: string;
    requestId?: string;
    title: string;
    detail: string;
    time: string;
    read: boolean;
  }[];
  escalations: {
    id: string;
    requestId: string;
    reason: string;
    time: string;
    acknowledged: boolean;
  }[];
  profiles: {
    citizen: { name: string; phone: string };
    volunteer: { name: string; phone: string; email: string };
  };
  settings: { inApp: boolean; location: boolean };
  sources: Source[];
  audit: { text: string; time: string }[];
};
export const policy = {
  oneActiveMission: true,
  cancelBeforeAssignment: true,
  completedChatReadOnly: true,
};
export const scenarioDate = "15 October 2026";
export const timeLabel = (value: string) =>
  new Date(value).toLocaleTimeString("en-MY", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Kuala_Lumpur",
  });
const initialTime = "2026-10-15T09:20:00+08:00";
export function seed(): Scenario {
  const request = (
    id: string,
    area: string,
    people: number,
    status: Status,
  ): Request => ({
    id,
    citizenId: id === "RF-1023" ? "C-001" : "C-002",
    name: "Nur Aina (fictional)",
    phone: "+60 10 000 0000",
    area,
    people,
    status,
    location: { lat: 3.048, lng: 101.587 },
    approximate: {
      lat: 3.05 + (Number(id.slice(-1)) - 5) * 0.013,
      lng: 101.58 + (Number(id.slice(-1)) - 5) * 0.016,
    },
    description:
      "Floodwater is rising outside. We need help moving to a safe location.",
    vulnerabilities: ["Older adult"],
    emergency: "Evacuation assistance",
    photoNames: [],
    created: initialTime,
    events: [
      { label: "Request received", time: initialTime },
      { label: status, time: initialTime },
    ],
  });
  const source = (
    id: string,
    provider: string,
    type: string,
    method: string,
    status: Source["status"],
    frequency: string,
    error?: string,
  ): Source => ({
    id,
    provider,
    type,
    method,
    status,
    frequency,
    checked: "09:20",
    synced: status === "Healthy" ? "09:15" : "08:00",
    dataTime: status === "Healthy" ? "09:00" : "07:30",
    error,
    history: [
      {
        time: "09:20",
        result: error || "Retrieved and validated sample records",
        records: error ? 0 : 12,
      },
      { time: "09:05", result: "Successful sample sync", records: 12 },
    ],
  });
  return {
    version: 1,
    revision: 0,
    missionLocations: {},
    requests: [
      request("RF-1025", "Seksyen 13, Shah Alam", 3, "Approved"),
      request("RF-1026", "Taman Sri Muda, Shah Alam", 2, "Approved"),
      {
        ...request("RF-1023", "USJ 6, Subang Jaya", 2, "Completed"),
        name: "Farah Ahmad",
        volunteerId: "V-018",
      },
    ],
    analyses: {
      "RF-1025": {
        state: "ready",
        summary:
          "Three people report restricted access due to rising floodwater.",
        facts: ["3 people reported", "Evacuation assistance requested"],
        unknowns: ["Indoor water depth unknown"],
      },
    },
    priorities: {
      "RF-1025": {
        category: "High",
        factors: ["Restricted evacuation", "Older adult reported"],
        policy: "Illustrative assessment; production policy pending",
      },
      "RF-1026": {
        category: "Medium",
        factors: ["Access affected"],
        policy: "Illustrative assessment; production policy pending",
      },
    },
    volunteers: [
      {
        id: "V-018",
        name: "Daniel Lim",
        phone: "+60 10 000 0018",
        email: "daniel@example.test",
        status: "Approved",
        organisation: "Community rescue team",
        documents: ["sample-training-certificate.pdf", "sample-identity.pdf"],
      },
      {
        id: "V-019",
        name: "Siti Hana",
        phone: "+60 10 000 0019",
        email: "siti@example.test",
        status: "Pending",
        organisation: "Selangor community volunteers",
        documents: ["sample-identity.pdf", "sample-rescue-certificate.pdf"],
      },
    ],
    messages: [],
    notifications: [],
    escalations: [],
    profiles: {
      citizen: { name: "Farah Ahmad", phone: "+60 10 000 0001" },
      volunteer: {
        name: "Daniel Lim",
        phone: "+60 10 000 0018",
        email: "daniel@example.test",
      },
    },
    settings: { inApp: true, location: false },
    sources: [
      source(
        "met",
        "METMalaysia-style sample",
        "Forecast and official warning",
        "API (proposed)",
        "Healthy",
        "15 minutes (illustrative)",
      ),
      source(
        "jps",
        "JPS-style sample",
        "Rainfall and river level",
        "Web extraction (proposed)",
        "Error",
        "15 minutes (illustrative)",
        "Expected station table was not found; source page structure may have changed.",
      ),
      source(
        "pps",
        "PPS-style sample",
        "Shelter directory",
        "Scheduled dataset (proposed)",
        "Delayed",
        "Daily (illustrative)",
      ),
      source(
        "regional",
        "Regional observation sample",
        "Rainfall",
        "API (proposed)",
        "Unavailable",
        "15 minutes (illustrative)",
        "Provider connection timed out.",
      ),
      source(
        "radar",
        "Optional radar sample",
        "Radar imagery",
        "Unverified",
        "Disabled",
        "Not configured",
      ),
    ],
    audit: [
      { text: "Scenario started with synthetic data", time: initialTime },
    ],
  };
}
export type Command =
  | {
      type: "submit";
      description: string;
      people: number;
      area: string;
      vulnerabilities: string[];
      location: Position;
      emergency?: string;
      photoNames?: string[];
    }
  | { type: "review"; id: string; approve: boolean; note: string }
  | { type: "analysis"; id: string; fail?: boolean }
  | { type: "claim"; id: string; volunteerId: string }
  | { type: "progress"; id: string; status: Status }
  | { type: "cancel"; id: string }
  | { type: "message"; id: string; author: Role; text: string }
  | { type: "assistance"; id: string; reason: string }
  | { type: "acknowledge"; id: string }
  | {
      type: "application";
      name: string;
      email: string;
      documents: string[];
      organisation: string;
    }
  | { type: "volunteerReview"; id: string; approve: boolean; note: string }
  | {
      type: "profile";
      role: "citizen" | "volunteer";
      name: string;
      phone: string;
      email?: string;
    }
  | { type: "settings"; inApp: boolean; location: boolean }
  | { type: "read"; id: string }
  | { type: "sourceCheck"; id: string };

// Local consistency checks demonstrate UX only. Real authorization and locking belong in Functions.
export function transition(previous: Scenario, command: Command): Scenario {
  const s = structuredClone(previous);
  const time = new Date().toISOString();
  const req =
    "id" in command ? s.requests.find((r) => r.id === command.id) : undefined;
  const event = (r: Request, label: Status) => {
    r.status = label;
    r.events.push({ label, time });
    s.notifications.unshift({
      id: `${s.revision}-${label}`,
      requestId: r.id,
      title: `${r.id}: ${label}`,
      detail: "Your rescue request has an update.",
      time,
      read: false,
    });
  };
  switch (command.type) {
    case "submit": {
      if (
        !command.description.trim() ||
        !command.area.trim() ||
        !Number.isInteger(command.people) ||
        command.people < 1
      )
        throw new Error("Enter the location, people affected and situation.");
      if (
        s.requests.some(
          (r) =>
            r.citizenId === "C-001" &&
            !["Completed", "Cancelled", "Rejected"].includes(r.status),
        )
      )
        throw new Error(
          "You already have an active request. Open Track to view it.",
        );
      const id = s.requests.some((r) => r.id === "RF-1024")
        ? `RF-${Math.max(...s.requests.map((r) => Number(r.id.slice(3)))) + 1}`
        : "RF-1024";
      s.requests.unshift({
        id,
        citizenId: "C-001",
        name: s.profiles.citizen.name,
        phone: s.profiles.citizen.phone,
        area: command.area,
        location: command.location,
        approximate: {
          lat: Math.round(command.location.lat * 100) / 100,
          lng: Math.round(command.location.lng * 100) / 100,
        },
        people: command.people,
        description: command.description,
        vulnerabilities: command.vulnerabilities,
        emergency: command.emergency || "Trapped by floodwater",
        photoNames: command.photoNames || [],
        status: "Under review",
        created: time,
        events: [
          { label: "Request received", time },
          { label: "Under review", time },
        ],
      });
      s.analyses[id] = { state: "pending", facts: [], unknowns: [] };
      s.notifications.unshift({
        id: `${id}-received`,
        requestId: id,
        title: `${id}: Request received`,
        detail: "Awaiting administrator review.",
        time,
        read: false,
      });
      break;
    }
    case "review":
      if (!req || req.status !== "Under review")
        throw new Error("This request is no longer awaiting review.");
      req.note = command.note;
      event(req, command.approve ? "Approved" : "Rejected");
      break;
    case "analysis":
      if (!req) throw new Error("Request not found.");
      s.analyses[req.id] = command.fail
        ? {
            state: "failed",
            facts: [],
            unknowns: ["Analysis unavailable. Review the original submission."],
          }
        : {
            state: "ready",
            summary: `Illustrative summary: ${req.people} people request ${req.emergency.toLowerCase()} in ${req.area}.`,
            facts: [
              `${req.people} people (original form)`,
              ...req.vulnerabilities.map((v) => `${v} (original form)`),
            ],
            unknowns: [
              "Safe access route is unknown",
              "Water depth not verified",
            ],
          };
      if (!command.fail)
        s.priorities[req.id] = {
          category: "High",
          factors: [
            "Illustrative restricted evacuation scenario",
            "Reported support needs require review",
          ],
          policy:
            "Sample presentation only; no final scoring policy implemented",
        };
      else delete s.priorities[req.id];
      break;
    case "claim": {
      const v = s.volunteers.find((v) => v.id === command.volunteerId);
      if (v?.status !== "Approved")
        throw new Error("An approved Volunteer profile is required.");
      if (!req || req.status !== "Approved" || req.volunteerId)
        throw new Error(
          "This mission has already been claimed or is unavailable.",
        );
      if (
        policy.oneActiveMission &&
        s.requests.some(
          (r) =>
            r.volunteerId === v.id &&
            ["Assigned", "En route", "Assistance in progress"].includes(
              r.status,
            ),
        )
      )
        throw new Error(
          "Complete your active mission before accepting another.",
        );
      req.volunteerId = v.id;
      event(req, "Assigned");
      break;
    }
    case "progress": {
      const next: Partial<Record<Status, Status>> = {
        Assigned: "En route",
        "En route": "Assistance in progress",
        "Assistance in progress": "Completed",
      };
      if (!req || next[req.status] !== command.status)
        throw new Error("This status transition is not permitted.");
      event(req, command.status);
      if (command.status !== "Completed") {
        s.missionLocations[req.id] = {
          position: {
            lat: req.location.lat + (command.status === "En route" ? 0.006 : 0),
            lng: req.location.lng + (command.status === "En route" ? 0.004 : 0),
          },
          time,
          synthetic: true,
        };
      }
      break;
    }
    case "cancel":
      if (
        !req ||
        (policy.cancelBeforeAssignment &&
          !["Under review", "Approved"].includes(req.status))
      )
        throw new Error("Cancellation is only available before assignment.");
      event(req, "Cancelled");
      break;
    case "message":
      if (
        !req?.volunteerId ||
        (policy.completedChatReadOnly && req.status === "Completed")
      )
        throw new Error("Chat is unavailable or read-only.");
      if (command.author === "admin")
        throw new Error("Admin communication is read-only.");
      if (!command.text.trim()) throw new Error("Enter a message.");
      s.messages.push({
        id: `${time}-${s.revision}`,
        requestId: req.id,
        author: command.author,
        text: command.text.trim(),
        time,
      });
      break;
    case "assistance":
      if (
        !req?.volunteerId ||
        !["Assigned", "En route", "Assistance in progress"].includes(req.status)
      )
        throw new Error("An active assignment is required.");
      if (!command.reason.trim())
        throw new Error("Describe the assistance needed.");
      s.escalations.unshift({
        id: `help-${s.revision}`,
        requestId: req.id,
        reason: command.reason,
        time,
        acknowledged: false,
      });
      break;
    case "acknowledge": {
      const e = s.escalations.find((e) => e.id === command.id);
      if (e) e.acknowledged = true;
      break;
    }
    case "application": {
      if (
        !command.name.trim() ||
        !command.email.includes("@") ||
        command.documents.length < 2
      )
        throw new Error(
          "Provide your name, email, identity evidence and certification.",
        );
      const v = s.volunteers.find((v) => v.id === "V-018")!;
      Object.assign(v, {
        name: command.name,
        email: command.email,
        documents: command.documents,
        organisation: command.organisation,
        status: "Pending",
        note: "",
        phone: s.profiles.volunteer.phone,
      });
      s.profiles.volunteer = {
        name: command.name,
        email: command.email,
        phone: v.phone,
      };
      break;
    }
    case "volunteerReview": {
      const v = s.volunteers.find((v) => v.id === command.id);
      if (!v || v.status !== "Pending")
        throw new Error("Application is not pending.");
      v.status = command.approve ? "Approved" : "Rejected";
      v.note = command.note;
      break;
    }
    case "profile":
      if (command.role === "volunteer") {
        s.profiles.volunteer = {
          name: command.name,
          phone: command.phone,
          email: command.email || "",
        };
        const v = s.volunteers.find((v) => v.id === "V-018");
        if (v) Object.assign(v, s.profiles.volunteer);
      } else s.profiles.citizen = { name: command.name, phone: command.phone };
      break;
    case "settings":
      s.settings = { inApp: command.inApp, location: command.location };
      break;
    case "read": {
      const n = s.notifications.find((n) => n.id === command.id);
      if (n) n.read = true;
      break;
    }
    case "sourceCheck": {
      const source = s.sources.find((v) => v.id === command.id);
      if (source) {
        source.checked = timeLabel(time);
        source.history.unshift({
          time: source.checked,
          result:
            source.error ||
            "Sample health check completed; no network request made",
          records: source.status === "Healthy" ? 12 : 0,
        });
      }
      break;
    }
  }
  s.revision++;
  s.audit.unshift({
    text: `${command.type}${"id" in command ? ` · ${command.id}` : ""}`,
    time,
  });
  return s;
}
export function approximateArea(address: string) {
  const city = [
    "Subang Jaya",
    "Shah Alam",
    "Petaling Jaya",
    "Klang",
    "Puchong",
  ].find((city) => address.toLowerCase().includes(city.toLowerCase()));
  return city ? `${city} area` : "Selangor area";
}
export function citizenNotifications(s: Scenario) {
  const ownIds = new Set(
    s.requests.filter((r) => r.citizenId === "C-001").map((r) => r.id),
  );
  return s.notifications.filter(
    (n) => !!n.requestId && ownIds.has(n.requestId),
  );
}
export function publicCases(s: Scenario) {
  return s.requests
    .filter(
      (r) =>
        !["Under review", "Rejected", "Cancelled", "Completed"].includes(
          r.status,
        ),
    )
    .map((r) => ({
      id: r.id,
      area: approximateArea(r.area),
      position: r.approximate,
      people: r.people,
      status: r.status,
      emergency: r.emergency,
      priority: s.priorities[r.id]?.category || "Unassessed",
    }));
}
