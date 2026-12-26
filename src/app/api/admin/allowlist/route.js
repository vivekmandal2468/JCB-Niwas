import { NextResponse } from "next/server";
import { normalizeEmail } from "@/lib/dtu";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";

export async function POST(request) {
  const gate = await requireStaffProfile("super_admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);

  if (!email || !email.includes("@")) {
    return NextResponse.json(
      { error: "Enter a valid email address." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data: existingAllow } = await admin
    .from("admin_allowlist")
    .select("email, role")
    .eq("email", email)
    .maybeSingle();

  if (existingAllow?.role === "super_admin") {
    return NextResponse.json(
      { error: "Super Admin allowlist entries cannot be modified here." },
      { status: 403 },
    );
  }

  const { data: entry, error } = await admin
    .from("admin_allowlist")
    .upsert({ email, role: "admin" }, { onConflict: "email" })
    .select("email, role")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // If this email already exists in profiles (non-super_admin), elevate immediately
  const { data: existingProfile } = await admin
    .from("profiles")
    .select("id, role")
    .ilike("email", email)
    .maybeSingle();

  let updatedResident = null;
  if (existingProfile && existingProfile.role === "student") {
    const { data: promoted, error: promoteError } = await admin
      .from("profiles")
      .update({ role: "admin" })
      .eq("id", existingProfile.id)
      .select(
        "id, email, full_name, roll_no, branch, room_no, phone, avatar_url, role, created_at",
      )
      .single();
    if (promoteError) {
      return NextResponse.json({ error: promoteError.message }, { status: 500 });
    }
    updatedResident = promoted ?? null;
  }

  return NextResponse.json({ entry, updatedResident }, { status: 201 });
}

export async function DELETE(request) {
  const gate = await requireStaffProfile("super_admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const email = normalizeEmail(body?.email);
  if (!email) {
    return NextResponse.json(
      { error: "Email is required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data: existingAllow } = await admin
    .from("admin_allowlist")
    .select("role")
    .eq("email", email)
    .maybeSingle();

  if (existingAllow?.role === "super_admin") {
    return NextResponse.json(
      { error: "Cannot remove a Super Admin allowlist entry." },
      { status: 403 },
    );
  }

  const { error } = await admin
    .from("admin_allowlist")
    .delete()
    .eq("email", email);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ removed: true, email });
}
