import type { APIRoute } from "astro";
import { forwardEvent } from "~/analytics/forward-event";

export const prerender = false;

export const POST = ((context) => {
  let clientAddress: string | undefined;
  try {
    clientAddress = context.clientAddress;
  } catch {
    // Astro throws when the host does not pass the visitor's address on.
  }
  return forwardEvent(context.request, clientAddress);
}) satisfies APIRoute;
