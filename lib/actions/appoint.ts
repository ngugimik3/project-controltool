"use server";
import { revalidatePath } from "next/cache";
import type { ActionResult } from "@/lib/types";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { appointedMail, sendMail } from "@/lib/mail";
import { normalizeRole } from "@/lib/roles";

export async function appointEngineer(formData: FormData): Promise<ActionResult> {
  const me = await requireUser("admin", "superadmin");
  const projectId = String(formData.get("projectId") ?? "");
  const userId = String(formData.get("userId") ?? "");

  const [project, eng] = await Promise.all([
    prisma.project.findUnique({ where: { id: projectId }, select: { id: true, name: true } }),
    prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, name: true, email: true, role: true, active: true },
    }),
  ]);
  if (!project || !eng || normalizeRole(eng.role) !== "user" || !eng.active) {
    return { error: "Pick an active engineer." };
  }

  const exists = await prisma.projectMember.findUnique({
    where: { projectId_userId: { projectId, userId } },
  });
  if (exists) return { error: "Already appointed." };

  await prisma.projectMember.create({ data: { projectId, userId, addedBy: me.id } });
  await sendMail(
    eng.email,
    `Appointed: ${project.name}`,
    appointedMail(eng.name, project.name, project.id),
  );
  await logActivity(me.name, `Appointed ${eng.name} to ${project.name}`);

  revalidatePath("/", "layout");
  return { message: "Engineer appointed." };
}

export async function removeEngineer(formData: FormData): Promise<ActionResult> {
  const me = await requireUser("admin", "superadmin");
  const projectId = String(formData.get("projectId") ?? "");
  const userId = String(formData.get("userId") ?? "");

  const [project, eng] = await Promise.all([
    prisma.project.findUnique({ where: { id: projectId }, select: { name: true } }),
    prisma.user.findUnique({ where: { id: userId }, select: { name: true } }),
  ]);
  const removed = await prisma.projectMember.deleteMany({ where: { projectId, userId } });
  if (!removed.count) return { error: "That engineer is not appointed to this project." };

  await logActivity(
    me.name,
    `Removed ${eng?.name ?? "an engineer"} from ${project?.name ?? "a project"}`,
  );
  revalidatePath("/", "layout");
  return { message: "Engineer removed." };
}
