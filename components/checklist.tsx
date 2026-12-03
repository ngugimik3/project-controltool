"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { AutoForm, SubmitForm } from "@/components/forms";
import { CheckRow } from "@/components/check-row";
import { AttachmentCard } from "@/components/attachment-card";
import { addCheckItemAction, setNoteAction } from "@/lib/actions/checklist";
import { checkLabel, isCheckOk } from "@/lib/planner";
import type { ProjectView } from "@/lib/types";
import type { Role } from "@/lib/roles";

type Filter = "all" | "pending" | "done";

// Defensive read of the item's display name (field name may vary in your model)
const itemText = (item: unknown): string => {
  const r = item as Record<string, unknown>;
  return String(r.item ?? r.label ?? r.name ?? r.title ?? "");
};

export function Checklist({
  project,
  kind,
  role,
  hideAttachments,
  id,
}: {
  project: ProjectView;
  kind: string;
  role: Role;
  hideAttachments?: boolean;
  id?: string;
}) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Filter>("all");
  const [copied, setCopied] = useState(false);

  const items = useMemo(
    () => project.checkItems.filter((item) => item.kind === kind),
    [project.checkItems, kind],
  );
  const ok = items.filter((item) => isCheckOk(item)).length;
  const pending = items.length - ok;
  const percent = items.length ? Math.round((ok / items.length) * 100) : 0;
  const note = project.notes.find((entry) => entry.key === kind)?.text ?? "";
  const locked = kind === "sat" && Boolean(project.signedBy);
  const canDelete = role === "admin" || role === "superadmin";
  const label = checkLabel(kind);

  const visibleItems = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((item) => {
      const done = isCheckOk(item);
      const matchesFilter =
        filter === "all" || (filter === "done" ? done : !done);
      const matchesQuery = !q || itemText(item).toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [items, query, filter]);

  const status =
    items.length && ok === items.length
      ? { bg: "#e6f6ec", fg: "#1a7f37", text: "Complete" }
      : ok > 0
        ? { bg: "#e8f0fe", fg: "#1d4ed8", text: "In progress" }
        : { bg: "#fff4d6", fg: "#9a6700", text: "Not started" };

  const barColor =
    percent >= 100 ? "#1a7f37" : percent >= 50 ? "#2563eb" : "#d97706";

  const copyChecklist = async () => {
    const text = [
      `${project.name} – ${label} checklist (${ok} of ${items.length} complete)`,
      "",
      ...items.map(
        (item) => `${isCheckOk(item) ? "[x]" : "[ ]"} ${itemText(item)}`,
      ),
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const filterBtn = (value: Filter, text: string, count: number) => (
    <button
      type="button"
      key={value}
      className={filter === value ? "btn btp" : "btn btg"}
      onClick={() => setFilter(value)}
      aria-pressed={filter === value}
    >
      {text} ({count})
    </button>
  );

  return (
    <>
      <div className="card" id={id}>
        <div className="ct">
          {label} checklist: {ok} of {items.length} complete
        </div>

        {items.length ? (
          <div style={{ marginBottom: 12 }}>
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 10,
                marginBottom: 6,
                flexWrap: "wrap",
              }}
            >
              <span
                style={{
                  background: status.bg,
                  color: status.fg,
                  padding: "2px 10px",
                  borderRadius: 999,
                  fontSize: 12,
                  fontWeight: 600,
                }}
              >
                {status.text}
              </span>
              <span className="sub" style={{ margin: 0 }}>
                {percent}% complete · {pending} pending
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label={`${label} checklist progress`}
              style={{
                height: 8,
                borderRadius: 999,
                background: "rgba(148,163,184,.25)",
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${percent}%`,
                  height: "100%",
                  background: barColor,
                  transition: "width .4s ease",
                }}
              />
            </div>
          </div>
        ) : null}

        {items.length > 1 ? (
          <div
            style={{
              display: "flex",
              gap: 8,
              flexWrap: "wrap",
              alignItems: "center",
              marginBottom: 12,
            }}
          >
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search items…"
              aria-label={`Search ${label} items`}
              style={{ flex: "1 1 180px", maxWidth: 260 }}
            />
            {filterBtn("all", "All", items.length)}
            {filterBtn("pending", "Pending", pending)}
            {filterBtn("done", "Complete", ok)}
            {(query || filter !== "all") && (
              <button
                type="button"
                className="btn btg"
                onClick={() => {
                  setQuery("");
                  setFilter("all");
                }}
              >
                Clear
              </button>
            )}
          </div>
        ) : null}

        <div className="sc">
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ width: "28%" }}>Item</th>
                <th style={{ width: "22%" }}>Reading / detail</th>
                <th style={{ width: "18%" }}>Result</th>
                <th style={{ width: "24%" }}>Comment</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {visibleItems.length ? (
                visibleItems.map((item) => (
                  <CheckRow
                    key={item.id}
                    projectId={project.id}
                    item={item}
                    canDelete={canDelete}
                    locked={locked}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={5} className="empty">
                    {items.length
                      ? "No items match your filters."
                      : "No items yet."}
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {locked ? (
          <p className="sub" style={{ marginTop: 8 }}>
            SAT is signed off and locked.
          </p>
        ) : (
          <SubmitForm
            action={addCheckItemAction}
            submitLabel="Add"
            className="grow"
            resetOnSuccess
            buttonClassName="btn bts"
          >
            <input type="hidden" name="projectId" value={project.id} />
            <input type="hidden" name="kind" value={kind} />
            <input
              name="item"
              placeholder="Add an item"
              style={{ flex: 1, minWidth: 220 }}
            />
          </SubmitForm>
        )}

        <div
          className="grow"
          style={{ marginTop: 8, display: "flex", gap: 8, flexWrap: "wrap" }}
        >
          <Link
            className="btn btg"
            href={`/print/checklist?kind=${kind}`}
            target="_blank"
            rel="noreferrer"
          >
            Print {label}
          </Link>
          <button
            type="button"
            className="btn btg"
            onClick={copyChecklist}
            disabled={!items.length}
          >
            {copied ? "Copied ✓" : `Copy ${label}`}
          </button>
        </div>

        <div style={{ marginTop: ".8rem" }}>
          <div className="kl">General {label.toLowerCase()} comments</div>
          <AutoForm action={setNoteAction}>
            <input type="hidden" name="projectId" value={project.id} />
            <input type="hidden" name="key" value={kind} />
            <textarea
              name="text"
              defaultValue={note}
              rows={3}
              placeholder="Notes.."
            />
          </AutoForm>
        </div>
      </div>
      {hideAttachments ? null : (
        <AttachmentCard
          project={project}
          scope={kind}
          locked={locked}
          canDelete={canDelete}
        />
      )}
    </>
  );
}
