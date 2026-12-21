const PLAUSIBLE_EVENT_URL = "https://plausible.io/api/event";
const MAX_BODY_BYTES = 8192;

/**
 * Forwards a tracker event to Plausible, so the browser only talks to this site.
 * Plausible counts unique visitors by IP and user agent, so both are passed on as the visitor's.
 */
export async function forwardEvent(request: Request, clientAddress: string | undefined) {
  const body = await request.text();
  if (new TextEncoder().encode(body).byteLength > MAX_BODY_BYTES) {
    return new Response(null, { status: 413 });
  }

  const headers = new Headers({ "Content-Type": "application/json" });
  const userAgent = request.headers.get("User-Agent");
  if (userAgent) headers.set("User-Agent", userAgent);
  if (clientAddress) headers.set("X-Forwarded-For", clientAddress);

  const response = await fetch(PLAUSIBLE_EVENT_URL, { method: "POST", headers, body });

  return new Response(response.body, {
    status: response.status,
    headers: { "Content-Type": response.headers.get("Content-Type") ?? "text/plain" },
  });
}
