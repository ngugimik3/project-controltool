import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import type { ReactNode } from "react";
import { AppSidebar } from "@/components/app-sidebar";
import { GateBar } from "@/components/gate-bar";
import { ProjectChips } from "@/components/project-chips";
import { ProjectTabs } from "@/components/project-tabs";
import { ProjectSwitcher } from "@/components/project-switcher";
import { QueryProvider } from "@/components/query-provider";
import { Separator } from "@/components/ui/separator";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { SessionUser } from "@/lib/auth";
import type { ProjectView } from "@/lib/types";

export function AppShell({
  user,
  project,
  projects,
  children,
}: {
  user: SessionUser;
  project?: ProjectView | null;
  projects?: { id: string; name: string }[];
  children: ReactNode;
}) {
  return (
    <QueryProvider>
      <TooltipProvider>
        <SidebarProvider>
          <AppSidebar user={user} />
          <SidebarInset className="bg-page">
            <header className="sticky top-0 z-20 flex h-14 shrink-0 items-center gap-3 border-b border-[var(--line)] bg-white px-4 md:px-6">
              <SidebarTrigger className="size-8 rounded-lg text-[var(--ts)] hover:bg-[var(--blue-soft)] hover:text-[var(--blue-dark)]" />
              <Separator orientation="vertical" className="h-5 bg-[var(--line)]" />
              {project ? (
                <div className="flex min-w-0 items-center gap-2">
                  <Link
                    href="/projects"
                    className="flex shrink-0 items-center gap-1.5 text-[13px] font-medium text-[var(--tm)] transition-colors hover:text-[var(--blue-dark)]"
                  >
                    <ArrowLeft className="size-4" />
                    All projects
                  </Link>
                  <span aria-hidden className="text-[var(--bds)]">/</span>
                  <ProjectSwitcher
                    current={{ id: project.id, name: project.name }}
                    projects={projects ?? [{ id: project.id, name: project.name }]}
                  />
                </div>
              ) : (
                <span className="text-sm font-semibold text-[var(--tp)]">
                  Project Control
                </span>
              )}
              {project ? (
                <div className="ml-auto hidden min-w-0 shrink overflow-hidden 2xl:block">
                  <ProjectChips project={project} />
                </div>
              ) : null}
            </header>
            {project ? (
              <div className="sticky top-14 z-10 border-b border-[var(--line)] bg-white">
                <ProjectTabs projectId={project.id} role={user.role} />
              </div>
            ) : null}
            <main className="app-main">
              {project ? (
                <GateBar project={project} role={user.role} />
              ) : null}
              {children}
            </main>
          </SidebarInset>
        </SidebarProvider>
      </TooltipProvider>
    </QueryProvider>
  );
}
