import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { syncUserProfile } from "@/lib/supabase/auth-access";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const fullName =
      typeof body?.fullName === "string" ? body.fullName.trim() : "";
    const roomNo =
      typeof body?.roomNo === "string" ? body.roomNo.trim() : "";

    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return NextResponse.json(
        { allowed: false, error: "Not authenticated" },
        { status: 401 }
      );
    }

    const extra = {};
    if (fullName) extra.full_name = fullName;
    if (roomNo) extra.room_no = roomNo;

    const result = await syncUserProfile(user, extra);

    if (!result.allowed) {
      await supabase.auth.signOut();
      return NextResponse.json(
        { allowed: false, error: result.reason },
        { status: 403 }
      );
    }

    return NextResponse.json({
      allowed: true,
      profile: result.profile,
    });
  } catch (err) {
    return NextResponse.json(
      { allowed: false, error: "Failed to sync resident profile." },
      { status: 500 }
    );
  }
}
