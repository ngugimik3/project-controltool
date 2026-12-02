"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { isNavItemActive, navGroups, navHref } from "@/lib/navigation";
import type { Role } from "@/lib/roles";

export function ProjectTabs({
  projectId,
  role,
}: {
  projectId: string;
  role: string;
}) {
  const pathname = usePathname();
  const groups = navGroups("project", role as Role);

  return (
    <nav
      aria-label="Project sections"
      className="flex items-center gap-2 overflow-x-auto px-4 py-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden md:px-6"
    >
      {groups.map((group, index) => (
        <div key={group.label} className="flex shrink-0 items-center gap-2">
          {index > 0 ? (
            <span aria-hidden className="mx-1 h-5 w-px bg-[var(--line)]" />
          ) : null}
          {group.items.map((item) => {
            const active = isNavItemActive(item, pathname, projectId);
            return (
              <Link
                key={item.id}
                href={navHref(item, projectId)}
                title={group.label}
                aria-current={active ? "page" : undefined}
                className={
                  "inline-flex h-8 items-center rounded-full border px-3.5 text-[13px] font-medium whitespace-nowrap transition-colors " +
                  (active
                    ? "border-[var(--brand-blue)] bg-[var(--brand-blue)] text-white shadow-sm"
                    : "border-[var(--line)] bg-white text-[var(--ts)] shadow-sm hover:border-[var(--blue-line)] hover:bg-[var(--blue-soft)] hover:text-[var(--blue-dark)]")
                }
              >
                {item.label}
              </Link>
            );
          })}
        </div>
      ))}
    </nav>
  );
}
