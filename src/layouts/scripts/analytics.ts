import { init } from "@plausible-analytics/tracker";

// Events go to this site's own endpoint, which forwards them to Plausible.
init({ domain: "luuk.network", endpoint: "/api/event" });
