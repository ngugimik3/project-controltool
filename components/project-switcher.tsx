"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Check, ChevronsUpDown } from "lucide-react";

export function ProjectSwitcher({
  current,
  projects,
}: {
  current: { id: string; name: string };
  projects: { id: string; name: string }[];
}) {
  const pathname = usePathname();
  const rootRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(event: MouseEvent) {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    }
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  function hrefFor(id: string) {
    const next = pathname.replace(/^\/projects\/[^/]+/, `/projects/${id}`);
    return next.startsWith("/projects/") ? next : `/projects/${id}`;
  }

  return (
    <div className="proj-switch" ref={rootRef}>
      <button
        type="button"
        className="proj-switch-trigger"
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
      >
        <span className="truncate">{current.name}</span>
        <ChevronsUpDown className="size-3.5" aria-hidden />
      </button>

      {open ? (
        <div className="proj-switch-menu" role="menu" aria-label="Switch project">
          <div className="proj-switch-label">Switch project</div>
          {projects.length ? (
            projects.map((project) => {
              const isCurrent = project.id === current.id;
              return (
                <Link
                  key={project.id}
                  href={hrefFor(project.id)}
                  role="menuitem"
                  className="proj-switch-item"
                  data-current={isCurrent ? "true" : undefined}
                  onClick={() => setOpen(false)}
                >
                  <span className="truncate">{project.name}</span>
                  {isCurrent ? (
                    <Check className="size-3.5" aria-hidden />
                  ) : null}
                </Link>
              );
            })
          ) : (
            <p className="proj-switch-empty">No projects available.</p>
          )}
        </div>
      ) : null}
    </div>
  );
}
