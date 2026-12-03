import { Suspense } from "react";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { requireProjectAccess } from "@/lib/access";
import { getProjectById, getProjectOptions } from "@/lib/data";

async function ProjectShell({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  const { projectId } = await params;
  const { user } = await requireProjectAccess(projectId);
  const [project, options] = await Promise.all([
    getProjectById(projectId),
    getProjectOptions(),
  ]);
  if (!project) notFound();
  const projects = options.map((option) => ({
    id: option.id,
    name: option.name,
  }));

  return (
    <AppShell user={user} project={project} projects={projects}>
      {children}
    </AppShell>
  );
}

export default function ProjectLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ projectId: string }>;
}) {
  return (
    <Suspense fallback={<div className="wrap">Loading…</div>}>
      <ProjectShell params={params}>{children}</ProjectShell>
    </Suspense>
  );
}
