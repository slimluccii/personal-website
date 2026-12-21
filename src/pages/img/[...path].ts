import type { APIRoute } from "astro";
import { proxyAsset } from "~/datocms/assets";

export const prerender = false;

export const GET = (({ request, params }) =>
  proxyAsset(request, params.path ?? "")) satisfies APIRoute;
