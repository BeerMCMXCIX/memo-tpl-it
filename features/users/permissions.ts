import type { PublicUser, UserRole } from "@/db/schema";

export function canManageUsers(role: UserRole) {
  return role === "ADMIN";
}

export function canChangePassword(actor: PublicUser, targetId: number) {
  return actor.id === targetId || canManageUsers(actor.role);
}
