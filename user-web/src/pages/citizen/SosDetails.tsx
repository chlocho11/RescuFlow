import { useRef, useState } from "react";
import { ImagePlus, Minus, Plus, X } from "lucide-react";
import { ReportContact } from "./ReportContact";
import { ReportImage } from "./ReportPhotos";
import { SosLocation } from "./SosLocation";
import { sosPhotoIssue, sosPhotoLimit, validateSos } from "./sosModel";
import type { SosInput } from "./sosModel";
const emergencies = [
  "Trapped by floodwater",
  "Medical help",
  "Evacuation help",
  "Other flood emergency",
];
const levels = ["Ankle deep", "Knee to waist", "Above waist", "Not sure"];
const extraOptions = [
  "Child",
  "Older adult",
  "Person with disability",
  "Medical needs",
];
export function SosDetails({
  value,
  contactStatus,
  onChange,
  onReview,
}: {
  value: SosInput;
  contactStatus?: "loading" | "unavailable" | "failed" | "ready";
  onChange(value: SosInput): void;
  onReview(value: SosInput): void;
}) {
  const [error, setError] = useState("");
  const [photoFeedback, setPhotoFeedback] = useState({
    added: 0,
    issues: [] as string[],
  });
  const errorRef = useRef<HTMLParagraphElement>(null);
  function update<K extends keyof SosInput>(key: K, next: SosInput[K]) {
    onChange({ ...value, [key]: next });
    setError("");
  }
  function addPhotos(input: HTMLInputElement) {
    const photos = [...value.photos];
    const issues = new Set<string>();
    for (const file of Array.from(input.files ?? [])) {
      const issue = sosPhotoIssue(file);
      if (issue) issues.add(issue);
      else if (photos.length >= sosPhotoLimit)
        issues.add("You can add up to 2 photos. Remove one to add another.");
      else photos.push(file);
    }
    input.value = "";
    const added = photos.length - value.photos.length;
    if (added) update("photos", photos);
    setPhotoFeedback({ added, issues: [...issues] });
  }
  function choices(
    legend: string,
    options: string[],
    key: "emergency" | "waterLevel" | "reportedUrgency",
  ) {
    return (
      <fieldset className="sos-choice-group">
        <legend>{legend}</legend>
        <div className="sos-choice-grid">
          {options.map((option) => (
            <label
              key={option}
              className={value[key] === option ? "is-selected" : ""}
            >
              <input
                type="radio"
                name={key}
                value={option}
                checked={value[key] === option}
                onChange={() => update(key, option)}
              />
              <span>{option}</span>
            </label>
          ))}
        </div>
      </fieldset>
    );
  }
  return (
    <form
      className="sos-details-form"
      noValidate
      onSubmit={(event) => {
        event.preventDefault();
        const issue = validateSos(value);
        if (issue) {
          setError(issue);
          requestAnimationFrame(() => errorRef.current?.focus());
          return;
        }
        onReview(value);
      }}
    >
      <section className="sos-form-section">
        <h2>Rescue location</h2>
        <SosLocation
          value={value.location}
          onChange={(location) => update("location", location)}
        />
      </section>
      {choices("Emergency type", emergencies, "emergency")}
      {choices("Water level around you", levels, "waterLevel")}
      <section className="sos-form-section">
        <label className="sos-field-label" htmlFor="sos-people">
          People needing help
        </label>
        <div className="sos-people-count">
          <button
            type="button"
            aria-label="Decrease people count"
            disabled={!value.people || value.people <= 1}
            onClick={() =>
              update("people", Math.max(1, Number(value.people) - 1))
            }
          >
            <Minus size={18} />
          </button>
          <input
            id="sos-people"
            type="number"
            required
            min="1"
            step="1"
            value={value.people}
            onChange={(event) =>
              update(
                "people",
                event.target.value === "" ? "" : Number(event.target.value),
              )
            }
          />
          <button
            type="button"
            aria-label="Increase people count"
            onClick={() => update("people", Number(value.people) + 1)}
          >
            <Plus size={18} />
          </button>
        </div>
      </section>
      {choices(
        "Risk level (optional)",
        ["Low", "Moderate", "High"],
        "reportedUrgency",
      )}
      <small className="sos-field-hint">
        Reported urgency; the final priority is assessed separately.
      </small>
      <fieldset className="sos-extra-help">
        <legend>People who need extra help</legend>
        {extraOptions.map((option) => (
          <label className="sos-check" key={option}>
            <input
              type="checkbox"
              checked={value.extraHelp.includes(option)}
              onChange={() =>
                update(
                  "extraHelp",
                  value.extraHelp.includes(option)
                    ? value.extraHelp.filter((item) => item !== option)
                    : [...value.extraHelp, option],
                )
              }
            />
            {option}
          </label>
        ))}
      </fieldset>
      <section className="sos-form-section">
        <small id="sos-photo-hint">
          You can add up to 2 JPEG or PNG photos. Each photo must be 1 MB or
          smaller.
        </small>
        <label className="sos-upload">
          Photos (optional)
          <span>
            <ImagePlus size={24} aria-hidden="true" />
            Add photos
          </span>
          <input
            type="file"
            aria-label="Photos (optional)"
            aria-describedby="sos-photo-hint"
            accept="image/jpeg,image/png"
            multiple
            onChange={(event) => addPhotos(event.currentTarget)}
          />
        </label>
        {photoFeedback.issues.length > 0 && (
          <p className="sos-error" role="alert">
            {photoFeedback.issues.join(" ")}
          </p>
        )}
        {photoFeedback.added > 0 && (
          <p role="status">
            {photoFeedback.added === 1
              ? "1 photo added."
              : `${photoFeedback.added} photos added.`}
          </p>
        )}
        {!!value.photos.length && (
          <div className="sos-photo-list">
            {value.photos.map((file, index) => (
              <div key={`${file.name}-${index}`}>
                <ReportImage
                  photo={{ name: file.name, file }}
                  label={`Selected photo ${index + 1}`}
                />
                <span>{file.name}</span>
                <button
                  type="button"
                  aria-label={`Remove photo ${index + 1}`}
                  onClick={() => {
                    update(
                      "photos",
                      value.photos.filter((_, current) => current !== index),
                    );
                    setPhotoFeedback({ added: 0, issues: [] });
                  }}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </section>
      <label className="sos-description">
        Describe the situation
        <textarea
          required
          rows={5}
          value={value.description}
          onChange={(event) => update("description", event.target.value)}
          placeholder="Tell us what is happening and what help is needed."
        />
      </label>
      <section className="sos-contact-group">
        {!value.contact && contactStatus && contactStatus !== "ready" && (
          <p className="sos-field-hint" role="status">
            {contactStatus === "loading"
              ? "Loading saved contact… You can use Edit to enter contact details now."
              : contactStatus === "failed"
                ? "Saved contact could not be loaded. Use Edit to enter contact details for this request."
                : "No saved contact details are available. Use Edit to enter contact details for this request."}
          </p>
        )}
        <ReportContact
          value={value.contact}
          onChange={(contact) => update("contact", contact)}
        />
      </section>
      {error && (
        <p className="sos-error" role="alert" ref={errorRef} tabIndex={-1}>
          {error}
        </p>
      )}
      <button type="submit" className="sos-submit">
        Review request
      </button>
    </form>
  );
}
