// UI component for Live Volunteers.
import { formatAdminDateTime } from "./adminDateTime";
import { useEffect, useState } from "react";
import "./AdminSupport.css";
import { Link, useNavigate, useOutletContext, useParams } from "react-router";
import { ArrowLeft } from "lucide-react";
import { Section } from "../../../user-web/src/components/ui";
import { auth } from "../../../user-web/src/lib/firebase";
import { supabase } from "../../../user-web/src/lib/supabase";

type Application = {
  uid: string;
  status: string;
  submitted_at: string;
  profile: {
    fullName: string;
    icNumber?: string;
    contactEmail?: string;
    organisation?: string;
    phone?: string;
    volunteerId?: string;
    volunteerCode?: string;
  };
  document_paths?: { identity?: string; certificate?: string };
};

// Handles Live Volunteers for this feature.
export function LiveVolunteers() {
  const { id } = useParams();
  const uid = useOutletContext<string>();
  return <VolunteerWorkspace key={uid + ":" + (id ?? "")} uid={uid} id={id} />;
}

// Handles Volunteer Workspace for this feature.

function VolunteerWorkspace({ uid, id }: { uid: string; id?: string }) {
  const navigate = useNavigate();
  const [filter, setFilter] = useState<"All" | "Pending" | "Approved">("All");
  const [applications, setApplications] = useState<Application[]>();
  const [error, setError] = useState("");
  const [revision, setRevision] = useState(0);
  const [busy, setBusy] = useState(false);
  const [confirmed, setConfirmed] = useState(false);
  useEffect(() => {
    const controller = new AbortController();
    // Handles load for this feature.
    async function load() {
      const permission = await supabase
        .rpc("can_review_volunteer_applications")
        .abortSignal(controller.signal);
      if (permission.error)
        throw new Error("Volunteer reviewer access could not be checked.");
      if (permission.data !== true)
        throw new Error(
          "This account does not have Volunteer reviewer access.",
        );
      const query = supabase
        .from("volunteer_applications")
        .select("uid:firebase_uid,status:application_status,profile:profile_data,submitted_at,document_paths");
      if (id) query.eq("firebase_uid", id);
      else {
        if (filter !== "All") query.eq("application_status", filter.toLowerCase());
        query.order("submitted_at", { ascending: false }).limit(100);
      }
      const result = await query.abortSignal(controller.signal);
      if (result.error)
        throw new Error("Volunteer applications could not be loaded.");
      if (!controller.signal.aborted && auth.currentUser?.uid === uid)
        setApplications(result.data as unknown as Application[]);
    }
    void load().catch((issue: unknown) => {
      if (!controller.signal.aborted) {
        setApplications(undefined);
        setError(
          issue instanceof Error
            ? issue.message
            : "Volunteer applications could not be loaded.",
        );
      }
    });
    return () => controller.abort();
  }, [uid, id, revision, filter]);

  // Handles download for this feature.

  async function download(path: string, label: string) {
    setBusy(true);
    setError("");
    try {
      const { data, error: issue } = await supabase.storage
        .from("registration-submitted")
        .download(path);
      if (issue || !data || auth.currentUser?.uid !== uid)
        throw new Error("The private document could not be downloaded.");
      const extension = {
        "application/pdf": "pdf",
        "image/jpeg": "jpg",
        "image/png": "png",
      }[data.type];
      if (!extension)
        throw new Error("The document has an unsupported file type.");
      const url = URL.createObjectURL(data);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${label}.${extension}`;
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : "The document could not be downloaded.",
      );
    } finally {
      setBusy(false);
    }
  }

  // Handles approve for this feature.

  async function approve(application: Application) {
    if (!confirmed || busy || auth.currentUser?.uid !== uid) return;
    setBusy(true);
    setError("");
    try {
      const { data, error: issue } = await supabase.rpc(
        "approve_volunteer_application",
        { p_uid: application.uid },
      );
      if (issue || typeof data !== "string")
        throw new Error(
          issue?.code === "22023"
            ? "Both submitted documents must be available before approval."
            : "Approval could not be confirmed. Refresh the application before trying again.",
        );
      if (auth.currentUser?.uid === uid) {
        setApplications(undefined);
        setRevision((value) => value + 1);
      }
    } catch (issue) {
      setError(
        issue instanceof Error
          ? issue.message
          : "Approval could not be confirmed.",
      );
    } finally {
      setBusy(false);
    }
  }

  const application = id ? applications?.[0] : undefined;
  const volunteerId =
    application?.profile.volunteerCode || application?.profile.volunteerId;
  // Handles refresh for this feature.
  const refresh = () => {
    setError("");
    setApplications(undefined);
    setConfirmed(false);
    setRevision((value) => value + 1);
  };
  return (
    <section className="admin-page admin-support-page admin-volunteers-page">
      <header className="admin-page-heading">
        <h1>{application?.profile.fullName || "Volunteer Approvals"}</h1>
        {id ? (
          <Link className="admin-heading-back" to="/volunteers">
            <ArrowLeft size={24} aria-hidden="true" />
            Back
          </Link>
        ) : (
          <button disabled={busy} onClick={refresh}>
            Refresh
          </button>
        )}
      </header>
      <div className={id ? "admin-content admin-record" : "admin-content"}>
        {!id && (
          <div className="admin-filters" aria-label="Filter by status">
            {(["All", "Pending", "Approved"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                aria-pressed={filter === tab}
                onClick={() => {
                  if (filter !== tab) {
                    setError("");
                    setApplications(undefined);
                    setFilter(tab);
                  }
                }}
              >
                {tab}
              </button>
            ))}
          </div>
        )}
        {error && <p role="alert">{error}</p>}
        {!applications && !error && <p role="status">Loading applications…</p>}
        {id && applications?.length === 0 && <p>Application not found.</p>}
        {!id && applications && (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>IC number</th>
                  <th>Certificate</th>
                  <th>Submitted (MYT)</th>
                  <th>Status</th>
                  <th>
                    <span className="admin-visually-hidden">Action</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {applications.map((row) => (
                  <tr key={row.uid} className="admin-clickable-row" onClick={(event) => { if (!(event.target as HTMLElement).closest("a,button")) navigate(`/volunteers/${encodeURIComponent(row.uid)}`); }}>
                    <td>
                      <strong>{row.profile.fullName}</strong>
                      {row.profile.organisation && (
                        <small>{row.profile.organisation}</small>
                      )}
                    </td>
                    <td>
                      {row.profile.icNumber
                        ? `•••• ${row.profile.icNumber.slice(-4)}`
                        : "—"}
                    </td>
                    <td>
                      {row.document_paths?.certificate ? "Submitted" : "—"}
                    </td>
                    <td className="admin-date-cell">
                      {formatAdminDateTime(row.submitted_at)}
                    </td>
                    <td>
                      <span className="admin-status" data-status={row.status}>
                        {row.status}
                      </span>
                    </td>
                    <td>
                      <Link to={`/volunteers/${encodeURIComponent(row.uid)}`}>
                        {row.status === "pending" ? "Review" : "View"} ›
                      </Link>
                    </td>
                  </tr>
                ))}
                {!applications.length && (
                  <tr>
                    <td colSpan={6}>No applications in this view.</td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        )}
        {application && (
          <>
            <Section title="Applicant details">
              <div className="admin-record-meta">
                <span className="admin-status" data-status={application.status}>
                  {application.status}
                </span>
                {volunteerId && (
                  <span>
                    Volunteer ID <strong>{volunteerId}</strong>
                  </span>
                )}
              </div>
              <dl className="rf-facts">
                {application.profile.contactEmail && (
                  <div className="admin-contact-email">
                    <dt>Email</dt>
                    <dd>{application.profile.contactEmail}</dd>
                  </div>
                )}
                {application.profile.phone && (
                  <div>
                    <dt>Phone</dt>
                    <dd>{application.profile.phone}</dd>
                  </div>
                )}
                {application.profile.icNumber && (
                  <div>
                    <dt>IC number</dt>
                    <dd>{application.profile.icNumber}</dd>
                  </div>
                )}
                <div>
                  <dt>Organisation</dt>
                  <dd>{application.profile.organisation || "Not provided"}</dd>
                </div>
              </dl>
            </Section>
            <Section title="Submitted documents">
              <ul className="admin-document-list">
                {(["identity", "certificate"] as const).map((kind) => {
                  const path = application.document_paths?.[kind];
                  const label =
                    kind === "identity" ? "Identity document" : "Certificate";
                  return (
                    <li key={kind}>
                      <strong>{label}</strong>
                      {path ? (
                        <button
                          type="button"
                          disabled={busy}
                          aria-label={`Download ${label.toLowerCase()}`}
                          onClick={() => void download(path, kind)}
                        >
                          Download
                        </button>
                      ) : (
                        <small>Unavailable</small>
                      )}
                    </li>
                  );
                })}
              </ul>
            </Section>
            {application.status === "pending" && (
              <Section title="Approval">
                <label className="admin-confirm">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    disabled={busy}
                    onChange={(event) => setConfirmed(event.target.checked)}
                  />{" "}
                  I reviewed the submitted documents and approve this applicant
                  for missions.
                </label>
                <div className="rf-toolbar">
                  <button
                    className="admin-primary"
                    type="button"
                    disabled={
                      !confirmed ||
                      busy ||
                      !application.document_paths?.identity ||
                      !application.document_paths?.certificate
                    }
                    onClick={() => void approve(application)}
                  >
                    Approve Volunteer
                  </button>
                </div>
              </Section>
            )}
          </>
        )}
      </div>
    </section>
  );
}
