import { useEffect, useMemo } from "react";
import { MAX_SPOT_IMAGES } from "../constants";

type PreviewFile = { file: File; url: string };

export function SpotImagesManager({
  existingImages,
  onExistingChange,
  newFiles,
  onNewFilesChange,
}: {
  existingImages: string[];
  onExistingChange: (next: string[]) => void;
  newFiles: File[];
  onNewFilesChange: (next: File[]) => void;
}) {
  const previews = useMemo<PreviewFile[]>(
    () => newFiles.map((file) => ({ file, url: URL.createObjectURL(file) })),
    [newFiles],
  );

  useEffect(
    () => () => previews.forEach((p) => URL.revokeObjectURL(p.url)),
    [previews],
  );

  const total = existingImages.length + newFiles.length;
  const remaining = MAX_SPOT_IMAGES - total;

  const onPickFiles = (list: FileList | null) => {
    if (!list?.length) return;
    const picked = Array.from(list).slice(0, Math.max(0, remaining));
    if (picked.length) onNewFilesChange([...newFiles, ...picked]);
  };

  return (
    <div>
      <p className="muted" style={{ fontSize: 12.5, marginBottom: 12 }}>
        Up to {MAX_SPOT_IMAGES} photos. Remove any image before saving; new uploads append to kept photos.
      </p>

      <div className="row" style={{ gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
        {existingImages.map((src) => (
          <ImageTile
            key={src}
            src={src}
            label="Saved"
            onRemove={() => onExistingChange(existingImages.filter((u) => u !== src))}
          />
        ))}
        {previews.map(({ file, url }) => (
          <ImageTile
            key={url}
            src={url}
            label="New"
            onRemove={() => onNewFilesChange(newFiles.filter((f) => f !== file))}
          />
        ))}
      </div>

      {remaining > 0 ? (
        <input
          type="file"
          accept="image/*"
          multiple
          onChange={(e) => {
            onPickFiles(e.target.files);
            e.target.value = "";
          }}
        />
      ) : (
        <p className="muted" style={{ fontSize: 12 }}>
          Maximum {MAX_SPOT_IMAGES} images reached. Remove one to add more.
        </p>
      )}

      <div className="muted" style={{ fontSize: 11.5, marginTop: 8 }}>
        {total} / {MAX_SPOT_IMAGES} selected
      </div>
    </div>
  );
}

function ImageTile({
  src,
  label,
  onRemove,
}: {
  src: string;
  label: string;
  onRemove: () => void;
}) {
  return (
    <div style={{ position: "relative" }}>
      <img className="thumb" src={src} alt="" style={{ width: 96, height: 96, objectFit: "cover" }} />
      <span
        className="pill"
        style={{
          position: "absolute",
          top: 4,
          left: 4,
          padding: "1px 6px",
          fontSize: 10,
          background: "var(--surface)",
        }}
      >
        {label}
      </span>
      <button
        type="button"
        className="btn sm danger"
        style={{
          position: "absolute",
          top: 4,
          right: 4,
          padding: "2px 6px",
          minHeight: 0,
          lineHeight: 1.2,
        }}
        onClick={onRemove}
      >
        Remove
      </button>
    </div>
  );
}
