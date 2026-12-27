import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { getAuthenticatedResident } from "@/lib/supabase/tickets";
import { isValidUuid } from "@/lib/tickets";

export async function POST(_request, context) {
  const auth = await getAuthenticatedResident();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  const { user } = auth;
  const admin = createAdminClient();

  const { data: ticketExists } = await admin
    .from("tickets")
    .select("id")
    .eq("id", id)
    .maybeSingle();

  if (!ticketExists) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const { data: existing } = await admin
    .from("ticket_upvotes")
    .select("ticket_id")
    .eq("ticket_id", id)
    .eq("user_id", user.id)
    .maybeSingle();

  let upvoted = false;

  if (existing) {
    const { error } = await admin
      .from("ticket_upvotes")
      .delete()
      .eq("ticket_id", id)
      .eq("user_id", user.id);

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 400 });
    }
    upvoted = false;
  } else {
    const { error } = await admin
      .from("ticket_upvotes")
      .insert({ ticket_id: id, user_id: user.id });

    if (error) {
      if (error.code === "23505") {
        upvoted = true;
      } else if (error.code === "23503") {
        return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
      } else {
        return NextResponse.json({ error: error.message }, { status: 400 });
      }
    } else {
      upvoted = true;
    }
  }

  const { data: ticket } = await admin
    .from("tickets")
    .select("upvote_count")
    .eq("id", id)
    .maybeSingle();

  return NextResponse.json({
    ticketId: id,
    upvoted,
    upvote_count: ticket?.upvote_count ?? 0,
  });
}
