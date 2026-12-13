export const SITE_NAME = "JCB Niwas";
export const SITE_TITLE = "JCB Niwas — Sir J.C. Bose Hostel, DTU";
export const SITE_DESCRIPTION =
  "Official portal for Sir Jagdish Chandra Bose (JCB) Hostel, DTU. View hostel directory, student council, maintenance helplines, and resident tools.";

export const OG_IMAGE = {
  url: "/link-preview.jpeg",
  width: 1200,
  height: 675,
  alt: "JCB Niwas — Smart Hostel Living, Sir J.C. Bose Hostel, DTU",
};

/**
 * Resolves the canonical public origin for metadataBase, sitemap, and robots.
 * Set NEXT_PUBLIC_SITE_URL in Cloudflare build/runtime env vars when live.
 */
export function getSiteUrl() {
  const raw =
    process.env.NEXT_PUBLIC_SITE_URL ||
    process.env.SITE_URL ||
    (process.env.CF_PAGES_URL ? `https://${process.env.CF_PAGES_URL}` : "");

  if (raw) {
    const trimmed = raw.trim().replace(/\/+$/, "");
    return trimmed.startsWith("http") ? trimmed : `https://${trimmed}`;
  }

  return "http://localhost:3000";
}
