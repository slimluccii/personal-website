import { id as siteId, imgix_host } from "~/generated/site.json";

const ASSET_ORIGIN = `https://${imgix_host}`;
/** Where this site serves DatoCMS assets, so the browser only talks to this site. */
const ASSET_PATH = "/img";

const FORWARDED_HEADERS = ["Content-Type", "ETag", "Last-Modified"];

/**
 * DatoCMS picks the format from the Accept header, so a cached copy is only right for the browser
 * that asked. Oester refuses to cache a response that varies on Accept and sends it as no-store, so
 * the copy is kept private to the browser instead, which always sends the same Accept header.
 */
const CACHE_CONTROL = "private, max-age=31536000, immutable";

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

  const accept = request.headers.get("Accept");
  const response = await fetch(upstream, { headers: accept ? { Accept: accept } : {} });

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
