import type { MemoDocument, PublicUser, UserRole } from "@/db/schema";

type DocumentAccess = Pick<
  MemoDocument,
  "createdById" | "status" | "deletedAt"
>;

export function canManageMemos(role: UserRole) {
  return role === "ADMIN" || role === "IT";
}

export function canViewMemo(actor: PublicUser, memo: DocumentAccess) {
  return (
    actor.isActive && canManageMemos(actor.role) && memo.deletedAt === null
  );
}

function canModify(actor: PublicUser, memo: DocumentAccess) {
  return (
    canViewMemo(actor, memo) &&
    (actor.role === "ADMIN" || actor.id === memo.createdById)
  );
}

export function canEditMemo(actor: PublicUser, memo: DocumentAccess) {
  return (
    (memo.status === "DRAFT" || memo.status === "ISSUED") &&
    canModify(actor, memo)
  );
}

export function canCancelMemo(actor: PublicUser, memo: DocumentAccess) {
  return memo.status === "ISSUED" && canModify(actor, memo);
}

export function canDeleteMemo(actor: PublicUser, memo: DocumentAccess) {
  return (
    actor.role === "ADMIN" &&
    memo.status !== "ISSUED" &&
    canViewMemo(actor, memo)
  );
}

export const canCreateMemo = canManageMemos;
export const canManageMemoSigners = canManageMemos;
export function canIssueMemo(actor: PublicUser, memo: DocumentAccess) {
  return memo.status === "DRAFT" && canModify(actor, memo);
}
export const canPrintMemo = canViewMemo;

export function canAccessMemoImage(
  actor: PublicUser,
  uploaderId: number,
  accessibleDocument: boolean,
) {
  return (
    actor.isActive &&
    canManageMemos(actor.role) &&
    (actor.role === "ADMIN" || actor.id === uploaderId || accessibleDocument)
  );
}
