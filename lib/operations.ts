import "server-only";
import { randomUUID } from "node:crypto";

// Keep the error payload, stack, SQL parameters and user input out of operational logs.
export function logFailure(
  event: string,
  error: unknown,
  requestId: string = randomUUID(),
) {
  const cause = error instanceof Error ? (error.cause ?? error) : error;
  const code =
    cause && typeof cause === "object" && "code" in cause ? cause.code : null;
  const safeCode =
    typeof code === "string" && /^[A-Z0-9_]{2,24}$/.test(code)
      ? code
      : undefined;
  const status =
    error && typeof error === "object" && "status" in error
      ? error.status
      : null;
  console.error(
    JSON.stringify({
      time: new Date().toISOString(),
      level: "error",
      event,
      requestId,
      code: safeCode,
      status: typeof status === "number" ? status : undefined,
    }),
  );
  return requestId;
}
