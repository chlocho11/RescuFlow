// UI component for Report Photos.
import { useEffect, useRef, useState } from "react";
import { ImageIcon } from "lucide-react";
// URLs must be supplied by an ownership-authorised media service. Local Files are
// used for the current draft and isolated development preview, never upload proof.
export type ReportPhoto = {
  name: string;
  url?: string;
  file?: File;
  loadUrl?(signal: AbortSignal): Promise<string>;
};
// Handles Report Image for this feature.
export function ReportImage({
  photo,
  label,
}: {
  photo: ReportPhoto;
  label: string;
}) {
  const image = useRef<HTMLImageElement>(null);
  const [failedSource, setFailedSource] = useState<File | string | null>(null);
  const [loaded, setLoaded] = useState<{
    loader: ReportPhoto["loadUrl"];
    url: string;
  }>();
  const url =
    photo.url || (loaded?.loader === photo.loadUrl ? loaded?.url : undefined);
  const source = photo.file || url;
  const failed = !!source && failedSource === source;
  useEffect(() => {
    if (!photo.file || !URL.createObjectURL) return;
    const url = URL.createObjectURL(photo.file);
    if (image.current) image.current.src = url;
    return () => URL.revokeObjectURL(url);
  }, [photo.file]);
  useEffect(() => {
    if (!photo.loadUrl) return;
    const controller = new AbortController();
    const loader = photo.loadUrl;
    void loader(controller.signal)
      .then((value) => {
        if (!controller.signal.aborted) setLoaded({ loader, url: value });
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ loader, url: "" });
      });
    return () => controller.abort();
  }, [photo.loadUrl]);
  return failed || (!photo.file && !url) ? (
    <div className="report-photo-placeholder">
      <ImageIcon size={24} />
      <span>
        {photo.loadUrl && loaded?.loader !== photo.loadUrl
          ? "Loading photo…"
          : "Photo unavailable"}
      </span>
    </div>
  ) : (
    <img
      ref={image}
      src={photo.file ? undefined : url}
      alt={label}
      loading="lazy"
      onError={() => {
        if (source) setFailedSource(source);
      }}
    />
  );
}
// Handles Report Photos for this feature.
export function ReportPhotos({
  photos,
  emptyText = "No photos attached.",
}: {
  photos?: ReportPhoto[];
  emptyText?: string;
}) {
  return photos?.length ? (
    <div className="report-photo-gallery">
      {photos.map((photo, index) => (
        <figure
          key={`${photo.name}-${photo.url || photo.file?.lastModified || "pending"}-${index}`}
        >
          <ReportImage
            photo={photo}
            label={`Photo ${index + 1}: ${photo.name}`}
          />
          <figcaption>{photo.name}</figcaption>
        </figure>
      ))}
    </div>
  ) : (
    <div className="report-photos-empty">
      <ImageIcon size={23} />
      <span>
        {photos === undefined ? "Photo information is unavailable." : emptyText}
      </span>
    </div>
  );
}
