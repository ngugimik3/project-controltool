import { prisma } from "@/lib/prisma";
import { getCurrentUser } from "@/lib/auth";
import type { Role } from "@/lib/roles";

export const seesAll = (role: Role) => role === "admin" || role === "superadmin";

export async function memberProjectIds(userId: string): Promise<string[]> {
  const rows = await prisma.projectMember.findMany({
    where: { userId },
    select: { projectId: true },
  });
  return rows.map((r: { projectId: string }) => r.projectId);
}

export async function isMember(userId: string, projectId: string) {
  const m = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });
  return !!m;
}

/** `null` means every project is visible; an array limits the viewer to those ids. */
export async function visibleProjectIds(): Promise<string[] | null> {
  const user = await getCurrentUser();
  if (!user) return [];
  if (seesAll(user.role)) return null;
  return memberProjectIds(user.id);
}

/** Prisma `where` that limits projects to what the viewer may see. */
export async function visibleProjectWhere() {
  const ids = await visibleProjectIds();
  if (ids === null) return {};
  return { id: { in: ids } };
}

export async function canAccessProject(
  user: { id: string; role: Role },
  projectId: string,
): Promise<boolean> {
  return seesAll(user.role) || isMember(user.id, projectId);
}

/** For actions: returns an error string when an engineer is not on the project. */
export async function memberError(
  user: { id: string; role: Role },
  projectId: string,
): Promise<string | null> {
  if (seesAll(user.role)) return null;
  return (await isMember(user.id, projectId)) ? null : "Not appointed to this project.";
}
