"use server";
import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult } from "@/lib/types";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { logActivity } from "@/lib/activity";
import { sendMail, welcomeMail } from "@/lib/mail";
import { parseForm } from "@/lib/validation";

function usernameBase(name: string, email: string): string {
  const local = email.split("@")[0] ?? "";
  const candidate = (local || name)
    .toLowerCase()
    .replace(/[^a-z0-9_.]/g, "")
    .slice(0, 24);
  if (candidate.length >= 3) return candidate;
  return `eng_${candidate}`.slice(0, 30);
}

async function uniqueUsername(base: string): Promise<string> {
  let candidate = base;
  let suffix = 1;
  while (
    await prisma.user.findFirst({
      where: { username: { equals: candidate, mode: "insensitive" } },
      select: { id: true },
    })
  ) {
    const ending = `_${suffix++}`;
    candidate = `${base.slice(0, 30 - ending.length)}${ending}`;
  }
  return candidate;
}

export async function addEngineer(formData: FormData): Promise<ActionResult> {
  const actor = await requireUser("admin", "superadmin");
  const parsed = parseForm(
    z.object({
      name: z.string().trim().min(1, "Name is required.").max(120),
      email: z.string().trim().toLowerCase().email("Enter a valid email.").max(320),
    }),
    formData,
  );
  if (parsed.error || !parsed.data) return { error: parsed.error ?? "Invalid engineer." };

  const exists = await prisma.user.findFirst({
    where: { email: { equals: parsed.data.email, mode: "insensitive" } },
    select: { id: true },
  });
  if (exists) return { error: "Already on the roster." };

  const username = await uniqueUsername(usernameBase(parsed.data.name, parsed.data.email));

  try {
    await prisma.user.create({
      data: {
        id: randomUUID(),
        name: parsed.data.name,
        email: parsed.data.email,
        emailVerified: true,
        role: "user",
        username,
        displayUsername: username,
      },
    });
  } catch (error) {
    console.error("add engineer failed", error);
    return { error: "Could not add that engineer. The email may already be in use." };
  }

  await sendMail(
    parsed.data.email,
    "You've been added to Project Control",
    welcomeMail(parsed.data.name),
  );
  await logActivity(actor.name, `Added engineer ${parsed.data.name}`);
  revalidatePath("/", "layout");
  return { message: "Engineer added." };
}
