import { NextResponse } from "next/server";
import { fetchActiveAnnouncements } from "@/app/api/announcements/route";
import { createAdminClient } from "@/lib/supabase/admin";
import { fetchPendingReportsGrouped } from "@/lib/supabase/tickets";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns personalized in-app notifications for the current resident or staff:
 * - Residents: active announcements, resolved tickets awaiting confirmation,
 *   live staff notes, missing room number reminder, and dev note replies.
 * - Admins & Super Admins: reopened issues, new open issues awaiting response,
 *   >3-day stale unresolved issues, pending reported posts, and (Super Admin)
 *   new resident feature/bug notes.
 */
export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({
      signedIn: false,
      needsRoomNumber: false,
      announcements: [],
      resolvedTickets: [],
      notedTickets: [],
      featureUpdates: [],
      reopenedTickets: [],
      newOpenTickets: [],
      staleTickets: [],
      reportedTickets: [],
      newDevNotes: [],
    });
  }

  const admin = createAdminClient();

  const [
    profileRes,
    announcementRes,
    resolvedRes,
    notedRes,
    feedbackRes,
  ] = await Promise.all([
    admin
      .from("profiles")
      .select("role, room_no")
      .eq("id", user.id)
      .maybeSingle(),
    fetchActiveAnnouncements(admin).catch(() => ({
      tableReady: false,
      announcements: [],
    })),
    admin
      .from("tickets")
      .select("id, title, resolved_at, reopen_count")
      .eq("author_id", user.id)
      .eq("status", "resolved")
      .order("resolved_at", { ascending: false })
      .limit(5),
    admin
      .from("tickets")
      .select("id, title, admin_note, admin_note_at")
      .eq("author_id", user.id)
      .in("status", ["open", "reopened"])
      .not("admin_note", "is", null)
      .order("admin_note_at", { ascending: false })
      .limit(5),
    admin
      .from("feature_requests")
      .select("id, category, message, status, created_at")
      .eq("author_id", user.id)
      .in("status", ["planned", "done"])
      .order("created_at", { ascending: false })
      .limit(5),
  ]);

  const profile = profileRes.data;
  const role = profile?.role ?? "student";
  const isStaff = role === "admin" || role === "super_admin";
  const isSuperAdmin = role === "super_admin";

  const needsRoomNumber =
    Boolean(profile) &&
    role === "student" &&
    !String(profile.room_no ?? "").trim();

  let reopenedTickets = [];
  let newOpenTickets = [];
  let staleTickets = [];
  let reportedTickets = [];
  let newDevNotes = [];

  if (isStaff) {
    const now = Date.now();
    const last48h = new Date(now - 48 * 60 * 60 * 1000).toISOString();
    const older72h = new Date(now - 72 * 60 * 60 * 1000).toISOString();

    const [reopenRes, openRes, staleRes, reports, devNotesRes] =
      await Promise.all([
        admin
          .from("tickets")
          .select("id, title, floor, spot, reopen_count, updated_at")
          .eq("status", "reopened")
          .order("updated_at", { ascending: false })
          .limit(6),
        admin
          .from("tickets")
          .select("id, title, floor, spot, upvote_count, created_at")
          .eq("status", "open")
          .is("admin_note", null)
          .gte("created_at", last48h)
          .order("created_at", { ascending: false })
          .limit(6),
        admin
          .from("tickets")
          .select("id, title, floor, spot, upvote_count, created_at")
          .in("status", ["open", "reopened"])
          .lt("created_at", older72h)
          .order("created_at", { ascending: true })
          .limit(4),
        fetchPendingReportsGrouped().catch(() => []),
        isSuperAdmin
          ? admin
              .from("feature_requests")
              .select("id, category, message, created_at")
              .eq("status", "new")
              .order("created_at", { ascending: false })
              .limit(5)
          : Promise.resolve({ data: [], error: null }),
      ]);

    reopenedTickets = reopenRes.data ?? [];
    newOpenTickets = openRes.data ?? [];
    staleTickets = staleRes.data ?? [];
    reportedTickets = (Array.isArray(reports) ? reports : [])
      .slice(0, 6)
      .map((entry) => ({
        ticketId: entry.ticket.id,
        title: entry.ticket.title,
        count: entry.reports.length,
        latestReason: entry.reports[0]?.reason ?? "",
        latestAt: entry.reports[0]?.created_at ?? null,
      }));
    newDevNotes = devNotesRes.error ? [] : (devNotesRes.data ?? []);
  }

  return NextResponse.json({
    signedIn: true,
    role,
    needsRoomNumber,
    announcements: announcementRes.announcements ?? [],
    resolvedTickets: resolvedRes.data ?? [],
    notedTickets: notedRes.data ?? [],
    featureUpdates: feedbackRes.error ? [] : (feedbackRes.data ?? []),
    reopenedTickets,
    newOpenTickets,
    staleTickets,
    reportedTickets,
    newDevNotes,
  });
}
