/**
 * Canonical public origin (no trailing slash).
 * Set VITE_SITE_URL when you have a stable production URL
 * (your future domain, or the Lovable publish URL).
 * Without it, absolute SEO links fall back to relative paths at SSR
 * and to window.location.origin in the browser.
 */
export function siteOrigin(): string {
  const fromEnv = (import.meta.env.VITE_SITE_URL as string | undefined)
    ?.trim()
    .replace(/\/$/, "");
  if (fromEnv) return fromEnv;
  if (typeof window !== "undefined" && window.location?.origin) {
    return window.location.origin;
  }
  return "";
}

/** Build an absolute URL when origin is known, otherwise a path. */
export function absoluteUrl(path = "/"): string {
  const origin = siteOrigin();
  const p = path.startsWith("/") ? path : `/${path}`;
  return origin ? `${origin}${p}` : p;
}
