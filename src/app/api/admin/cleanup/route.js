import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";
import { getCleanupOverview, resetStudentRooms, runQuotaCleanup } from "@/lib/supabase/cleanup";

export async function GET(request) {
  const gate = await requireStaffProfile("super_admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const admin = createAdminClient();
  const url = new URL(request.url);
  if (url.searchParams.get("export") === "tickets") {
    const { data: tickets, error } = await admin
      .from("tickets")
      .select(
        "id, title, description, category, floor, spot, status, upvote_count, reopen_count, admin_note, created_at, resolved_at, closed_at",
      )
      .order("created_at", { ascending: false })
      .limit(2000);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return new NextResponse(JSON.stringify(tickets ?? [], null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="jcb-niwas-tickets-${new Date().toISOString().slice(0, 10)}.json"`,
      },
    });
  }

  const overview = await getCleanupOverview(admin);
  return NextResponse.json({ overview });
}

export async function POST(request) {
  const gate = await requireStaffProfile("super_admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const mode = String(body?.mode ?? "recommended").trim().toLowerCase();

  const admin = createAdminClient();

  if (mode === "reset_student_rooms") {
    const resetCount = await resetStudentRooms(admin);
    const overview = await getCleanupOverview(admin);
    return NextResponse.json({
      ok: true,
      resetCount,
      cleaned: {
        prunedPhotos: 0,
        prunedDismissedReports: 0,
        purgedClosedTickets: 0,
        prunedAnnouncements: 0,
      },
      overview,
    });
  }

  const options =
    mode === "all_closed_photos"
      ? {
          prunePhotosDays: 0,
          pruneDismissedReportsDays: 7,
          purgeClosedTicketsDays: 90,
        }
      : undefined;

  const cleaned = await runQuotaCleanup(admin, options);
  const overview = await getCleanupOverview(admin);

  return NextResponse.json({ ok: true, cleaned, overview });
}
