import Link from "next/link";
import { Checklist } from "@/components/checklist";
import { PageHeader } from "@/components/page-header";
import { TASK_STATUS } from "@/lib/constants";
import { fmtDate, fmtPercent } from "@/lib/planner";
import type { ProjectView } from "@/lib/types";
import type { Role } from "@/lib/roles";

const REWORK_PREFIX = "Rework:";

export function FatView({ project, role }: { project: ProjectView; role: Role }) {
  const items = project.checkItems
    .filter((item) => item.kind === "fat")
    .sort((a, b) => a.sortOrder - b.sortOrder);
  const passed = items.filter((item) => item.result === "Pass");
  const failed = items.filter((item) => item.result === "Fail");
  const awaiting = items.length - passed.length - failed.length;
  const passRate = items.length ? (passed.length / items.length) * 100 : 0;
  const rework = project.tasks.filter((task) =>
    task.name.startsWith(REWORK_PREFIX),
  );
  const openRework = rework.filter((task) => task.status !== 3).length;

  return (
    <div className="view-stack">
      <PageHeader
        title="FAT"
        subtitle={`${project.name} · factory acceptance testing`}
        actions={
          <Link
            className="btn btg"
            href={`/print/checklist?kind=fat&project=${project.id}`}
            target="_blank"
            rel="noreferrer"
          >
            Print FAT report
          </Link>
        }
      />

      <div className="kpi-grid" id="fat-summary">
        <div className="kpi">
          <div className="kl">Checklist items</div>
          <div className="kv">{items.length}</div>
        </div>
        <div className="kpi">
          <div className="kl">Passed</div>
          <div className="kv">{passed.length}</div>
          <div className="ks">Recorded as Pass</div>
        </div>
        <div className="kpi">
          <div className="kl">Failed</div>
          <div
            className="kv"
            style={failed.length ? { color: "var(--rt)" } : undefined}
          >
            {failed.length}
          </div>
          <div className="ks">
            {failed.length ? "Rework required" : "No failures recorded"}
          </div>
        </div>
        <div className="kpi">
          <div className="kl">Awaiting result</div>
          <div className="kv">{awaiting}</div>
          <div className="ks">Not tested yet</div>
        </div>
        <div className="kpi">
          <div className="kl">Pass rate</div>
          <div className="kv">{fmtPercent(passRate)}</div>
          <div className="prog" style={{ marginTop: 8 }}>
            <div className="prog-track">
              <div
                className="prog-fill"
                style={{ width: `${Math.min(Math.max(passRate, 0), 100)}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {failed.length ? (
        <div className="card">
          <div className="ct">
            Failed items ({failed.length}) — rework required
          </div>
          <ul className="alert-list">
            {failed.map((item) => (
              <li key={item.id}>
                <a
                  href={`#check-${item.id}`}
                  style={{ color: "inherit", textDecoration: "underline" }}
                >
                  {item.item || "Untitled item"}
                </a>
                {item.note ? ` — ${item.note}` : ""}
              </li>
            ))}
          </ul>
          <p className="sub" style={{ marginTop: 8 }}>
            Marking an item Fail opens a rework task in the project schedule
            automatically.
          </p>
        </div>
      ) : null}

      <Checklist project={project} kind="fat" role={role} id="fat-checklist" />

      {rework.length ? (
        <div className="card" id="fat-rework">
          <div className="ct">
            Rework tasks — {openRework} open of {rework.length}
          </div>
          <div className="sc">
            <table className="tbl">
              <thead>
                <tr>
                  <th>Task</th>
                  <th>Status</th>
                  <th>Due</th>
                </tr>
              </thead>
              <tbody>
                {rework.map((task) => (
                  <tr key={task.id}>
                    <td>
                      {task.name.slice(REWORK_PREFIX.length).trim() ||
                        "Rework"}
                    </td>
                    <td
                      className={task.status === 2 ? "warn" : undefined}
                    >
                      {TASK_STATUS[task.status] ?? TASK_STATUS[0]}
                    </td>
                    <td>{fmtDate(task.endDate)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="grow" style={{ marginTop: 8 }}>
            <Link className="btn btg" href={`/projects/${project.id}/schedule`}>
              Open schedule
            </Link>
          </div>
        </div>
      ) : (
        <p className="sub">Failures create rework tasks in the schedule.</p>
      )}
    </div>
  );
}
