export default function manifest() {
  return {
    name: "JCB Niwas · Sir J.C. Bose Hostel Portal",
    short_name: "JCB Niwas",
    description:
      "Sir J.C. Bose Hostel (DTU) live complaint feed, verified repairs, official announcements, and hostel directory.",
    start_url: "/",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#B8B8FF",
    icons: [
      {
        src: "/icon-light.svg",
        sizes: "any",
        type: "image/svg+xml",
        purpose: "any",
      },
      {
        src: "/JCB_Niwas_Logo.svg",
        sizes: "any",
        type: "image/svg+xml",
      },
    ],
  };
}
