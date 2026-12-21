import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { forwardEvent } from "./forward-event";

function respondWith(status: number) {
  const fetch = vi.fn(async () => new Response("ok", { status }));
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

function event(body: string, headers: Record<string, string> = {}) {
  return new Request("https://luuk.network/api/event", {
    method: "POST",
    headers: { Cookie: "locale=nl", ...headers },
    body,
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("forwardEvent", () => {
  test("sends the event to Plausible as the visitor, without their cookies", async () => {
    const fetch = respondWith(202);
    const body = JSON.stringify({
      n: "pageview",
      u: "https://luuk.network/nl/",
      d: "luuk.network",
    });

    const response = await forwardEvent(event(body, { "User-Agent": "Firefox" }), "203.0.113.7");

    const [url, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    const headers = new Headers(init.headers);
    expect(url).toBe("https://plausible.io/api/event");
    expect(init.body).toBe(body);
    expect(headers.get("User-Agent")).toBe("Firefox");
    expect(headers.get("X-Forwarded-For")).toBe("203.0.113.7");
    expect(headers.has("Cookie")).toBe(false);
    expect(response.status).toBe(202);
  });

  test("leaves out the visitor's address when the host does not know it", async () => {
    const fetch = respondWith(202);

    await forwardEvent(event("{}"), undefined);

    const [, init] = fetch.mock.calls[0] as unknown as [string, RequestInit];
    expect(new Headers(init.headers).has("X-Forwarded-For")).toBe(false);
  });

  test("refuses a body far larger than any event, without calling Plausible", async () => {
    const fetch = respondWith(202);

    const response = await forwardEvent(event("x".repeat(10_000)), "203.0.113.7");

    expect(response.status).toBe(413);
    expect(fetch).not.toHaveBeenCalled();
  });
});
