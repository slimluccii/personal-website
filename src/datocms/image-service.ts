import type { ExternalImageService, ImageTransform } from "astro";
import { baseService } from "astro/assets";

/**
 * Turns Astro's image options into DatoCMS (imgix) parameters on an asset URL. DatoCMS does the
 * work; this only builds URLs, so it runs the same on prerendered and on-demand pages.
 *
 * Every URL names its format with `fm`, so the URL alone decides what comes back and the
 * response can be cached for everyone.
 */
export function imageUrl({ src, width, height, format, quality, fit }: ImageTransform) {
  const url = new URL(typeof src === "string" ? src : src.src, "http://placeholder");
  const params = url.searchParams;

  if (width) params.set("w", String(width));
  if (height) params.set("h", String(height));
  if (width && height) params.set("fit", fit === "contain" ? "fill" : "crop");
  if (format) params.set("fm", format === "jpeg" ? "jpg" : format);
  if (quality) params.set("q", String(quality));

  return `${url.pathname}${url.search}`;
}

const service: ExternalImageService = {
  validateOptions: baseService.validateOptions,
  getSrcSet: baseService.getSrcSet,
  getHTMLAttributes: baseService.getHTMLAttributes,
  getURL: imageUrl,
};

export default service;
