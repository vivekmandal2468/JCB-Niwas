import { NextResponse } from "next/server";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const DATA_DIR = path.join(process.cwd(), "data");
const VISITORS_FILE = path.join(DATA_DIR, "visitors.json");
const VISITOR_COOKIE = "jcb_vid";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 365;

let writeLock = Promise.resolve();

function getSupabaseServerClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  if (!url || !key) return null;
  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}

async function readLocalCount() {
  try {
    const raw = await readFile(VISITORS_FILE, "utf8");
    const parsed = JSON.parse(raw);
    return typeof parsed?.count === "number" && parsed.count >= 0
      ? parsed.count
      : 0;
  } catch {
    return 0;
  }
}

async function writeLocalCount(count) {
  await mkdir(DATA_DIR, { recursive: true });
  await writeFile(
    VISITORS_FILE,
    JSON.stringify({ count }, null, 2) + "\n",
    "utf8"
  );
}

async function readCount() {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data, error } = await supabase
      .from("visitor_stats")
      .select("count")
      .eq("id", 1)
      .maybeSingle();

    if (!error && typeof data?.count === "number") {
      return data.count;
    }
  }
  return readLocalCount();
}

async function incrementCount() {
  const supabase = getSupabaseServerClient();
  if (supabase) {
    const { data, error } = await supabase.rpc("increment_visitor_count");
    if (!error && typeof data === "number") {
      return data;
    }
  }

  let nextCount = 0;
  writeLock = writeLock.then(async () => {
    const current = await readLocalCount();
    nextCount = current + 1;
    await writeLocalCount(nextCount);
  });

  await writeLock;
  return nextCount;
}

export async function GET() {
  const count = await readCount();
  return NextResponse.json({ count });
}

export async function POST(request) {
  const body = await request.json().catch(() => ({}));
  const existingCookieId = request.cookies.get(VISITOR_COOKIE)?.value;
  const clientVisitorId =
    typeof body?.visitorId === "string" ? body.visitorId.trim() : "";

  // Count only once per unique browser/device (works for unauthenticated visitors too)
  if (existingCookieId || clientVisitorId) {
    const count = await readCount();
    const visitorId = existingCookieId || clientVisitorId;
    const res = NextResponse.json({ count, visitorId, incremented: false });

    if (!existingCookieId && visitorId) {
      res.cookies.set(VISITOR_COOKIE, visitorId, {
        httpOnly: true,
        sameSite: "lax",
        path: "/",
        maxAge: COOKIE_MAX_AGE,
      });
    }
    return res;
  }

  const count = await incrementCount();
  const visitorId = crypto.randomUUID();
  const res = NextResponse.json({ count, visitorId, incremented: true });

  res.cookies.set(VISITOR_COOKIE, visitorId, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: COOKIE_MAX_AGE,
  });

  return res;
}
