"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { CostLineRow } from "@/components/cost-line-row";
import { SubmitForm } from "@/components/forms";
import { ModuleDashboard } from "@/components/module-dashboard";
import { PageHeader } from "@/components/page-header";
import { addCostLineAction } from "@/lib/actions/costing";
import { finance, fmt, fmtPercent } from "@/lib/planner";
import type { ProjectView } from "@/lib/types";
import type { Role } from "@/lib/roles";

type SortKey = "code" | "budget" | "actual" | "variance" | "spent";
type StatusFilter = "all" | "over" | "watch" | "ok";

const NEAR_LIMIT = 90; // % spent at which a line is flagged "watch"

const num = (v: unknown) => Number(v) || 0;
const spentOf = (budget: number, actual: number) =>
  budget > 0 ? (actual / budget) * 100 : actual > 0 ? 100.01 : 0;
const statusOf = (
  budget: number,
  actual: number,
): Exclude<StatusFilter, "all"> => {
  const s = spentOf(budget, actual);
  return s > 100 ? "over" : s >= NEAR_LIMIT ? "watch" : "ok";
};

const STATUS_STYLE: Record<string, { bg: string; fg: string; label: string }> =
  {
    over: { bg: "#fde8e8", fg: "#b42318", label: "Over budget" },
    watch: { bg: "#fff4d6", fg: "#9a6700", label: "Watch" },
    ok: { bg: "#e6f6ec", fg: "#1a7f37", label: "On track" },
  };

function Chip({ status }: { status: keyof typeof STATUS_STYLE }) {
  const s = STATUS_STYLE[status];
  return (
    <span
      style={{
        background: s.bg,
        color: s.fg,
        padding: "2px 10px",
        borderRadius: 999,
        fontSize: 12,
        fontWeight: 600,
        whiteSpace: "nowrap",
      }}
    >
      {s.label}
    </span>
  );
}

function BudgetChart({
  rows,
}: {
  rows: { code: string; budget: number; actual: number }[];
}) {
  const top = rows.slice(0, 6);
  const max = Math.max(1, ...top.flatMap((r) => [r.budget, r.actual]));
  const rowH = 34;
  const labelW = 120;
  const barW = 360;
  const height = top.length * rowH + 28;

  return (
    <svg
      viewBox={`0 0 ${labelW + barW + 90} ${height}`}
      width="100%"
      role="img"
      aria-label="Budget versus actual by cost code"
      style={{ maxWidth: 640 }}
    >
      {top.map((r, i) => {
        const y = i * rowH + 4;
        const over = r.actual > r.budget;
        return (
          <g key={r.code}>
            <text x={0} y={y + 18} fontSize={12} fill="currentColor">
              {r.code.length > 16 ? `${r.code.slice(0, 15)}…` : r.code}
            </text>
            <rect
              x={labelW}
              y={y}
              width={(r.budget / max) * barW}
              height={11}
              rx={3}
              fill="#94a3b8"
            />
            <rect
              x={labelW}
              y={y + 13}
              width={(r.actual / max) * barW}
              height={11}
              rx={3}
              fill={over ? "#dc2626" : "#2563eb"}
            />
            <text
              x={labelW + barW + 8}
              y={y + 20}
              fontSize={11}
              fill="currentColor"
            >
              {fmtPercent(spentOf(r.budget, r.actual))}
            </text>
          </g>
        );
      })}
      <g
        transform={`translate(${labelW}, ${height - 12})`}
        fontSize={11}
        fill="currentColor"
      >
        <rect width={10} height={10} rx={2} fill="#94a3b8" />
        <text x={14} y={9}>
          Budget
        </text>
        <rect x={70} width={10} height={10} rx={2} fill="#2563eb" />
        <text x={84} y={9}>
          Actual
        </text>
        <rect x={140} width={10} height={10} rx={2} fill="#dc2626" />
        <text x={154} y={9}>
          Over budget
        </text>
      </g>
    </svg>
  );
}

export function CostingView({
  project,
  role,
}: {
  project: ProjectView;
  role: Role;
}) {
  const figures = finance(project);
  const margin = project.contract - figures.forecast;
  const canDelete = role === "admin" || role === "superadmin";

  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<StatusFilter>("all");
  const [sort, setSort] = useState<{ key: SortKey; dir: "asc" | "desc" }>({
    key: "code",
    dir: "asc",
  });
  const [copied, setCopied] = useState(false);

  const varianceTotal = figures.budget - figures.actual;
  const varianceTotalPct =
    figures.budget > 0 ? (varianceTotal / figures.budget) * 100 : 0;
  const spentPct =
    figures.budget > 0 ? (figures.actual / figures.budget) * 100 : 0;
  const budgetUsedPct = spentPct;
  const actualOver = figures.budget > 0 && figures.actual > figures.budget;
  const forecastOver = figures.budget > 0 && figures.forecast > figures.budget;
  const overBudget = actualOver || forecastOver;
  const overallStatus = statusOf(figures.budget, figures.actual);
  const remaining = figures.budget - figures.actual;

  // Filter + sort (memoized)
  const visibleLines = useMemo(() => {
    const q = query.trim().toLowerCase();
    const rows = project.costLines.filter((line) => {
      const matchesQuery = !q || String(line.code).toLowerCase().includes(q);
      const matchesStatus =
        status === "all" ||
        statusOf(num(line.budget), num(line.actual)) === status;
      return matchesQuery && matchesStatus;
    });
    const value = (l: (typeof rows)[number]) => {
      const b = num(l.budget);
      const a = num(l.actual);
      switch (sort.key) {
        case "code":
          return String(l.code).toLowerCase();
        case "budget":
          return b;
        case "actual":
          return a;
        case "variance":
          return b - a;
        case "spent":
          return spentOf(b, a);
      }
    };
    return [...rows].sort((x, y) => {
      const vx = value(x);
      const vy = value(y);
      const cmp =
        typeof vx === "string"
          ? vx.localeCompare(String(vy))
          : (vx as number) - (vy as number);
      return sort.dir === "asc" ? cmp : -cmp;
    });
  }, [project.costLines, query, status, sort]);

  const chartRows = useMemo(
    () =>
      [...project.costLines]
        .map((l) => ({
          code: String(l.code),
          budget: num(l.budget),
          actual: num(l.actual),
        }))
        .sort((a, b) => b.budget - a.budget),
    [project.costLines],
  );

  const counts = useMemo(() => {
    const c = { over: 0, watch: 0, ok: 0 };
    project.costLines.forEach(
      (l) => c[statusOf(num(l.budget), num(l.actual))]++,
    );
    return c;
  }, [project.costLines]);

  const toggleSort = (key: SortKey) =>
    setSort((s) =>
      s.key === key
        ? { key, dir: s.dir === "asc" ? "desc" : "asc" }
        : { key, dir: "asc" },
    );

  const sortHead = (key: SortKey, label: string, numeric = true) => (
    <th
      className={numeric ? "n" : undefined}
      onClick={() => toggleSort(key)}
      aria-sort={
        sort.key === key
          ? sort.dir === "asc"
            ? "ascending"
            : "descending"
          : "none"
      }
      style={{ cursor: "pointer", userSelect: "none" }}
      title={`Sort by ${label}`}
    >
      {label} {sort.key === key ? (sort.dir === "asc" ? "▲" : "▼") : ""}
    </th>
  );

  const exportCsv = () => {
    const esc = (v: string | number) => `"${String(v).replace(/"/g, '""')}"`;
    const header = [
      "Cost code",
      "Budget",
      "Actual",
      "Variance",
      "% spent",
      "Status",
    ];
    const body = visibleLines.map((l) => {
      const b = num(l.budget);
      const a = num(l.actual);
      return [
        l.code,
        b,
        a,
        b - a,
        spentOf(b, a).toFixed(1),
        STATUS_STYLE[statusOf(b, a)].label,
      ];
    });
    const csv = [header, ...body].map((r) => r.map(esc).join(",")).join("\n");
    const url = URL.createObjectURL(
      new Blob([csv], { type: "text/csv;charset=utf-8;" }),
    );
    const a = document.createElement("a");
    a.href = url;
    a.download = `${project.name.replace(/\s+/g, "-").toLowerCase()}-costing.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copySummary = async () => {
    const text = [
      `${project.name} – costing summary`,
      `Project value: ${fmt(project.contract)}`,
      `Budget: ${fmt(figures.budget)} | Actual: ${fmt(figures.actual)} | Forecast: ${fmt(figures.forecast)}`,
      `Remaining: ${fmt(remaining)} | Margin: ${fmt(margin)}`,
      `Lines over budget: ${counts.over}, watch: ${counts.watch}`,
    ].join("\n");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* clipboard unavailable */
    }
  };

  const kpis: {
    label: string;
    value: string;
    sub?: string;
    warn?: boolean;
    bar?: number;
  }[] = [
    { label: "Project value", value: fmt(project.contract) },
    {
      label: "Budget",
      value: fmt(figures.budget),
      bar: budgetUsedPct,
      sub: "Budget used",
    },
    { label: "Committed (POs)", value: fmt(figures.committed) },
    {
      label: "Actual",
      value: fmt(figures.actual),
      sub: `Remaining ${fmt(remaining)}`,
      warn: remaining < 0,
    },
    {
      label: "Forecast",
      value: fmt(figures.forecast),
      sub: forecastOver ? "Above budget" : undefined,
      warn: forecastOver,
    },
    {
      label: "Margin",
      value: fmt(margin),
      sub: `${project.contract ? ((margin / project.contract) * 100).toFixed(1) : 0}%`,
      warn: margin < 0,
    },
  ];

  const filterBtn = (value: StatusFilter, label: string, count?: number) => (
    <button
      type="button"
      key={value}
      className={status === value ? "btn btp" : "btn btg"}
      onClick={() => setStatus(value)}
      aria-pressed={status === value}
    >
      {label}
      {count !== undefined ? ` (${count})` : ""}
    </button>
  );

  return (
    <div className="view-stack">
      <PageHeader
        title="Costing"
        subtitle={`${project.name} · forecast vs budget and margin`}
        actions={
          <>
            <button type="button" className="btn btg" onClick={copySummary}>
              {copied ? "Copied ✓" : "Copy summary"}
            </button>
            <button
              type="button"
              className="btn btg"
              onClick={exportCsv}
              disabled={!visibleLines.length}
            >
              Export CSV
            </button>
            <Link
              className="btn btg"
              href={`/print/costing?project=${project.id}`}
              target="_blank"
              rel="noreferrer"
            >
              Print
            </Link>
            <a
              className="btn btg"
              href={`/api/export/costing?project=${project.id}`}
              download
            >
              Export Excel
            </a>
          </>
        }
      />

      <ModuleDashboard module="costing" project={project} />

      <div
        style={{
          display: "flex",
          alignItems: "center",
          gap: 12,
          flexWrap: "wrap",
        }}
      >
        <Chip status={overallStatus} />
        <span className="sub" style={{ margin: 0 }}>
          {remaining >= 0
            ? `${fmt(remaining)} of budget remaining (${fmtPercent(Math.max(100 - spentPct, 0))})`
            : `${fmt(Math.abs(remaining))} over budget`}
          {" · "}
          {counts.over} over · {counts.watch} near limit · {counts.ok} on track
        </span>
      </div>

      <div className="kpi-grid" id="costing-summary">
        {kpis.map((kpi) => (
          <div className="kpi" key={kpi.label}>
            <div className="kl">{kpi.label}</div>
            <div
              className="kv"
              style={kpi.warn ? { color: "var(--rt)" } : undefined}
            >
              {kpi.value}
            </div>
            {kpi.bar !== undefined ? (
              <div
                className="prog"
                style={{ marginTop: 8 }}
                title="Budget used"
              >
                <div className="prog-track">
                  <div
                    className={`prog-fill${kpi.bar > 100 ? " over" : ""}`}
                    style={{ width: `${Math.min(Math.max(kpi.bar, 0), 100)}%` }}
                  />
                </div>
                <span className={`prog-value${kpi.bar > 100 ? " over" : ""}`}>
                  {fmtPercent(kpi.bar)}
                </span>
              </div>
            ) : null}
            {kpi.sub ? <div className="ks">{kpi.sub}</div> : null}
          </div>
        ))}
      </div>

      {overBudget ? (
        <ul className="alert-list" role="alert">
          {actualOver ? (
            <li>
              Actual spend is over budget by{" "}
              {fmt(figures.actual - figures.budget)}.
            </li>
          ) : null}
          {forecastOver ? (
            <li>
              Forecast is over budget by{" "}
              {fmt(figures.forecast - figures.budget)}.
            </li>
          ) : null}
        </ul>
      ) : null}

      {chartRows.length ? (
        <div className="card">
          <div className="ct">Budget vs actual (top cost codes)</div>
          <BudgetChart rows={chartRows} />
        </div>
      ) : null}

      <p className="sub">
        Forecast is the highest of budget, committed and actual. Committed POs
        are tracked per project, so they show on the total row only.
      </p>

      <div
        style={{
          display: "flex",
          gap: 8,
          flexWrap: "wrap",
          alignItems: "center",
        }}
      >
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search cost code…"
          aria-label="Search cost codes"
          style={{ flex: "1 1 200px", maxWidth: 280 }}
        />
        {filterBtn("all", "All", project.costLines.length)}
        {filterBtn("over", "Over", counts.over)}
        {filterBtn("watch", "Watch", counts.watch)}
        {filterBtn("ok", "On track", counts.ok)}
        {(query || status !== "all") && (
          <button
            type="button"
            className="btn btg"
            onClick={() => {
              setQuery("");
              setStatus("all");
            }}
          >
            Clear
          </button>
        )}
      </div>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="sc">
          <table className="tbl" style={{ border: 0, borderRadius: 0 }}>
            <thead>
              <tr>
                {sortHead("code", "Cost code", false)}
                {sortHead("budget", "Budget")}
                {sortHead("actual", "Actual")}
                <th
                  className="n"
                  title="Committed purchase orders are tracked at project level."
                >
                  Committed
                </th>
                <th className="n">Forecast</th>
                {sortHead("variance", "Variance")}
                <th className="n">Var %</th>
                {sortHead("spent", "% spent")}
                <th />
              </tr>
            </thead>
            <tbody>
              {visibleLines.length ? (
                visibleLines.map((line) => (
                  <CostLineRow
                    key={line.id}
                    projectId={project.id}
                    line={line}
                    canDelete={canDelete}
                  />
                ))
              ) : (
                <tr>
                  <td colSpan={9} className="empty">
                    {project.costLines.length
                      ? "No cost lines match your filters."
                      : "No cost lines yet."}
                  </td>
                </tr>
              )}
            </tbody>
            {project.costLines.length ? (
              <tfoot>
                <tr>
                  <td>Total</td>
                  <td className="n">{fmt(figures.budget)}</td>
                  <td className="n">{fmt(figures.actual)}</td>
                  <td className="n">{fmt(figures.committed)}</td>
                  <td className="n">{fmt(figures.forecast)}</td>
                  <td className={varianceTotal < 0 ? "n warn" : "n"}>
                    {fmt(varianceTotal)}
                  </td>
                  <td className={varianceTotal < 0 ? "n warn" : "n"}>
                    {fmtPercent(varianceTotalPct)}
                  </td>
                  <td style={{ minWidth: 130 }}>
                    <div className="prog">
                      <div className="prog-track">
                        <div
                          className={`prog-fill${spentPct > 100 ? " over" : ""}`}
                          style={{
                            width: `${Math.min(Math.max(spentPct, 0), 100)}%`,
                          }}
                        />
                      </div>
                      <span
                        className={`prog-value${spentPct > 100 ? " over" : ""}`}
                      >
                        {fmtPercent(spentPct)}
                      </span>
                    </div>
                  </td>
                  <td />
                </tr>
              </tfoot>
            ) : null}
          </table>
        </div>
      </div>

      <div className="card" id="costing-add">
        <div className="ct">Add cost line</div>
        <SubmitForm
          action={addCostLineAction}
          submitLabel="Add cost line"
          resetOnSuccess
          className="f"
          buttonClassName="btn btp"
        >
          <input type="hidden" name="projectId" value={project.id} />
          <input name="code" placeholder="Cost code, e.g. Materials" required />
          <input
            type="number"
            name="budget"
            min="0"
            step="0.01"
            placeholder="Budget"
          />
          <input
            type="number"
            name="actual"
            min="0"
            step="0.01"
            placeholder="Actual"
          />
        </SubmitForm>
      </div>
    </div>
  );
}
