import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";
import { createClient } from "@/lib/supabase/server";
import { isValidUuid } from "@/lib/tickets";

const ALLOWED_PRIORITIES = new Set(["normal", "urgent"]);

function isMissingTableError(error) {
  const msg = String(error?.message ?? "").toLowerCase();
  return (
    error?.code === "42P01" ||
    msg.includes("announcements") ||
    msg.includes("schema cache")
  );
}

function resolveExpiry(expiresInHours) {
  if (
    expiresInHours === null ||
    expiresInHours === undefined ||
    expiresInHours === "" ||
    expiresInHours === "none"
  ) {
    return null;
  }
  const hours = Number.parseInt(String(expiresInHours), 10);
  if (!Number.isFinite(hours) || hours <= 0) return null;
  return new Date(Date.now() + hours * 60 * 60 * 1000).toISOString();
}

export async function fetchActiveAnnouncements(admin) {
  const nowIso = new Date().toISOString();
  const { data, error } = await admin
    .from("announcements")
    .select(
      `
      id,
      author_id,
      title,
      body,
      priority,
      expires_at,
      created_at,
      updated_at,
      author:profiles!announcements_author_id_fkey(id, full_name, role)
    `,
    )
    .or(`expires_at.is.null,expires_at.gt.${nowIso}`)
    .order("created_at", { ascending: false })
    .limit(20);

  if (error) {
    if (isMissingTableError(error)) {
      return { tableReady: false, announcements: [] };
    }
    throw error;
  }

  const list = [...(data ?? [])].sort((a, b) => {
    if (a.priority === "urgent" && b.priority !== "urgent") return -1;
    if (b.priority === "urgent" && a.priority !== "urgent") return 1;
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });

  return { tableReady: true, announcements: list };
}

export async function GET() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const admin = createAdminClient();
  try {
    const result = await fetchActiveAnnouncements(admin);
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Could not load announcements." },
      { status: 500 },
    );
  }
}

export async function POST(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const title = String(body?.title ?? "").trim().slice(0, 120);
  const text = String(body?.body ?? "").trim().slice(0, 1200);
  const priority = String(body?.priority ?? "normal").trim().toLowerCase();

  if (title.length < 3) {
    return NextResponse.json(
      { error: "Title must be at least 3 characters." },
      { status: 400 },
    );
  }
  if (text.length < 5) {
    return NextResponse.json(
      { error: "Announcement message must be at least 5 characters." },
      { status: 400 },
    );
  }
  if (!ALLOWED_PRIORITIES.has(priority)) {
    return NextResponse.json({ error: "Invalid priority." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("announcements")
    .insert({
      author_id: gate.user.id,
      title,
      body: text,
      priority,
      expires_at: resolveExpiry(body?.expiresInHours),
    })
    .select(
      `
      id,
      author_id,
      title,
      body,
      priority,
      expires_at,
      created_at,
      updated_at,
      author:profiles!announcements_author_id_fkey(id, full_name, role)
    `,
    )
    .single();

  if (error) {
    if (isMissingTableError(error)) {
      return NextResponse.json(
        {
          error:
            "Announcements table not initialized yet. Run docs/sql/07_announcements.sql in Supabase SQL Editor first.",
          tableReady: false,
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ tableReady: true, announcement: data }, { status: 201 });
}

export async function PATCH(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const id = String(body?.id ?? "").trim();
  const title = String(body?.title ?? "").trim().slice(0, 120);
  const text = String(body?.body ?? "").trim().slice(0, 1200);
  const priority = String(body?.priority ?? "normal").trim().toLowerCase();

  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid announcement id." }, { status: 400 });
  }
  if (title.length < 3 || text.length < 5 || !ALLOWED_PRIORITIES.has(priority)) {
    return NextResponse.json(
      { error: "Title (3+ chars), body (5+ chars), and valid priority required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const updates = {
    title,
    body: text,
    priority,
  };
  if (body?.expiresInHours !== undefined) {
    updates.expires_at = resolveExpiry(body.expiresInHours);
  }

  const { data, error } = await admin
    .from("announcements")
    .update(updates)
    .eq("id", id)
    .select(
      `
      id,
      author_id,
      title,
      body,
      priority,
      expires_at,
      created_at,
      updated_at,
      author:profiles!announcements_author_id_fkey(id, full_name, role)
    `,
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ announcement: data });
}

export async function DELETE(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const id = String(body?.id ?? "").trim();
  if (!isValidUuid(id)) {
    return NextResponse.json({ error: "Invalid announcement id." }, { status: 400 });
  }

  const admin = createAdminClient();
  const { error } = await admin.from("announcements").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ deleted: true, id });
}
