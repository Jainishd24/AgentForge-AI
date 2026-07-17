"use client";

import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { UploadCloud, FileText } from "lucide-react";
import { useDocumentStore } from "@/store/documentStore";

export default function FileUpload() {
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState("");
  const setDocument = useDocumentStore((state) => state.setDocument);

  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (!acceptedFiles.length) return;

    const selectedFile = acceptedFiles[0];

    setFile(selectedFile);

    const formData = new FormData();
    formData.append("file", selectedFile);

    const res = await fetch("/api/upload", {
      method: "POST",
      body: formData,
    });

    const data = await res.json();


setPreview(data.preview);

if (data.success) {
  setDocument(
  data.fileName,
  data.text,
  data.chunks
);
}

  }, [setDocument]);

  const { getRootProps, getInputProps, isDragActive } =
    useDropzone({
      onDrop,
      multiple: false,
      accept: {
        "application/pdf": [".pdf"],
        "text/plain": [".txt"],
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document": [
          ".docx",
        ],
        "text/markdown": [".md"],
      },
    });

  return (
    <div className="rounded-2xl border bg-card p-6">
      <h2 className="mb-4 text-lg font-semibold">
  📄 Upload Document
</h2>

<div
  {...getRootProps()}
  className={`cursor-pointer rounded-xl border-2 border-dashed p-10 text-center transition ${
    isDragActive
      ? "border-blue-500 bg-blue-50"
      : "border-muted"
  }`}
>
  <input {...getInputProps()} />

  <UploadCloud className="mx-auto mb-4 h-12 w-12 text-blue-500" />

  <p className="font-medium">
    Drag & Drop your file
  </p>

  <p className="text-sm text-muted-foreground">
    PDF • DOCX • TXT • Markdown
  </p>
</div>

      {file && (
        <div className="mt-5 flex items-center gap-3 rounded-lg border p-3">
          <FileText className="text-blue-500" />

          <div>
            <p className="font-medium">{file.name}</p>

            <p className="text-xs text-muted-foreground">
              {(file.size / 1024).toFixed(2)} KB
            </p>
          </div>
        </div>
      )}

      {preview && (
  <div className="mt-6 rounded-xl border bg-muted/30 p-4">
    <h3 className="mb-3 text-lg font-semibold">
      📖 Extracted Preview
    </h3>

    <div className="max-h-72 overflow-y-auto rounded-lg bg-background p-3 text-sm whitespace-pre-wrap">
      {preview}
    </div>
  </div>
)}

    </div>
  );
}