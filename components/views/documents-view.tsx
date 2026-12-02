"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { FileText } from "lucide-react";
import { AttachmentPicker, AttachmentThumb } from "@/components/attachments";
import { ConfirmButton } from "@/components/forms";
import { ModuleDashboard } from "@/components/module-dashboard";
import { PageHeader } from "@/components/page-header";
import { deleteAttachmentAction } from "@/lib/actions/attachment";
import { CHECK_LABELS } from "@/lib/defaults";
import { handoverReadiness } from "@/lib/handover";
import type { AttachmentMeta, ProjectView } from "@/lib/types";
import type { Role } from "@/lib/roles";

type TypeFilter = "all" | "image" | "pdf" | "other";
type SortKey = "newest" | "oldest" | "name";

function scopeLabel(scope: string): string {
  return CHECK_LABELS[scope] ?? (scope === "support" ? "Support" : scope);
}

function fileKind(attachment: AttachmentMeta): string {
  if (attachment.isImage) return "Image";
  if (attachment.mimeType === "application/pdf") return "PDF";
  if (attachment.mimeType === "text/csv") return "CSV";
  if (attachment.mimeType === "application/json") return "JSON";
  if (attachment.mimeType.startsWith("text/")) return "Text";
  const extension = attachment.name.split(".").pop();
  return extension ? extension.toUpperCase() : "File";
}

function fileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileDate(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-GB", { timeZone: "UTC" });
}

function FilePreview({ attachment }: { attachment: AttachmentMeta }) {
  if (attachment.isImage) {
    return <AttachmentThumb attachment={attachment} small />;
  }
  return (
    <a
      className="btn bts"
      href={`/api/attachments/${attachment.id}`}
      target="_blank"
      rel="noreferrer"
      aria-label={`Open ${attachment.name}`}
      style={{ width: 56, height: 42, padding: 0 }}
    >
      <FileText className="size-4" aria-hidden />
    </a>
  );
}

export function DocumentsView({
  project,
  role,
}: {
  project: ProjectView;
  role: Role;
}) {
  const [query, setQuery] = useState("");
  const [type, setType] = useState<TypeFilter>("all");
  const [sort, setSort] = useState<SortKey>("newest");

  const canDelete = role === "admin" || role === "superadmin";
  const readiness = handoverReadiness(project);
  const totalSize = project.attachments.reduce(
    (sum, attachment) => sum + attachment.size,
    0,
  );

  const counts = useMemo(() => {
    return {
      all: project.attachments.length,
      image: project.attachments.filter((attachment) => attachment.isImage).length,
      pdf: project.attachments.filter(
        (attachment) => attachment.mimeType === "application/pdf",
      ).length,
      other: project.attachments.filter(
        (attachment) =>
          !attachment.isImage && attachment.mimeType !== "application/pdf",
      ).length,
    };
  }, [project.attachments]);

  const visibleFiles = useMemo(() => {
    const needle = query.trim().toLowerCase();
    const files = project.attachments.filter((attachment) => {
      if (type === "image" && !attachment.isImage) return false;
      if (type === "pdf" && attachment.mimeType !== "application/pdf") return false;
      if (
        type === "other" &&
        (attachment.isImage || attachment.mimeType === "application/pdf")
      ) {
        return false;
      }
      if (!needle) return true;
      return (
        attachment.name.toLowerCase().includes(needle) ||
        scopeLabel(attachment.scope).toLowerCase().includes(needle)
      );
    });

    return files.sort((a, b) => {
      if (sort === "name") return a.name.localeCompare(b.name);
      const diff = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
      return sort === "oldest" ? diff : -diff;
    });
  }, [project.attachments, query, type, sort]);

  const filterButton = (value: TypeFilter, label: string, count: number) => (
    <button
      type="button"
      key={value}
      className={type === value ? "btn btp" : "btn btg"}
      onClick={() => setType(value)}
      aria-pressed={type === value}
    >
      {label} ({count})
    </button>
  );

  return (
    <div className="view-stack">
      <PageHeader
        title="Documents"
        subtitle={`${project.name} · uploaded files and handover pack`}
        actions={
          <Link className="btn btg" href={`/projects/${project.id}/handover`}>
            Handover pack
          </Link>
        }
      />

      <ModuleDashboard module="documents" project={project} />

      <div className="card">
        <div className="ct">Files</div>
        <div
          style={{
            display: "flex",
            gap: 12,
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
          }}
        >
          <p className="sub" style={{ margin: 0 }}>
            {project.attachments.length} file
            {project.attachments.length === 1 ? "" : "s"} · {fileSize(totalSize)}
          </p>
          <div className="grow" style={{ marginBottom: 0 }}>
            <AttachmentPicker projectId={project.id} scope="documents" />
            <AttachmentPicker
              projectId={project.id}
              scope="documents"
              variant="photo"
            />
          </div>
        </div>
        <p className="sub" style={{ marginTop: 8 }}>
          Images, PDF, CSV, text or JSON, up to 20 MB each. Files added from
          checklists, SAT, support or handover also appear here.
        </p>

        <div
          style={{
            display: "flex",
            gap: 8,
            flexWrap: "wrap",
            alignItems: "center",
            margin: "16px 0",
          }}
        >
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search files…"
            aria-label="Search files"
            style={{ flex: "1 1 200px", maxWidth: 320 }}
          />
          {filterButton("all", "All", counts.all)}
          {filterButton("image", "Images", counts.image)}
          {filterButton("pdf", "PDFs", counts.pdf)}
          {filterButton("other", "Other", counts.other)}
          <select
            value={sort}
            onChange={(event) => setSort(event.target.value as SortKey)}
            aria-label="Sort files"
            style={{ width: "auto" }}
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="name">Name A–Z</option>
          </select>
          {query || type !== "all" ? (
            <button
              type="button"
              className="btn btg"
              onClick={() => {
                setQuery("");
                setType("all");
              }}
            >
              Clear
            </button>
          ) : null}
        </div>

        {visibleFiles.length ? (
          <div>
            {visibleFiles.map((attachment) => (
              <div className="irow" key={attachment.id}>
                <FilePreview attachment={attachment} />
                <div style={{ flex: "1 1 220px", minWidth: 0 }}>
                  <div
                    style={{
                      fontWeight: 600,
                      overflow: "hidden",
                      textOverflow: "ellipsis",
                      whiteSpace: "nowrap",
                    }}
                    title={attachment.name}
                  >
                    {attachment.name}
                  </div>
                  <div className="sub" style={{ fontSize: 12 }}>
                    {fileKind(attachment)} · {fileSize(attachment.size)} ·{" "}
                    {fileDate(attachment.createdAt)}
                    {attachment.uploadedBy ? ` · ${attachment.uploadedBy}` : ""}
                  </div>
                </div>
                <span className="badge bn">{scopeLabel(attachment.scope)}</span>
                <a
                  className="btn bts"
                  href={`/api/attachments/${attachment.id}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  Open
                </a>
                {canDelete ? (
                  <ConfirmButton
                    action={deleteAttachmentAction}
                    fields={{
                      projectId: project.id,
                      attachmentId: attachment.id,
                    }}
                    label="Remove"
                    confirm="Remove this file?"
                    className="btn btd"
                  />
                ) : null}
              </div>
            ))}
          </div>
        ) : (
          <div className="empty">
            {project.attachments.length
              ? "No files match your search or filter."
              : "No files yet. Add files or take a photo to get started."}
          </div>
        )}
      </div>

      {project.docs.length ? (
        <div className="card">
          <div className="ct">Handover pack</div>
          <p className="sub">
            {readiness.ready} of {readiness.total} handover slots ready
            {readiness.satSigned ? " · SAT signed off" : " · SAT sign-off pending"}.
          </p>
          <div className="grow" style={{ marginBottom: 0 }}>
            {project.docs.map((doc) => (
              <span
                key={doc.id}
                className={`badge ${doc.ready ? "bg" : "bn"}`}
                title={doc.ref || "No reference yet"}
              >
                {doc.slot}
                {doc.ref ? ` · ${doc.ref}` : ""}
              </span>
            ))}
          </div>
        </div>
      ) : null}
    </div>
  );
}
