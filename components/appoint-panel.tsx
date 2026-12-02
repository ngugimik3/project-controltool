import { ConfirmButton, SubmitForm } from "@/components/forms";
import { appointEngineer, removeEngineer } from "@/lib/actions/appoint";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function AppointPanel({ projectId }: { projectId: string }) {
  await requireUser("admin", "superadmin");
  const [members, engineers] = await Promise.all([
    prisma.projectMember.findMany({ where: { projectId } }),
    prisma.user.findMany({
      where: { role: "user", active: true },
      orderBy: { name: "asc" },
      select: { id: true, name: true, email: true },
    }),
  ]);
  const ids = new Set(members.map((m) => m.userId));
  const assigned = engineers.filter((e) => ids.has(e.id));
  const available = engineers.filter((e) => !ids.has(e.id));

  return (
    <div className="card">
      <div className="ct">Engineers</div>
      {assigned.length ? (
        <div className="visit-list">
          {assigned.map((e) => (
            <div key={e.id} className="visit-row">
              <div>
                <strong>{e.name}</strong>
                <div className="sub">{e.email}</div>
              </div>
              <ConfirmButton
                action={removeEngineer}
                fields={{ projectId, userId: e.id }}
                label="Remove"
                confirm={`Remove ${e.name}?`}
                className="btn btd"
              />
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">None appointed.</div>
      )}

      {available.length ? (
        <SubmitForm
          action={appointEngineer}
          submitLabel="Appoint"
          resetOnSuccess
          className="f"
          buttonClassName="btn bts"
        >
          <input type="hidden" name="projectId" value={projectId} />
          <label>
            <span className="kl">Engineer</span>
            <select name="userId" required defaultValue="">
              <option value="" disabled>Select…</option>
              {available.map((e) => (
                <option key={e.id} value={e.id}>{e.name}</option>
              ))}
            </select>
          </label>
        </SubmitForm>
      ) : null}
    </div>
  );
}
