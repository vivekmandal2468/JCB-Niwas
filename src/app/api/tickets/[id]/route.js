import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  attachViewerUpvoteState,
  getAuthenticatedResident,
  TICKET_SELECT,
} from "@/lib/supabase/tickets";
import {
  isValidUuid,
  TICKET_PHOTO_BUCKET,
  validateTicketFields,
} from "@/lib/tickets";

function mapDbErrorStatus(error) {
  const code = error?.code;
  const msg = (error?.message || "").toLowerCase();
  if (
    code === "42501" ||
    msg.includes("only") ||
    msg.includes("cannot") ||
    msg.includes("maximum reopen") ||
    msg.includes("invalid ticket status")
  ) {
    return 403;
  }
  return 400;
}

export async function PATCH(request, context) {
  const auth = await getAuthenticatedResident();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  const { supabase, user } = auth;
  const body = await request.json().catch(() => ({}));
  const action = String(body?.action ?? "edit").trim().toLowerCase();

  let updates = {};

  if (action === "edit") {
    const validated = validateTicketFields(body, {
      partial: true,
      userId: user.id,
    });
    if (!validated.ok) {
      return NextResponse.json({ error: validated.error }, { status: 400 });
    }
    updates = validated.data;
  } else if (action === "note") {
    const rawNote = body?.admin_note;
    if (rawNote === null || String(rawNote ?? "").trim() === "") {
      updates = { admin_note: null };
    } else {
      const note = String(rawNote).trim();
      if (note.length > 500) {
        return NextResponse.json(
          { error: "Admin note cannot exceed 500 characters." },
          { status: 400 }
        );
      }
      updates = { admin_note: note };
    }
  } else if (action === "resolve") {
    updates = { status: "resolved" };
    if (body?.admin_note !== undefined) {
      const note = String(body.admin_note ?? "").trim();
      if (note.length > 500) {
        return NextResponse.json(
          { error: "Admin note cannot exceed 500 characters." },
          { status: 400 }
        );
      }
      updates.admin_note = note || null;
    }
  } else if (action === "confirm_resolved") {
    updates = { status: "closed" };
  } else if (action === "reject") {
    updates = { status: "reopened" };
  } else {
    return NextResponse.json(
      { error: "Unsupported ticket action." },
      { status: 400 }
    );
  }

  const { data, error } = await supabase
    .from("tickets")
    .update(updates)
    .eq("id", id)
    .select(TICKET_SELECT)
    .maybeSingle();

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: mapDbErrorStatus(error) }
    );
  }

  if (!data) {
    return NextResponse.json(
      { error: "Ticket not found or permission denied." },
      { status: 404 }
    );
  }

  const [hydrated] = await attachViewerUpvoteState(supabase, user.id, [data]);
  return NextResponse.json({ ticket: hydrated });
}

export async function DELETE(_request, context) {
  const auth = await getAuthenticatedResident();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { id } = await context.params;
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid ticket ID." }, { status: 400 });
  }

  const { supabase, user, role } = auth;

  const { data: existing } = await supabase
    .from("tickets")
    .select("id, author_id, status, photo_path")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Ticket not found." }, { status: 404 });
  }

  const isSuperAdmin = role === "super_admin";
  const isAuthorEditable =
    existing.author_id === user.id &&
    (existing.status === "open" || existing.status === "reopened");

  if (!isSuperAdmin && !isAuthorEditable) {
    return NextResponse.json(
      { error: "You do not have permission to delete this ticket." },
      { status: 403 }
    );
  }

  const { error } = await supabase.from("tickets").delete().eq("id", id);

  if (error) {
    return NextResponse.json(
      { error: error.message },
      { status: mapDbErrorStatus(error) }
    );
  }

  if (existing.photo_path) {
    try {
      const admin = createAdminClient();
      await admin.storage
        .from(TICKET_PHOTO_BUCKET)
        .remove([existing.photo_path]);
    } catch {
      // Non-fatal: DB row is already deleted
    }
  }

  return NextResponse.json({ deleted: true, id });
}
