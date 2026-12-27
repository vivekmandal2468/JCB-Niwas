import { Suspense } from "react";
import { Inter, JetBrains_Mono, Caveat } from "next/font/google";
import { BottomDock } from "@/components/bottom-dock";
import { CopyGuard } from "@/components/copy-guard";
import { HostelAlertsLayer } from "@/components/hostel-alerts-layer";
import { SidePixelBackdrop } from "@/components/side-pixel-backdrop";
import { SmoothScroll } from "@/components/smooth-scroll";
import { SoundProvider } from "@/components/sound-provider";
import {
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  getSiteUrl,
} from "@/lib/site";
import {
  THEME_HEADER_COLOR_DARK,
  THEME_HEADER_COLOR_LIGHT,
} from "@/lib/theme";
import "./globals.css";

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
});

const jetbrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

const caveat = Caveat({
  variable: "--font-caveat",
  subsets: ["latin"],
});

export const viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: THEME_HEADER_COLOR_LIGHT },
    { media: "(prefers-color-scheme: dark)", color: THEME_HEADER_COLOR_DARK },
  ],
};

export const metadata = {
  metadataBase: new URL(getSiteUrl()),
  applicationName: SITE_NAME,
  title: SITE_TITLE,
  description: SITE_DESCRIPTION,
  keywords: [
    "JCB Niwas",
    "JCB Hostel DTU",
    "Sir Jagdish Chandra Bose Hostel",
    "DTU Hostel",
    "Delhi Technological University Hostel",
    "JCB Hostel Directory",
    "JCB Hostel Student Council",
    "DTU Maintenance Contacts",
  ],
  authors: [{ name: "JCB Niwas" }],
  creator: "JCB Niwas",
  publisher: "Sir Jagdish Chandra Bose Hostel, DTU",
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  openGraph: {
    type: "website",
    locale: "en_IN",
    url: "/",
    siteName: SITE_NAME,
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
  icons: {
    icon: [
      {
        url: "/icon-light.svg",
        media: "(prefers-color-scheme: light)",
        type: "image/svg+xml",
      },
      {
        url: "/icon-dark.svg",
        media: "(prefers-color-scheme: dark)",
        type: "image/svg+xml",
      },
    ],
  },
};

const THEME_INIT_SCRIPT = `
(function() {
  try {
    var saved = localStorage.getItem('jcb-theme');
    var dark = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches;
    if (dark) document.documentElement.classList.add('dark');
    var link = document.getElementById('jcb-favicon');
    if (!link) {
      link = document.createElement('link');
      link.id = 'jcb-favicon';
      link.rel = 'icon';
      link.type = 'image/svg+xml';
      document.head.appendChild(link);
    }
    link.href = dark ? '/icon-dark.svg' : '/icon-light.svg';
    var tc = dark ? '${THEME_HEADER_COLOR_DARK}' : '${THEME_HEADER_COLOR_LIGHT}';
    var metas = document.querySelectorAll('meta[name="theme-color"]');
    if (metas.length === 0) {
      var m = document.createElement('meta');
      m.name = 'theme-color';
      m.content = tc;
      document.head.appendChild(m);
    } else {
      for (var i = 0; i < metas.length; i++) {
        metas[i].setAttribute('content', tc);
      }
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${inter.variable} ${jetbrainsMono.variable} ${caveat.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body className="min-h-full flex flex-col bg-white text-[#161513] transition-colors duration-200 dark:bg-black dark:text-[#A1A1A1]">
        <SmoothScroll />
        <SoundProvider />
        <CopyGuard />
        <HostelAlertsLayer />
        <SidePixelBackdrop />
        <div className="mx-auto flex w-full max-w-[680px] flex-1 flex-col">
          {children}
        </div>
        <Suspense fallback={null}>
          <BottomDock />
        </Suspense>
      </body>
    </html>
  );
}
