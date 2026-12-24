import { NextResponse } from "next/server";
import { getAuthenticatedResident } from "@/lib/supabase/tickets";
import { isValidUuid } from "@/lib/tickets";

export async function POST(request, context) {
  const auth = await getAuthenticatedResident();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  const body = await request.json().catch(() => ({}));
  const reason = String(body?.reason ?? "").trim();

  if (reason.length < 3 || reason.length > 300) {
    return NextResponse.json(
      { error: "Report reason must be between 3 and 300 characters." },
      { status: 400 }
    );
  }

  const { supabase, user } = auth;
  const { error } = await supabase.from("ticket_reports").insert({
    ticket_id: id,
    reporter_id: user.id,
    reason,
  });

  if (error) {
    if (error.code === "23505") {
      return NextResponse.json(
        { error: "You have already reported this post." },
        { status: 409 }
      );
    }
    if (error.code === "23503") {
      return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
    }
    return NextResponse.json({ error: error.message }, { status: 400 });
  }

  return NextResponse.json({ reported: true, ticketId: id }, { status: 201 });
}
