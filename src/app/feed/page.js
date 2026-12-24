import { Suspense } from "react";
import { redirect } from "next/navigation";
import { FeedPortal } from "@/components/feed-portal";
import { Loader } from "@/components/loader";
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

  const [{ data: profile }, ticketsRes, dailyQuota] = await Promise.all([
    supabase.from("profiles").select("role").eq("id", user.id).maybeSingle(),
    supabase
      .from("tickets")
      .select(TICKET_SELECT, { count: "exact" })
      .in("status", TICKET_TABS.live)
      .order("created_at", { ascending: false })
      .range(0, 14),
    getDailyTicketQuota(supabase, user.id),
  ]);

  const rows = Array.isArray(ticketsRes.data) ? ticketsRes.data : [];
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
