import { CHECK_LABELS } from "./defaults";
import { handoverReadiness } from "./handover";
import { labelFor } from "./note-categories";
import {
  finance,
  fmt,
  fmtPercent,
  isCheckOk,
  isPoSlipping,
  isReceived,
  isTaskOverdue,
  todayISO,
} from "./planner";
import type { ProjectView } from "./types";

export type ModuleKey =
  | "survey"
  | "schedule"
  | "procurement"
  | "notes"
  | "execution"
  | "handover"
  | "documents"
  | "costing";

export interface DashboardKpi {
  label: string;
  value: string;
  note?: string;
  tone?: "ok" | "warn";
}

export interface AttentionItem {
  key: string;
  title: string;
  detail?: string;
  href: string;
  tone?: "warn" | "danger";
}

export interface QuickAction {
  label: string;
  href: string;
  download?: boolean;
}

/** Summary of the notes already loaded on the Notes page. */
export interface NoteStats {
  total: number;
  pinned: number;
  issues: number;
  moduleNotes: number;
  pinnedNotes: { id: string; title: string; category: string }[];
}

export interface DashboardData {
  kpis: DashboardKpi[];
  attention: AttentionItem[];
  actions: QuickAction[];
}

const EXEC_MODULES = [
  { segment: "fat", kind: "fat" },
  { segment: "install", kind: "install" },
  { segment: "commis", kind: "commis" },
  { segment: "sat", kind: "sat" },
  { segment: "training", kind: "training" },
  { segment: "support", kind: "support" },
] as const;

const SUPPORT_KINDS = ["tools", "parts", "warranty"];
const EXEC_KINDS = [
  "fat",
  "install",
  "commis",
  "sat",
  "training",
  ...SUPPORT_KINDS,
];

function moduleLabel(kind: string): string {
  return CHECK_LABELS[kind] ?? kind;
}

function execItems(project: ProjectView, kind: string) {
  return project.checkItems.filter((item) =>
    kind === "support" ? SUPPORT_KINDS.includes(item.kind) : item.kind === kind,
  );
}

function cap<T>(items: T[], limit = 6): T[] {
  return items.slice(0, limit);
}

export function moduleDashboard(
  module: ModuleKey,
  project: ProjectView,
  noteStats?: NoteStats,
): DashboardData {
  const today = todayISO();
  const base = `/projects/${project.id}`;
  const link = (segment: string) => `${base}/${segment}`;

  switch (module) {
    case "survey": {
      const checks = project.checkItems.filter((item) => item.kind === "survey");
      const open = checks.filter((item) => !isCheckOk(item));
      const pendingVisits = project.visits.filter((visit) => visit.status !== "Done");
      const nextVisit = pendingVisits
        .filter((visit) => visit.date >= today)
        .sort((a, b) => a.date.localeCompare(b.date))[0];
      const overdueVisits = pendingVisits.filter((visit) => visit.date < today);

      return {
        kpis: [
          {
            label: "Survey items",
            value: `${checks.length - open.length}/${checks.length}`,
            note: "Complete",
          },
          {
            label: "Open items",
            value: String(open.length),
            tone: open.length ? "warn" : "ok",
            note: open.length ? "Need a result" : "All signed off",
          },
          {
            label: "Visits logged",
            value: String(project.visits.length),
            note: `${pendingVisits.length} pending`,
          },
          {
            label: "Next visit",
            value: nextVisit ? nextVisit.date : "—",
            note: nextVisit?.type,
          },
        ],
        attention: cap([
          ...open.map<AttentionItem>((item) => ({
            key: `check-${item.id}`,
            title: item.item || "Survey item",
            detail: item.result ? `Result: ${item.result}` : "No result recorded",
            href: `#check-${item.id}`,
            tone: "warn",
          })),
          ...overdueVisits.map<AttentionItem>((visit) => ({
            key: `visit-${visit.id}`,
            title: `Visit not closed: ${visit.type}`,
            detail: `${visit.date}${visit.who ? ` · ${visit.who}` : ""}`,
            href: `#visit-${visit.id}`,
            tone: "danger",
          })),
        ]),
        actions: [
          { label: "Plan a visit", href: "#survey-plan" },
          { label: "Survey checklist", href: "#survey-checklist" },
          { label: "Log a site note", href: `${link("notes")}?category=SITE` },
        ],
      };
    }

    case "schedule": {
      const tasks = project.tasks;
      const done = tasks.filter((task) => task.status === 3).length;
      const overdue = tasks.filter((task) => isTaskOverdue(task, today));
      const blocked = tasks.filter((task) => task.status === 2);
      const flagged = new Set(blocked.map((task) => task.id));

      return {
        kpis: [
          { label: "Tasks", value: String(tasks.length) },
          {
            label: "Done",
            value: `${done}/${tasks.length}`,
            note: "Complete",
          },
          {
            label: "Overdue",
            value: String(overdue.length),
            tone: overdue.length ? "warn" : "ok",
          },
          {
            label: "Blocked",
            value: String(blocked.length),
            tone: blocked.length ? "warn" : "ok",
          },
        ],
        attention: cap([
          ...blocked.map<AttentionItem>((task) => ({
            key: `task-${task.id}`,
            title: `Blocked: ${task.name}`,
            detail: `${task.role || "Unassigned"} · ${task.startDate} → ${task.endDate}`,
            href: `#task-${task.id}`,
            tone: "danger",
          })),
          ...overdue
            .filter((task) => !flagged.has(task.id))
            .map<AttentionItem>((task) => ({
              key: `task-${task.id}`,
              title: `Overdue: ${task.name}`,
              detail: `Due ${task.endDate}${task.role ? ` · ${task.role}` : ""}`,
              href: `#task-${task.id}`,
              tone: "warn",
            })),
        ]),
        actions: [
          { label: "Add task", href: "#schedule-add" },
          {
            label: "Print layout",
            href: `/print/schedule?project=${project.id}`,
          },
          {
            label: "Export Excel",
            href: `/api/export/schedule?project=${project.id}`,
            download: true,
          },
        ],
      };
    }

    case "procurement": {
      const money = finance(project);
      const pending = project.purchaseOrders.filter(
        (po) => !isReceived(po.status),
      );
      const slipping = pending.filter(isPoSlipping);
      const late = pending.filter(
        (po) => po.needBy < today && !isPoSlipping(po),
      );

      return {
        kpis: [
          {
            label: "Purchase orders",
            value: String(project.purchaseOrders.length),
          },
          {
            label: "Pending",
            value: String(pending.length),
            tone: pending.length ? "warn" : "ok",
            note: "Not received",
          },
          {
            label: "Slipping",
            value: String(slipping.length),
            tone: slipping.length ? "warn" : "ok",
            note: "Promised late",
          },
          { label: "Committed", value: fmt(money.committed) },
        ],
        attention: cap([
          ...slipping.map<AttentionItem>((po) => ({
            key: `po-${po.id}`,
            title: `Slipping: ${po.item}`,
            detail: `Promised ${po.promisedBy}, needed ${po.needBy} · ${po.supplier}`,
            href: `#po-${po.id}`,
            tone: "danger",
          })),
          ...late.map<AttentionItem>((po) => ({
            key: `po-${po.id}`,
            title: `Needed by ${po.needBy}: ${po.item}`,
            detail: `${po.supplier} · not received`,
            href: `#po-${po.id}`,
            tone: "warn",
          })),
        ]),
        actions: [
          { label: "New purchase order", href: "#procurement-new" },
          { label: "View costing", href: link("costing") },
          { label: "Supplier note", href: `${link("notes")}?category=SUPPLIER` },
        ],
      };
    }

    case "notes": {
      const stats = noteStats ?? {
        total: 0,
        pinned: 0,
        issues: 0,
        moduleNotes: 0,
        pinnedNotes: [],
      };

      return {
        kpis: [
          { label: "Notes", value: String(stats.total) },
          {
            label: "Pinned",
            value: String(stats.pinned),
            note: "Follow-ups",
          },
          {
            label: "Issues",
            value: String(stats.issues),
            tone: stats.issues ? "warn" : "ok",
          },
          {
            label: "Module logs",
            value: String(stats.moduleNotes),
            note: "Procurement and delivery",
          },
        ],
        attention: cap(
          stats.pinnedNotes.map<AttentionItem>((note) => ({
            key: `note-${note.id}`,
            title: note.title,
            detail: `Pinned · ${labelFor(note.category)}`,
            href: `#note-${note.id}`,
            tone: "warn",
          })),
        ),
        actions: [
          { label: "Write a note", href: "#note-composer" },
          { label: "Module notes", href: `${link("notes")}?scope=modules` },
          { label: "Open issues", href: `${link("notes")}?category=ISSUE` },
        ],
      };
    }

    case "execution": {
      const modules = EXEC_MODULES.map((entry) => {
        const items = execItems(project, entry.kind);
        const open = items.filter((item) => !isCheckOk(item)).length;
        return {
          ...entry,
          label: moduleLabel(entry.kind),
          total: items.length,
          open,
        };
      });
      const complete = modules.filter(
        (entry) => entry.total > 0 && entry.open === 0,
      ).length;
      const openTotal = modules.reduce((sum, entry) => sum + entry.open, 0);
      const satSigned = Boolean(project.signedBy);
      const withItems = modules.filter((entry) => entry.open > 0);

      return {
        kpis: [
          {
            label: "Open items",
            value: String(openTotal),
            tone: openTotal ? "warn" : "ok",
          },
          {
            label: "Modules complete",
            value: `${complete}/${modules.length}`,
          },
          {
            label: "SAT sign-off",
            value: satSigned ? "Signed" : "Pending",
            tone: satSigned ? "ok" : "warn",
            note: satSigned ? project.signedBy : undefined,
          },
          {
            label: "Files",
            value: String(project.attachments.length),
            note: "Uploaded evidence",
          },
        ],
        attention: cap([
          ...withItems.map<AttentionItem>((entry) => ({
            key: `exec-${entry.segment}`,
            title: `${entry.label}: ${entry.open} open`,
            detail: `${entry.total - entry.open}/${entry.total} complete`,
            href: link(entry.segment),
            tone: "warn",
          })),
          ...(satSigned
            ? []
            : [
                {
                  key: "sat-signoff",
                  title: "Client SAT sign-off is missing",
                  detail: "Close out SAT to unlock handover",
                  href: link("sat"),
                  tone: "danger" as const,
                },
              ]),
        ]),
        actions: [
          { label: "FAT", href: link("fat") },
          { label: "Installation", href: link("install") },
          { label: "Commissioning", href: link("commis") },
        ],
      };
    }

    case "handover": {
      const readiness = handoverReadiness(project);
      const missingRefs = project.docs.filter((doc) => !doc.ref.trim());
      const notReady = project.docs.filter((doc) => !doc.ready);

      return {
        kpis: [
          {
            label: "Readiness",
            value: `${readiness.percent}%`,
            tone: readiness.complete ? "ok" : "warn",
            note: readiness.complete ? "Pack complete" : "Pack incomplete",
          },
          {
            label: "Docs ready",
            value: `${readiness.ready}/${readiness.total}`,
          },
          {
            label: "SAT sign-off",
            value: readiness.satSigned ? "Signed" : "Pending",
            tone: readiness.satSigned ? "ok" : "warn",
          },
          {
            label: "Missing refs",
            value: String(missingRefs.length),
            tone: missingRefs.length ? "warn" : "ok",
          },
        ],
        attention: cap([
          ...notReady.map<AttentionItem>((doc) => ({
            key: `doc-${doc.id}`,
            title: `${doc.slot} not ready`,
            detail: "Mark ready when the file is filed",
            href: `#doc-${doc.id}`,
            tone: "warn",
          })),
          ...missingRefs.map<AttentionItem>((doc) => ({
            key: `ref-${doc.id}`,
            title: `No reference: ${doc.slot}`,
            detail: "Add a file link or reference",
            href: `#doc-${doc.id}`,
            tone: "danger",
          })),
          ...(readiness.satSigned
            ? []
            : [
                {
                  key: "sat-signoff",
                  title: "SAT client sign-off is missing",
                  detail: "Handover cannot close without it",
                  href: link("sat"),
                  tone: "danger" as const,
                },
              ]),
        ]),
        actions: [
          { label: "Open documents", href: link("documents") },
          { label: "SAT sign-off", href: link("sat") },
          { label: "Execution modules", href: link("execution") },
        ],
      };
    }

    case "documents": {
      const readiness = handoverReadiness(project);
      const missingRefs = project.docs.filter((doc) => !doc.ref.trim());
      const notReady = project.docs.filter((doc) => !doc.ready);

      return {
        kpis: [
          {
            label: "Files",
            value: String(project.attachments.length),
            note: "Uploaded evidence",
          },
          {
            label: "Handover ready",
            value: `${readiness.ready}/${readiness.total}`,
          },
          {
            label: "SAT sign-off",
            value: readiness.satSigned ? "Signed" : "Pending",
            tone: readiness.satSigned ? "ok" : "warn",
          },
          {
            label: "Missing refs",
            value: String(missingRefs.length),
            tone: missingRefs.length ? "warn" : "ok",
          },
        ],
        attention: cap([
          ...missingRefs.map<AttentionItem>((doc) => ({
            key: `ref-${doc.id}`,
            title: `No reference: ${doc.slot}`,
            detail: "Add a file link or reference",
            href: `${link("handover")}#doc-${doc.id}`,
            tone: "danger",
          })),
          ...notReady
            .filter((doc) => doc.ref.trim())
            .map<AttentionItem>((doc) => ({
              key: `doc-${doc.id}`,
              title: `${doc.slot} not ready`,
              detail: "File uploaded but not marked ready",
              href: `${link("handover")}#doc-${doc.id}`,
              tone: "warn",
            })),
        ]),
        actions: [
          { label: "Handover pack", href: link("handover") },
          { label: "Execution modules", href: link("execution") },
          { label: "SAT sign-off", href: link("sat") },
        ],
      };
    }

    case "costing": {
      const money = finance(project);
      const variance = money.budget - money.actual;
      const variancePct =
        money.budget > 0 ? (variance / money.budget) * 100 : 0;
      const overLines = project.costLines.filter(
        (line) => line.budget > 0 && line.actual > line.budget,
      );
      const forecastOver =
        money.budget > 0 && money.forecast > money.budget;

      return {
        kpis: [
          {
            label: "Variance",
            value: fmt(variance),
            tone: variance < 0 ? "warn" : "ok",
            note: "Budget less actual",
          },
          {
            label: "Var %",
            value: fmtPercent(variancePct),
            tone: variancePct < 0 ? "warn" : "ok",
            note: "Against budget",
          },
          {
            label: "Over budget",
            value: String(overLines.length),
            tone: overLines.length ? "warn" : "ok",
            note: overLines.length ? "Cost lines above budget" : "All within budget",
          },
          {
            label: "Cost lines",
            value: String(project.costLines.length),
            note: "Tracked codes",
          },
        ],
        attention: cap([
          ...overLines.map<AttentionItem>((line) => ({
            key: `cost-${line.id}`,
            title: `${line.code} is over budget`,
            detail: `Actual ${fmt(line.actual)} vs budget ${fmt(line.budget)}`,
            href: `#cost-${line.id}`,
            tone: "danger" as const,
          })),
          ...(forecastOver
            ? [
                {
                  key: "forecast-over",
                  title: "Forecast exceeds budget",
                  detail: `Forecast ${fmt(money.forecast)} vs budget ${fmt(money.budget)}`,
                  href: "#costing-summary",
                  tone: "warn" as const,
                },
              ]
            : []),
          ...(project.costLines.length
            ? []
            : [
                {
                  key: "no-cost-lines",
                  title: "No cost lines yet",
                  detail: "Add a cost code to start tracking",
                  href: "#costing-add",
                  tone: "warn" as const,
                },
              ]),
        ]),
        actions: [
          { label: "Add cost line", href: "#costing-add" },
          {
            label: "Export Excel",
            href: `/api/export/costing?project=${project.id}`,
            download: true,
          },
          { label: "Print", href: `/print/costing?project=${project.id}` },
        ],
      };
    }
  }
}

/** Sidebar counts for project links that have overdue or pending work. */
export function navBadges(project: ProjectView): Record<string, number> {
  const today = todayISO();
  const openSurveyItems = project.checkItems.filter(
    (item) => item.kind === "survey" && !isCheckOk(item),
  ).length;
  const overdueVisits = project.visits.filter(
    (visit) => visit.status !== "Done" && visit.date < today,
  ).length;
  const counts: Record<string, number> = {
    survey: openSurveyItems + overdueVisits,
    schedule: project.tasks.filter(
      (task) => task.status === 2 || isTaskOverdue(task, today),
    ).length,
    procurement: project.purchaseOrders.filter((po) => !isReceived(po.status))
      .length,
    execution: project.checkItems.filter(
      (item) => EXEC_KINDS.includes(item.kind) && !isCheckOk(item),
    ).length,
    handover: project.docs.filter((doc) => !doc.ready).length,
    documents: project.docs.filter((doc) => !doc.ref.trim()).length,
    costing: project.costLines.filter(
      (line) => line.budget > 0 && line.actual > line.budget,
    ).length,
  };

  return Object.fromEntries(
    Object.entries(counts).filter(([, count]) => count > 0),
  );
}
