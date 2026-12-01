import Link from "next/link";
import { CostLineRow } from "@/components/cost-line-row";
import { SubmitForm } from "@/components/forms";
import { ModuleDashboard } from "@/components/module-dashboard";
import { PageHeader } from "@/components/page-header";
import { addCostLineAction } from "@/lib/actions/costing";
import { finance, fmt, fmtPercent } from "@/lib/planner";
import type { ProjectView } from "@/lib/types";
import type { Role } from "@/lib/roles";

export function CostingView({ project, role }: { project: ProjectView; role: Role }) {
  const figures = finance(project);
  const margin = project.contract - figures.forecast;
  const canDelete = role === "admin" || role === "superadmin";

  const varianceTotal = figures.budget - figures.actual;
  const varianceTotalPct = figures.budget > 0 ? (varianceTotal / figures.budget) * 100 : 0;
  const spentPct =
    figures.budget > 0 ? (figures.actual / figures.budget) * 100 : 0;
  const budgetUsedPct = spentPct;
  const actualOver = figures.budget > 0 && figures.actual > figures.budget;
  const forecastOver = figures.budget > 0 && figures.forecast > figures.budget;
  const overBudget = actualOver || forecastOver;

  const kpis: { label: string; value: string; sub?: string; warn?: boolean; bar?: number }[] = [
    { label: "Project value", value: fmt(project.contract) },
    {
      label: "Budget",
      value: fmt(figures.budget),
      bar: budgetUsedPct,
      sub: "Budget used",
    },
    { label: "Committed (POs)", value: fmt(figures.committed) },
    { label: "Actual", value: fmt(figures.actual) },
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

  return (
    <div className="view-stack">
      <PageHeader
        title="Costing"
        subtitle={`${project.name} · forecast vs budget and margin`}
        actions={
          <>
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

      <div className="kpi-grid" id="costing-summary">
        {kpis.map((kpi) => (
          <div className="kpi" key={kpi.label}>
            <div className="kl">{kpi.label}</div>
            <div className="kv" style={kpi.warn ? { color: "var(--rt)" } : undefined}>
              {kpi.value}
            </div>
            {kpi.bar !== undefined ? (
              <div className="prog" style={{ marginTop: 8 }} title="Budget used">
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
              Actual spend is over budget by {fmt(figures.actual - figures.budget)}.
            </li>
          ) : null}
          {forecastOver ? (
            <li>
              Forecast is over budget by {fmt(figures.forecast - figures.budget)}.
            </li>
          ) : null}
        </ul>
      ) : null}

      <p className="sub">
        Forecast is the highest of budget, committed and actual. Committed POs are
        tracked per project, so they show on the total row only.
      </p>

      <div className="card" style={{ padding: 0, overflow: "hidden" }}>
        <div className="sc">
          <table className="tbl" style={{ border: 0, borderRadius: 0 }}>
            <thead>
              <tr>
                <th>Cost code</th>
                <th className="n">Budget</th>
                <th className="n">Actual</th>
                <th className="n" title="Committed purchase orders are tracked at project level.">
                  Committed
                </th>
                <th className="n">Forecast</th>
                <th className="n">Variance</th>
                <th className="n">Var %</th>
                <th className="n">% spent</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {project.costLines.length ? (
                project.costLines.map((line) => (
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
                    No cost lines yet.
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
                  <td className={varianceTotal < 0 ? "n warn" : "n"}>{fmt(varianceTotal)}</td>
                  <td className={varianceTotal < 0 ? "n warn" : "n"}>
                    {fmtPercent(varianceTotalPct)}
                  </td>
                  <td style={{ minWidth: 130 }}>
                    <div className="prog">
                      <div className="prog-track">
                        <div
                          className={`prog-fill${spentPct > 100 ? " over" : ""}`}
                          style={{ width: `${Math.min(Math.max(spentPct, 0), 100)}%` }}
                        />
                      </div>
                      <span className={`prog-value${spentPct > 100 ? " over" : ""}`}>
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
          <input type="number" name="budget" min="0" step="0.01" placeholder="Budget" />
          <input type="number" name="actual" min="0" step="0.01" placeholder="Actual" />
        </SubmitForm>
      </div>
    </div>
  );
}
