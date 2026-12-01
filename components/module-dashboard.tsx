"use client";

import Link from "next/link";
import {
  useEffect,
  useId,
  useLayoutEffect,
  useState,
  type ReactNode,
} from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import {
  moduleDashboard,
  type ModuleKey,
  type NoteStats,
} from "@/lib/module-dashboard";
import type { ProjectView } from "@/lib/types";

const STORAGE_PREFIX = "pc:module-dashboard:";

/** Read the saved state before paint on the client, after paint on the server. */
const useIsomorphicLayoutEffect =
  typeof window === "undefined" ? useEffect : useLayoutEffect;

function ActionLink({
  href,
  download,
  children,
}: {
  href: string;
  download?: boolean;
  children: ReactNode;
}) {
  const className = "btn bts module-dash-action";
  if (href.startsWith("#") || href.startsWith("/api/") || download) {
    return (
      <a
        className={className}
        href={href}
        download={download || undefined}
        target={href.startsWith("/print/") ? "_blank" : undefined}
        rel={href.startsWith("/print/") ? "noreferrer" : undefined}
      >
        {children}
        <ArrowUpRight className="size-3.5" aria-hidden />
      </a>
    );
  }
  return (
    <Link className={className} href={href}>
      {children}
      <ArrowUpRight className="size-3.5" aria-hidden />
    </Link>
  );
}

export function ModuleDashboard({
  module,
  project,
  noteStats,
}: {
  module: ModuleKey;
  project: ProjectView;
  noteStats?: NoteStats;
}) {
  const data = moduleDashboard(module, project, noteStats);
  const bodyId = useId();
  const storageKey = `${STORAGE_PREFIX}${module}:collapsed`;
  const [collapsed, setCollapsed] = useState(false);

  useIsomorphicLayoutEffect(() => {
    let saved = false;
    try {
      saved = window.localStorage.getItem(storageKey) === "1";
    } catch {
      // Private mode or storage disabled: keep the expanded default.
    }
    setCollapsed(saved);
    if (saved) document.documentElement.setAttribute("data-dash-collapsed", "1");
    else document.documentElement.removeAttribute("data-dash-collapsed");
  }, [storageKey]);

  function toggle() {
    setCollapsed((current) => {
      const next = !current;
      try {
        window.localStorage.setItem(storageKey, next ? "1" : "0");
      } catch {
        // Persisting is best effort; the toggle still works for this visit.
      }
      if (next) {
        document.documentElement.setAttribute("data-dash-collapsed", "1");
      } else {
        document.documentElement.removeAttribute("data-dash-collapsed");
      }
      return next;
    });
  }

  const attentionCount = data.attention.length;

  return (
    <section
      className={`module-dash${collapsed ? " is-collapsed" : ""}`}
      aria-label="Module dashboard"
    >
      <div className="module-dash-head">
        <div className="module-dash-copy">
          <div className="module-dash-title">At a glance</div>
          <p className="module-dash-sub">
            {attentionCount
              ? `${attentionCount} item${attentionCount === 1 ? "" : "s"} need attention`
              : "Nothing overdue or pending"}
          </p>
        </div>
        <button
          type="button"
          className="module-dash-toggle"
          onClick={toggle}
          aria-expanded={!collapsed}
          aria-controls={bodyId}
        >
          <span className="module-dash-toggle-open">
            <ChevronUp className="size-3.5" aria-hidden />
            Hide
          </span>
          <span className="module-dash-toggle-closed">
            <ChevronDown className="size-3.5" aria-hidden />
            Show
          </span>
        </button>
      </div>

      <div className="module-dash-body" id={bodyId}>
        <div className="kpi-grid">
          {data.kpis.slice(0, 4).map((kpi) => (
            <div className="kpi" key={kpi.label}>
              <div className="kl">{kpi.label}</div>
              <div
                className={`kv${kpi.tone ? ` module-dash-${kpi.tone}` : ""}`}
              >
                {kpi.value}
              </div>
              {kpi.note ? <div className="ks">{kpi.note}</div> : null}
            </div>
          ))}
        </div>

        <div className="module-dash-lower">
          <div className="module-dash-panel">
            <div className="ct">Needs attention</div>
            {attentionCount ? (
              <ul className="attention-list">
                {data.attention.map((item) => {
                  const body = (
                    <>
                      <span
                        className={`attention-dot${
                          item.tone === "danger" ? " danger" : ""
                        }`}
                        aria-hidden
                      />
                      <span className="attention-copy">
                        <span className="attention-title">{item.title}</span>
                        {item.detail ? (
                          <span className="attention-detail">
                            {item.detail}
                          </span>
                        ) : null}
                      </span>
                    </>
                  );
                  return (
                    <li key={item.key}>
                      {item.href.startsWith("#") ? (
                        <a href={item.href}>{body}</a>
                      ) : (
                        <Link href={item.href}>{body}</Link>
                      )}
                    </li>
                  );
                })}
              </ul>
            ) : (
              <p className="module-dash-empty">
                <CheckCircle2 className="size-4" aria-hidden />
                All clear for this module.
              </p>
            )}
          </div>

          <div className="module-dash-panel">
            <div className="ct">Quick actions</div>
            <div className="module-dash-actions">
              {data.actions.map((action) => (
                <ActionLink
                  key={`${action.label}-${action.href}`}
                  href={action.href}
                  download={action.download}
                >
                  {action.label}
                </ActionLink>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
