export function offlineAllowed(production: boolean, hostname: string, framed: boolean, search: string, delegatedHost = "") {
  const host = hostname.toLowerCase();
  const platformDomain = /\.(lovable\.app|gpt-eng\.com|gptengineer\.run)$/.test(host);
  const label = host.split(".")[0] ?? "";
  const preview = platformDomain && (/^(?:id-preview|preview)(?:-[a-z0-9]+)?--.+$/.test(label) || /^project--.+-dev$/.test(label));
  const internal = ["lovableproject.com", "lovableproject-dev.com", "beta.lovable.dev"].some((domain) => host === domain || host.endsWith(`.${domain}`));
  return production && !framed && !preview && !internal && host !== delegatedHost && new URLSearchParams(search).get("sw") !== "off";
}

/** The only app-shell worker registrar. Called after hydration. */
export async function registerOfflineApp() {
  if (!("serviceWorker" in navigator)) return;
  const allowed = offlineAllowed(import.meta.env.PROD, window.location.hostname, window.self !== window.top, window.location.search);
  if (!allowed) {
    const registrations = await navigator.serviceWorker.getRegistrations();
    await Promise.all(registrations.filter((r) => [r.active, r.waiting, r.installing].some((w) => w && new URL(w.scriptURL).pathname === "/sw.js")).map((r) => r.unregister()));
    return;
  }
  const registration = await navigator.serviceWorker.register("/sw.js", { scope: "/" });
  await navigator.serviceWorker.ready;
  // Start's HTML is runtime-cached, not precached. Seed the current path and
  // home-screen start URL so a first install can reopen without a second visit.
  const cache = await caches.open(`workbox-runtime-${registration.scope}`);
  const paths = new Set(["/", window.location.pathname]);
  await Promise.allSettled([...paths].filter((path) => !path.startsWith("/~oauth") && !path.startsWith("/api/") && !path.startsWith("/_serverFn/")).map(async (path) => {
    if (!await cache.match(path)) await cache.add(path);
  }));
}