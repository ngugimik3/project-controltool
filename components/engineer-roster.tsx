import { SubmitForm } from "@/components/forms";
import { addEngineer } from "@/lib/actions/engineers";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function EngineerRoster() {
  await requireUser("admin", "superadmin");
  const engineers = await prisma.user.findMany({
    where: { role: "user" },
    orderBy: { name: "asc" },
    select: { id: true, name: true, email: true, active: true },
  });

  return (
    <div className="card">
      <div className="ct">Engineers</div>
      {engineers.length ? (
        <div className="visit-list">
          {engineers.map((engineer) => (
            <div key={engineer.id} className="visit-row">
              <div>
                <strong>{engineer.name}</strong>
                <div className="sub">{engineer.email}</div>
              </div>
              <span className={`badge ${engineer.active ? "bg" : "br"}`}>
                {engineer.active ? "Active" : "Deactivated"}
              </span>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty">No engineers yet.</div>
      )}

      <SubmitForm
        action={addEngineer}
        submitLabel="Add engineer"
        resetOnSuccess
        className="f"
        buttonClassName="btn btp"
      >
        <input name="name" placeholder="Full name" required />
        <input name="email" type="email" placeholder="Work email" required />
      </SubmitForm>
    </div>
  );
}
