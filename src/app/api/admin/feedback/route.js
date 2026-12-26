import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";
import { isValidUuid } from "@/lib/tickets";

const ALLOWED_STATUSES = new Set(["new", "planned", "done"]);

function isMissingTableError(error) {
  const msg = String(error?.message ?? "").toLowerCase();
  return (
    error?.code === "42P01" ||
    msg.includes("feature_requests") ||
    msg.includes("schema cache")
  );
}

export async function GET() {
  const gate = await requireStaffProfile("super_admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feature_requests")
    .select(
      `
      id,
      category,
      message,
      status,
      created_at,
      author:profiles!feature_requests_author_id_fkey(id, full_name, email, roll_no, room_no)
    `,
    )
    .order("created_at", { ascending: false })
    .limit(100);

  if (error) {
    if (isMissingTableError(error)) {
      return NextResponse.json({
        tableReady: false,
        tableError: error.message,
        items: [],
      });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tableReady: true, items: data ?? [] });
}

export async function PATCH(request) {
  const gate = await requireStaffProfile("super_admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const id = String(body?.id ?? "").trim();
  const status = String(body?.status ?? "").trim().toLowerCase();

  if (!isValidUuid(id) || !ALLOWED_STATUSES.has(status)) {
    return NextResponse.json(
      { error: "Valid feedback id and status are required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("feature_requests")
    .update({ status })
    .eq("id", id)
    .select("id, status")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ updated: true, item: data });
}

export async function DELETE(request) {
  const gate = await requireStaffProfile("super_admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const id = String(body?.id ?? "").trim();

  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid feedback id." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("feature_requests")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
