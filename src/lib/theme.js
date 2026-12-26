export const THEME_HEADER_COLOR_LIGHT = "#B8B8FF";
export const THEME_HEADER_COLOR_DARK = "#1D1B29";

/**
 * Syncs the dynamic theme favicon and browser header theme-color meta tag(s)
 * whenever the active Light / Dark mode changes.
 */
export function syncBrowserChrome(dark) {
  if (typeof document === "undefined") return;

  let link = document.getElementById("jcb-favicon");
  if (!link) {
    link = document.createElement("link");
    link.id = "jcb-favicon";
    link.rel = "icon";
    link.type = "image/svg+xml";
    document.head.appendChild(link);
  }
  link.setAttribute("href", dark ? "/icon-dark.svg" : "/icon-light.svg");

  const color = dark ? THEME_HEADER_COLOR_DARK : THEME_HEADER_COLOR_LIGHT;
  const metas = document.querySelectorAll('meta[name="theme-color"]');
  if (metas.length === 0) {
    const meta = document.createElement("meta");
    meta.name = "theme-color";
    meta.content = color;
    document.head.appendChild(meta);
  } else {
    metas.forEach((meta) => meta.setAttribute("content", color));
  }
}
