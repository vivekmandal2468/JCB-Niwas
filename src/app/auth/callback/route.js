import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { syncUserProfile } from "@/lib/supabase/auth-access";

function getSafeNext(rawNext) {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/profile";
  }
  return rawNext;
}

export async function GET(request) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = getSafeNext(searchParams.get("next"));
  const oauthError = searchParams.get("error_description");

  if (oauthError) {
    const failUrl = new URL("/login", origin);
    failUrl.searchParams.set("error", oauthError);
    return NextResponse.redirect(failUrl);
  }

  if (!code) {
    const failUrl = new URL("/login", origin);
    failUrl.searchParams.set("error", "Missing authentication code.");
    return NextResponse.redirect(failUrl);
  }

  const supabase = await createClient();
  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(
    code
  );

  if (exchangeError) {
    const failUrl = new URL("/login", origin);
    failUrl.searchParams.set("error", "Authentication session expired. Try again.");
    return NextResponse.redirect(failUrl);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const synced = await syncUserProfile(user);
  if (!synced.allowed) {
    await supabase.auth.signOut();
    const deniedUrl = new URL("/login", origin);
    deniedUrl.searchParams.set("error", "dtu_only");
    return NextResponse.redirect(deniedUrl);
  }

  return NextResponse.redirect(new URL(next, origin));
}
