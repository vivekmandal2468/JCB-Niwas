import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";
import { fetchPendingReportsGrouped } from "@/lib/supabase/tickets";
import { isValidUuid, TICKET_PHOTO_BUCKET } from "@/lib/tickets";

export async function GET() {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const items = await fetchPendingReportsGrouped();
  return NextResponse.json({ items });
}

export async function PATCH(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const ticketId = String(body?.ticketId ?? "").trim();
  const action = String(body?.action ?? "").trim().toLowerCase();

  if (!isValidUuid(ticketId)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  const admin = createAdminClient();

  if (action === "dismiss") {
    const { error } = await admin
      .from("ticket_reports")
      .update({
        status: "dismissed",
        dismissed_by: gate.user.id,
        dismissed_at: new Date().toISOString(),
      })
      .eq("ticket_id", ticketId)
      .eq("status", "pending");

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ dismissed: true, ticketId });
  }

  if (action === "delete_ticket") {
    if (gate.profile.role !== "super_admin") {
      return NextResponse.json(
        { error: "Only Super Admin can delete reported posts." },
        { status: 403 },
      );
    }

    const { data: ticket } = await admin
      .from("tickets")
      .select("photo_path")
      .eq("id", ticketId)
      .maybeSingle();

    const { error } = await admin.from("tickets").delete().eq("id", ticketId);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (ticket?.photo_path) {
      await admin.storage
        .from(TICKET_PHOTO_BUCKET)
        .remove([ticket.photo_path])
        .catch(() => {});
    }

    return NextResponse.json({ deleted: true, ticketId });
  }

  return NextResponse.json({ error: "Invalid report action." }, { status: 400 });
}
