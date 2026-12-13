import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
  }

  const { data: profile, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ profile });
}

export async function PATCH(request) {
  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const admin = createAdminClient();
    const { data: existingProfile } = await admin
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .maybeSingle();

    const isPrivileged =
      existingProfile?.role === "admin" ||
      existingProfile?.role === "super_admin";

    const body = await request.json().catch(() => ({}));
    const roomNo =
      typeof body?.room_no === "string" ? body.room_no.trim() : undefined;
    const fullName =
      isPrivileged && typeof body?.full_name === "string"
        ? body.full_name.trim()
        : undefined;
    const rawPhone =
      isPrivileged && body?.phone !== undefined
        ? String(body.phone ?? "").trim()
        : undefined;

    const updates = {};

    if (roomNo !== undefined) {
      if (!roomNo) {
        return NextResponse.json(
          { error: "Room number cannot be empty." },
          { status: 400 }
        );
      }
      updates.room_no = roomNo.slice(0, 32);
    }

    if (fullName !== undefined) {
      if (!fullName) {
        return NextResponse.json(
          { error: "Full name cannot be empty." },
          { status: 400 }
        );
      }
      updates.full_name = fullName.slice(0, 80);
    }

    if (rawPhone !== undefined) {
      updates.phone = rawPhone ? rawPhone.slice(0, 20) : null;
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        { error: "Only room number can be updated right now." },
        { status: 400 }
      );
    }

    const { data: profile, error } = await admin
      .from("profiles")
      .update(updates)
      .eq("id", user.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ profile });
  } catch {
    return NextResponse.json(
      { error: "Unable to update profile right now." },
      { status: 500 }
    );
  }
}
