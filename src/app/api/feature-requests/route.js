import { NextResponse } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_CATEGORIES = new Set(["FEATURE", "BUG", "NOTE"]);
const MAX_DAILY_REQUESTS = 3;

function isMissingTableError(error) {
  const msg = String(error?.message ?? "").toLowerCase();
  return (
    error?.code === "42P01" ||
    msg.includes("feature_requests") ||
    msg.includes("schema cache")
  );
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
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const [listRes, countRes] = await Promise.all([
    admin
      .from("feature_requests")
      .select("id, category, message, status, created_at")
      .eq("author_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10),
    admin
      .from("feature_requests")
      .select("id", { count: "exact", head: true })
      .eq("author_id", user.id)
      .gte("created_at", since),
  ]);

  if (listRes.error) {
    if (isMissingTableError(listRes.error)) {
      return NextResponse.json({
        tableReady: false,
        requests: [],
        remainingToday: MAX_DAILY_REQUESTS,
      });
    }
    return NextResponse.json({ error: listRes.error.message }, { status: 500 });
  }

  const usedToday = countRes.count ?? 0;
  return NextResponse.json({
    tableReady: true,
    requests: listRes.data ?? [],
    remainingToday: Math.max(0, MAX_DAILY_REQUESTS - usedToday),
  });
}

export async function POST(request) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Not authenticated." }, { status: 401 });
  }

  const body = await request.json().catch(() => ({}));
  const category = String(body?.category ?? "FEATURE")
    .trim()
    .toUpperCase();
  const message = String(body?.message ?? "").trim().slice(0, 800);

  if (!ALLOWED_CATEGORIES.has(category)) {
    return NextResponse.json(
      { error: "Pick Feature Request, Bug Report, or Note." },
      { status: 400 },
    );
  }

  if (message.length < 5) {
    return NextResponse.json(
      { error: "Please write at least 5 characters." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const since = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();

  const { count, error: countError } = await admin
    .from("feature_requests")
    .select("id", { count: "exact", head: true })
    .eq("author_id", user.id)
    .gte("created_at", since);

  if (countError) {
    if (isMissingTableError(countError)) {
      return NextResponse.json(
        {
          error:
            "Developer feedback table is not initialized yet. Run docs/sql/06_feature_requests.sql in Supabase first.",
          tableReady: false,
        },
        { status: 503 },
      );
    }
    return NextResponse.json({ error: countError.message }, { status: 500 });
  }

  if ((count ?? 0) >= MAX_DAILY_REQUESTS) {
    return NextResponse.json(
      {
        error: `Daily limit reached (${MAX_DAILY_REQUESTS} notes per 24h). Please try again tomorrow.`,
      },
      { status: 429 },
    );
  }

  const { data: inserted, error: insertError } = await admin
    .from("feature_requests")
    .insert({
      author_id: user.id,
      category,
      message,
      status: "new",
    })
    .select("id, category, message, status, created_at")
    .single();

  if (insertError) {
    return NextResponse.json({ error: insertError.message }, { status: 500 });
  }

  return NextResponse.json(
    {
      tableReady: true,
      request: inserted,
      remainingToday: Math.max(0, MAX_DAILY_REQUESTS - ((count ?? 0) + 1)),
    },
    { status: 201 },
  );
}
