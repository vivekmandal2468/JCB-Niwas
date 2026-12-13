import { NextResponse } from "next/server";
import { parseDtuEmail } from "@/lib/dtu";
import { checkAuthEmailAccess } from "@/lib/supabase/auth-access";

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = String(body?.email ?? "").trim().toLowerCase();

    const access = await checkAuthEmailAccess(email);
    if (!access.allowed) {
      return NextResponse.json(
        {
          allowed: false,
          isDtu: false,
          message: access.reason,
        },
        { status: 403 }
      );
    }

    const parsed = parseDtuEmail(email);
    return NextResponse.json({
      allowed: true,
      isDtu: access.isDtu,
      preview: access.isDtu
        ? {
            rollNo: parsed.rollNo,
            branch: parsed.branch,
            fullName: parsed.fullName,
          }
        : null,
    });
  } catch (err) {
    return NextResponse.json(
      {
        allowed: false,
        message: "Unable to verify email access right now. Try again.",
      },
      { status: 500 }
    );
  }
}
