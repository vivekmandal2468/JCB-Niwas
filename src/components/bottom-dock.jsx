"use client";

import { usePathname, useRouter } from "next/navigation";
import { TabBar } from "@/components/tab-bar";
import { playCue } from "@/lib/sound";

const DOCK_TABS = [
  { id: "home", label: "Home", icon: "home", href: "/" },
  { id: "feed", label: "Feed", icon: "explore", href: "/feed" },
  { id: "profile", label: "Profile", icon: "profile", href: "/profile" },
];

function getActiveTab(pathname) {
  if (pathname.startsWith("/feed")) return "feed";
  if (pathname.startsWith("/profile")) return "profile";
  if (pathname === "/") return "home";
  return "";
}

export function BottomDock() {
  const pathname = usePathname();
  const router = useRouter();
  const active = getActiveTab(pathname);

  function handleChange(id) {
    const target = DOCK_TABS.find((t) => t.id === id);
    if (target) {
      if (id !== active) {
        const fromIdx = DOCK_TABS.findIndex((t) => t.id === active);
        const toIdx = DOCK_TABS.findIndex((t) => t.id === id);
        playCue("select", {
          emphasis: "subtle",
          direction: fromIdx >= 0 && toIdx < fromIdx ? "back" : "forward",
        });
      }
      router.push(target.href);
    }
  }

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center bg-gradient-to-t from-white/90 via-white/45 to-transparent px-4 pt-6 pb-5 dark:from-black/90 dark:via-black/50">
      <div className="pointer-events-auto">
        <TabBar
          tabs={DOCK_TABS}
          variant="pill"
          value={active}
          onChange={handleChange}
          className="w-auto min-w-[260px] ring-1 ring-[#161513]/[0.08] backdrop-blur-md dark:ring-white/[0.12]"
        />
      </div>
    </div>
  );
}
