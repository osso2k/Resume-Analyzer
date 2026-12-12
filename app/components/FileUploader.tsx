import { useCallback, useId, useState } from "react";
import { useDropzone } from "react-dropzone";
import { formatSize } from "~/lib/utils";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

export default function FileUploader({
  file,
  onFileSelect,
  disabled = false,
}: {
  file: File | null;
  onFileSelect: (file: File | null) => void;
  disabled?: boolean;
}) {
  const [error, setError] = useState("");
  const inputId = useId();
  const onDrop = useCallback((files: File[]) => {
    setError("");
    onFileSelect(files[0] ?? null);
  }, [onFileSelect]);
  const onDropRejected = useCallback(() => {
    setError("Choose a PDF file smaller than 10 MB.");
  }, []);
  const { getRootProps, getInputProps, isDragActive, open } = useDropzone({
    onDrop,
    onDropRejected,
    multiple: false,
    noClick: true,
    disabled,
    accept: { "application/pdf": [".pdf"] },
    maxSize: MAX_FILE_SIZE,
  });

  return (
    <div className="w-full">
      <div
        {...getRootProps()}
        className={`dropzone ${isDragActive ? "dropzone-active" : ""} ${disabled ? "dropzone-disabled" : ""}`}
      >
        <input {...getInputProps({ id: inputId })} aria-label="Choose resume PDF" />
        {file ? (
          <div className="file-selected">
            <div className="file-icon" aria-hidden="true">PDF</div>
            <div className="min-w-0 flex-1">
              <p className="file-name">{file.name}</p>
              <p className="file-meta">{formatSize(file.size)} · Ready to review</p>
            </div>
            <button
              type="button"
              className="text-button"
              disabled={disabled}
              onClick={() => { onFileSelect(null); setError(""); }}
            >Remove</button>
          </div>
        ) : (
          <div className="dropzone-content">
            <div className="upload-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none"><path d="M12 16V4m0 0L7.5 8.5M12 4l4.5 4.5M5 14.5v3A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5v-3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" /></svg>
            </div>
            <p className="dropzone-title">{isDragActive ? "Drop it here" : "Bring your resume into focus"}</p>
            <p className="dropzone-note">PDF only · Up to 10 MB · Text is extracted in your browser</p>
            <button type="button" className="button button-secondary choose-file" disabled={disabled} onClick={open}>Choose a PDF</button>
          </div>
        )}
      </div>
      <p className="field-error" aria-live="polite">{error}</p>
    </div>
  );
}
