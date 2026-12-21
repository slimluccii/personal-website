import { afterEach, describe, expect, test, vi } from "vite-plus/test";
import { id as siteId } from "~/generated/site.json";
import { localizeAssetUrls, proxyAsset } from "./assets";

const asset = `https://www.datocms-assets.com/${siteId}/1797455885-seal.svg`;

function respondWith(response: Response) {
  const fetch = vi.fn(async () => response);
  vi.stubGlobal("fetch", fetch);
  return fetch;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("localizeAssetUrls", () => {
  test("points every asset URL at the proxy, inside srcsets too", () => {
    const image = {
      src: `${asset}?w=600`,
      srcSet: `${asset}?w=300 300w, ${asset}?w=600 600w`,
      base64: "data:image/jpeg;base64,abc",
    };

    expect(localizeAssetUrls(image)).toEqual({
      src: `/img/${siteId}/1797455885-seal.svg?w=600`,
      srcSet: `/img/${siteId}/1797455885-seal.svg?w=300 300w, /img/${siteId}/1797455885-seal.svg?w=600 600w`,
      base64: "data:image/jpeg;base64,abc",
    });
  });
});

describe("proxyAsset", () => {
  test("fetches the asset with its parameters, letting the URL and not the visitor pick the format", async () => {
    const fetch = respondWith(
      new Response("avif", {
        headers: { "Content-Type": "image/avif", "Cache-Control": "public, max-age=31536000" },
      }),
    );
    const request = new Request(`https://luuk.network/img/${siteId}/seal.svg?auto=format&w=16`, {
      headers: { Accept: "image/avif,*/*", Cookie: "locale=nl" },
    });

    const response = await proxyAsset(request, `${siteId}/seal.svg`);

    const [url, init] = fetch.mock.calls[0] as unknown as [URL, RequestInit];
    expect(url.href).toBe(`https://www.datocms-assets.com/${siteId}/seal.svg?auto=format&w=16`);
    expect(new Headers(init.headers).get("Accept")).toBe("*/*");
    expect(new Headers(init.headers).has("Cookie")).toBe(false);
    expect(response.headers.get("Content-Type")).toBe("image/avif");
    expect(await response.text()).toBe("avif");
  });

  test("lets browsers and the edge cache the asset, since its URL decides its format", async () => {
    respondWith(
      new Response("avif", {
        headers: { "Content-Type": "image/avif", "Cache-Control": "public, max-age=31536000" },
      }),
    );

    const response = await proxyAsset(
      new Request(`https://luuk.network/img/${siteId}/seal.svg`),
      `${siteId}/seal.svg`,
    );

    expect(response.headers.get("Cache-Control")).toBe(
      "public, max-age=31536000, s-maxage=31536000, immutable",
    );
    // Oester sends any response that varies on more than its encoding as no-store.
    expect(response.headers.has("Vary")).toBe(false);
  });

  test("does not cache a failed fetch", async () => {
    respondWith(new Response(null, { status: 502 }));

    const response = await proxyAsset(
      new Request(`https://luuk.network/img/${siteId}/seal.svg`),
      `${siteId}/seal.svg`,
    );

    expect(response.status).toBe(502);
    expect(response.headers.get("Cache-Control")).toBe("no-store");
  });

  test("keeps a served SVG from running scripts on this origin", async () => {
    respondWith(new Response("<svg/>", { headers: { "Content-Type": "image/svg+xml" } }));

    const response = await proxyAsset(
      new Request(`https://luuk.network/img/${siteId}/seal.svg`),
      `${siteId}/seal.svg`,
    );

    expect(response.headers.get("Content-Security-Policy")).toContain("sandbox");
    expect(response.headers.get("X-Content-Type-Options")).toBe("nosniff");
  });

  test.each([["1/someone-else.png"], [`${siteId}/../1/someone-else.png`]])(
    "refuses %s, which is not one of this site's assets",
    async (path) => {
      const fetch = respondWith(new Response("png"));

      const response = await proxyAsset(new Request(`https://luuk.network/img/${path}`), path);

      expect(response.status).toBe(404);
      expect(fetch).not.toHaveBeenCalled();
    },
  );
});
