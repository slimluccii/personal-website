import { id as siteId, imgix_host } from "~/generated/site.json";

const ASSET_ORIGIN = `https://${imgix_host}`;
/** Where this site serves DatoCMS assets, so the browser only talks to this site. */
const ASSET_PATH = "/img";

const FORWARDED_HEADERS = ["Content-Type", "ETag", "Last-Modified"];

/**
 * The URL alone decides what comes back (see `UPSTREAM_ACCEPT`), so browsers and Oester's edge
 * may both keep a copy. A response that varied on Accept would be sent as no-store by Oester.
 */
const CACHE_CONTROL = "public, max-age=31536000, s-maxage=31536000, immutable";

/**
 * DatoCMS picks AVIF or WebP from the Accept header even when the URL names a format with `fm`.
 * Asking for anything makes it follow `fm`, so the visitor's own Accept header is never passed on.
 */
const UPSTREAM_ACCEPT = "*/*";

/** Points every DatoCMS asset URL in a query result at this site's asset proxy. */
export function localizeAssetUrls<T>(data: T): T {
  return JSON.parse(JSON.stringify(data).replaceAll(`${ASSET_ORIGIN}/`, `${ASSET_PATH}/`)) as T;
}

/**
 * Fetches a DatoCMS asset of this site on the visitor's behalf. Only this site's own assets are
 * served, so the proxy cannot be used to reach anyone else's files under this domain.
 */
export async function proxyAsset(request: Request, path: string) {
  if (!path.startsWith(`${siteId}/`) || path.split("/").includes("..")) {
    return new Response(null, { status: 404 });
  }

  const upstream = new URL(`/${path}`, ASSET_ORIGIN);
  upstream.search = new URL(request.url).search;

  const response = await fetch(upstream, { headers: { Accept: UPSTREAM_ACCEPT } });

  const headers = new Headers({
    "Cache-Control": response.ok ? CACHE_CONTROL : "no-store",
    "X-Content-Type-Options": "nosniff",
    // An uploaded SVG is served from this origin, so it must not be able to run scripts here.
    "Content-Security-Policy": "default-src 'none'; style-src 'unsafe-inline'; sandbox",
  });
  for (const name of FORWARDED_HEADERS) {
    const value = response.headers.get(name);
    if (value) headers.set(name, value);
  }

  return new Response(response.body, { status: response.status, headers });
}
