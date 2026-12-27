export const SITE_NAME = "JCB Niwas";
export const SITE_TITLE = "JCB Niwas — JCB Hostel DTU Portal & Directory";
export const SITE_DESCRIPTION =
  "Student-built portal for Sir Jagdish Chandra Bose (JCB) Hostel, Delhi Technological University (DTU). Browse the JCB Hostel DTU directory, student council, maintenance helplines, and resident tools.";
export const PERMANENT_SITE_URL = "https://jcb-niwas.jcb-dtu.workers.dev";

export const OG_IMAGE = {
  url: "/link-preview.jpeg",
  width: 1200,
  height: 675,
  alt: "JCB Niwas — Smart Hostel Living, Sir J.C. Bose Hostel, DTU",
};

/**
 * Resolves the canonical public origin for metadataBase, sitemap, robots, and sharing.
 * Defaults to the permanent free Workers URL so links never break if a custom domain expires.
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

  return PERMANENT_SITE_URL;
}
