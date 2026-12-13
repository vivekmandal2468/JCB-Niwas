import { NextResponse } from "next/server";
import { normalizeEmail } from "@/lib/dtu";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";

const ROLE_WEIGHT = { super_admin: 0, admin: 1, student: 2 };

export async function GET() {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const admin = createAdminClient();
  const { data: profiles, error } = await admin
    .from("profiles")
    .select(
      "id, email, full_name, roll_no, branch, room_no, phone, avatar_url, role, created_at",
    )
    .order("created_at", { ascending: false });

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const sorted = [...(profiles ?? [])].sort(
    (a, b) => (ROLE_WEIGHT[a.role] ?? 9) - (ROLE_WEIGHT[b.role] ?? 9),
  );

  let allowlist = [];
  if (gate.profile.role === "super_admin") {
    const { data: allowRows } = await admin
      .from("admin_allowlist")
      .select("email, role, note, created_at")
      .order("created_at", { ascending: false });
    allowlist = allowRows ?? [];
  }

  return NextResponse.json({ residents: sorted, allowlist });
}

export async function PATCH(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const targetId = String(body?.id ?? "").trim();

  if (!targetId) {
    return NextResponse.json(
      { error: "Resident id is required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data: target, error: targetError } = await admin
    .from("profiles")
    .select("id, email, full_name, roll_no, branch, room_no, phone, role")
    .eq("id", targetId)
    .maybeSingle();

  if (targetError || !target) {
    return NextResponse.json(
      { error: "Resident profile not found." },
      { status: 404 },
    );
  }

  const updates = {};

  // Both Admin & Super Admin can edit/update resident & staff details
  if (typeof body?.full_name === "string") {
    const cleanName = body.full_name.trim().slice(0, 80);
    if (!cleanName) {
      return NextResponse.json(
        { error: "Full name cannot be empty." },
        { status: 400 },
      );
    }
    updates.full_name = cleanName;
  }

  if (typeof body?.roll_no === "string") {
    updates.roll_no = body.roll_no.trim().toUpperCase().slice(0, 32);
  }

  if (typeof body?.branch === "string") {
    updates.branch = body.branch.trim().slice(0, 80);
  }

  if (typeof body?.room_no === "string") {
    updates.room_no = body.room_no.trim().slice(0, 32);
  }

  if (body?.phone !== undefined) {
    const cleanPhone = String(body.phone ?? "").trim();
    updates.phone = cleanPhone ? cleanPhone.slice(0, 20) : null;
  }

  // Only Super Admin can promote/demote roles (student <-> admin)
  if (body?.role !== undefined) {
    if (gate.profile.role !== "super_admin") {
      return NextResponse.json(
        { error: "Only Super Admin can change user roles." },
        { status: 403 },
      );
    }

    const nextRole = String(body.role).trim();
    if (nextRole !== "student" && nextRole !== "admin") {
      return NextResponse.json(
        { error: "Role can only be changed between student and admin." },
        { status: 400 },
      );
    }

    if (target.role === "super_admin") {
      return NextResponse.json(
        { error: "Super Admin roles cannot be changed from this panel." },
        { status: 403 },
      );
    }

    updates.role = nextRole;

    // Keep admin_allowlist synced when non-DTU user is promoted/demoted
    const targetEmail = normalizeEmail(target.email);
    if (targetEmail && !targetEmail.endsWith("@dtu.ac.in")) {
      if (nextRole === "admin") {
        await admin
          .from("admin_allowlist")
          .upsert({ email: targetEmail, role: "admin" }, { onConflict: "email" });
      } else {
        await admin
          .from("admin_allowlist")
          .delete()
          .eq("email", targetEmail);
      }
    }
  }

  if (Object.keys(updates).length === 0) {
    return NextResponse.json(
      { error: "No updates supplied." },
      { status: 400 },
    );
  }

  const { data: updated, error: updateError } = await admin
    .from("profiles")
    .update(updates)
    .eq("id", targetId)
    .select(
      "id, email, full_name, roll_no, branch, room_no, phone, avatar_url, role, created_at",
    )
    .single();

  if (updateError) {
    return NextResponse.json({ error: updateError.message }, { status: 500 });
  }

  return NextResponse.json({ resident: updated });
}
