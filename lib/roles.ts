export type Role = "superadmin" | "admin" | "user";

export const ROLES: Role[] = ["superadmin", "admin", "user"];

export const ROLE_LABEL: Record<Role, string> = {
  superadmin: "Super Admin",
  admin: "Admin",
  user: "Engineer",
};

export function normalizeRole(value: unknown): Role {
  if (value === "superadmin" || value === "admin") return value;
  if (value === "engineer") return "user";
  return "user";
}

export const isAdminRole = (role: Role) => role === "admin" || role === "superadmin";
export const isEngineerRole = (role: Role) => role === "user";

/** Same idea as the legacy can('admin','superadmin'). */
export function can(role: Role, ...allowed: Role[]): boolean {
  return allowed.includes(role);
}
