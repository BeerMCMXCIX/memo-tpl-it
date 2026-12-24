// Reports are untrusted and can contain private URLs. Never persist their bodies.
let lastWarning = 0;

export async function POST(request: Request) {
  if (request.headers.get("content-type")?.split(";")[0] !== "application/csp-report")
    return new Response(null, { status: 415 });
  await request.body?.cancel().catch(() => undefined);
  const now = Date.now();
  if (now - lastWarning >= 60_000) {
    lastWarning = now;
    console.warn(JSON.stringify({
      time: new Date(now).toISOString(), level: "warn", event: "csp.report.received",
    }));
  }
  return new Response(null, { status: 204 });
}
