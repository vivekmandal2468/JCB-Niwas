import { NextResponse } from "next/server";
import { fetchActiveAnnouncements } from "@/app/api/announcements/route";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

/**
 * Returns personalized in-app notifications for the current resident:
 * active announcements, resolved tickets awaiting confirmation, live staff notes,
 * missing room number reminder, and developer updates on submitted feature requests.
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
  const needsRoomNumber =
    Boolean(profile) &&
    profile.role === "student" &&
    !String(profile.room_no ?? "").trim();

  return NextResponse.json({
    signedIn: true,
    role: profile?.role ?? "student",
    needsRoomNumber,
    announcements: announcementRes.announcements ?? [],
    resolvedTickets: resolvedRes.data ?? [],
    notedTickets: notedRes.data ?? [],
    featureUpdates: feedbackRes.error ? [] : (feedbackRes.data ?? []),
  });
}
