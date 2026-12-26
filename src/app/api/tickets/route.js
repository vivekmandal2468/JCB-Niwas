import { NextResponse } from "next/server";
import {
  attachViewerUpvoteState,
  getAuthenticatedResident,
  getDailyTicketQuota,
  TICKET_SELECT,
} from "@/lib/supabase/tickets";
import {
  TICKET_CATEGORIES,
  TICKET_FLOORS,
  TICKET_SORTS,
  TICKET_TABS,
  validateTicketFields,
} from "@/lib/tickets";

const ALLOWED_CATEGORIES = new Set(TICKET_CATEGORIES.map((c) => c.id));
const ALLOWED_FLOORS = new Set(TICKET_FLOORS.map((f) => f.id));

export async function GET(request) {
  const auth = await getAuthenticatedResident();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { supabase, user, role } = auth;
  const { searchParams } = request.nextUrl;

  const rawTab = (searchParams.get("tab") || "live").toLowerCase();
  const tab = rawTab === "past" || rawTab === "resolved" ? "past" : "live";

  const rawSort = (searchParams.get("sort") || "newest").toLowerCase();
  const sort = TICKET_SORTS.has(rawSort) ? rawSort : "newest";

  const rawCategory = (searchParams.get("category") || "").trim().toUpperCase();
  const rawFloor = (searchParams.get("floor") || "").trim().toUpperCase();
  const rawQuery = (searchParams.get("q") || "")
    .trim()
    .replace(/[%_,()]/g, " ")
    .slice(0, 80);

  const parsedLimit = Number.parseInt(searchParams.get("limit") || "15", 10);
  const limit = Number.isFinite(parsedLimit)
    ? Math.max(1, Math.min(30, parsedLimit))
    : 15;

  const parsedOffset = Number.parseInt(searchParams.get("offset") || "0", 10);
  const offset = Number.isFinite(parsedOffset) ? Math.max(0, parsedOffset) : 0;

  let query = supabase
    .from("tickets")
    .select(TICKET_SELECT, { count: "exact" })
    .in("status", TICKET_TABS[tab]);

  if (ALLOWED_CATEGORIES.has(rawCategory)) {
    query = query.eq("category", rawCategory);
  }
  if (ALLOWED_FLOORS.has(rawFloor)) {
    query = query.eq("floor", rawFloor);
  }
  if (rawQuery.length >= 2) {
    query = query.or(
      `title.ilike.%${rawQuery}%,description.ilike.%${rawQuery}%,spot.ilike.%${rawQuery}%`,
    );
  }

  if (sort === "upvotes") {
    query = query
      .order("upvote_count", { ascending: false })
      .order("created_at", { ascending: false });
  } else if (sort === "oldest") {
    query = query.order("created_at", { ascending: true });
  } else {
    query = query.order("created_at", { ascending: false });
  }

  query = query.range(offset, offset + limit - 1);

  const [{ data, count, error }, dailyQuota] = await Promise.all([
    query,
    getDailyTicketQuota(supabase, user.id, user.email),
  ]);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const rows = Array.isArray(data) ? data : [];
  const tickets = await attachViewerUpvoteState(supabase, user.id, rows);
  const total = typeof count === "number" ? count : tickets.length;

  return NextResponse.json({
    tickets,
    total,
    hasMore: offset + tickets.length < total,
    viewerId: user.id,
    viewerRole: role,
    dailyQuota,
  });
}

export async function POST(request) {
  const auth = await getAuthenticatedResident();
  if (!auth.ok) {
    return NextResponse.json({ error: auth.error }, { status: auth.status });
  }

  const { supabase, user } = auth;
  const body = await request.json().catch(() => ({}));
  const validated = validateTicketFields(body, {
    partial: false,
    userId: user.id,
  });

  if (!validated.ok) {
    return NextResponse.json({ error: validated.error }, { status: 400 });
  }

  const { data: ticket, error } = await supabase
    .from("tickets")
    .insert({
      ...validated.data,
      author_id: user.id,
    })
    .select(TICKET_SELECT)
    .single();

  if (error) {
    const isQuotaError = error.message?.toLowerCase().includes("daily limit");
    return NextResponse.json(
      { error: error.message },
      { status: isQuotaError ? 429 : 400 }
    );
  }

  const dailyQuota = await getDailyTicketQuota(supabase, user.id, user.email);

  return NextResponse.json(
    {
      ticket: { ...ticket, viewer_has_upvoted: false },
      dailyQuota,
    },
    { status: 201 }
  );
}
