import { Suspense } from "react";
import { redirect } from "next/navigation";
import { fetchActiveAnnouncements } from "@/app/api/announcements/route";
import { FeedPortal } from "@/components/feed-portal";
import { Loader } from "@/components/loader";
import { cleanDtuDisplayName } from "@/lib/dtu";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  attachViewerUpvoteState,
  getDailyTicketQuota,
  TICKET_SELECT,
} from "@/lib/supabase/tickets";
import { createClient } from "@/lib/supabase/server";
import { TICKET_TABS } from "@/lib/tickets";

export const metadata = {
  title: "Feed · JCB Niwas",
  description:
    "Live JCB Hostel issue feed: report room or washroom problems, upvote duplicates, and verify repairs.",
  robots: { index: false, follow: false },
};

async function FeedContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signup?next=/feed");
  }

  const admin = createAdminClient();
  const [{ data: profile }, ticketsRes, dailyQuota, announcementRes] =
    await Promise.all([
      supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
      supabase
        .from("tickets")
        .select(TICKET_SELECT, { count: "exact" })
        .in("status", TICKET_TABS.live)
        .order("created_at", { ascending: false })
        .range(0, 14),
      getDailyTicketQuota(supabase, user.id, user.email),
      fetchActiveAnnouncements(admin).catch(() => ({ announcements: [] })),
    ]);

  const rows = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];

  // Auto-clean any existing stored profile names that came from Google OAuth with roll prefixes
  const dirtyAuthors = new Map();
  for (const row of rows) {
    const rawName = row?.author?.full_name;
    if (!row?.author?.id || !rawName) continue;
    const cleaned = cleanDtuDisplayName(rawName);
    if (cleaned && cleaned !== rawName) {
      dirtyAuthors.set(row.author.id, cleaned);
    }
  }
  if (dirtyAuthors.size > 0) {
    await Promise.allSettled(
      Array.from(dirtyAuthors.entries()).map(([id, full_name]) =>
        admin.from("profiles").update({ full_name }).eq("id", id),
      ),
    );
  }

  const initialTickets = await attachViewerUpvoteState(supabase, user.id, rows);
  const total =
    typeof ticketsRes.count === "number"
      ? ticketsRes.count
      : initialTickets.length;

  return (
    <FeedPortal
      initialTickets={initialTickets}
      initialTotal={total}
      initialHasMore={initialTickets.length < total}
      viewerId={user.id}
      viewerRole={profile?.role ?? "student"}
      initialDailyQuota={dailyQuota}
      initialAnnouncements={announcementRes.announcements ?? []}
    />
  );
}

export default function FeedPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <Loader variant="section" label="Loading hostel feed..." />
        </div>
      }
    >
      <FeedContent />
    </Suspense>
  );
}
