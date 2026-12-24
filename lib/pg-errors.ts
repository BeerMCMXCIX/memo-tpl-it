export function hasPgErrorCode(error: unknown, code: string): boolean {
  let current: unknown = error;

  // Drizzle อาจห่อ PostgreSQL error ไว้ใน cause
  for (let depth = 0; depth < 5; depth += 1) {
    if (typeof current !== "object" || current === null) return false;

    if ("code" in current && current.code === code) return true;

    current = "cause" in current ? current.cause : undefined;
  }

  return false;
}

export const isUniqueViolation = (error: unknown) =>
  hasPgErrorCode(error, "23505");

export const isForeignKeyViolation = (error: unknown) =>
  hasPgErrorCode(error, "23503");
