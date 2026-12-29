/** Fixed public origin: never derive canonical URLs from a preview host. */
export function siteOrigin(): string {
  return "https://monstockapp.com";
}

export function absoluteUrl(path = "/"): string {
  const p = path.startsWith("/") ? path : `/${path}`;
  return `${siteOrigin()}${p}`;
}
