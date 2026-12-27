import { NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";
import { PERMANENT_SITE_URL } from "@/lib/site";

const SHORT_ALIAS_HOSTS = new Set(["jcb-niwas.me", "www.jcb-niwas.me"]);
const PROTECTED_PREFIXES = ["/feed", "/profile", "/admin"];
const AUTH_PREFIXES = ["/login", "/signup"];

function isProtectedPath(pathname) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function isAuthPath(pathname) {
  return AUTH_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
}

function getSafeNext(rawNext) {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/profile";
  }
  return rawNext;
}

export async function proxy(request) {
  const rawHost = (
    request.headers.get("x-forwarded-host") ||
    request.headers.get("host") ||
    request.nextUrl.host ||
    ""
  )
    .split(":")[0]
    .trim()
    .toLowerCase();

  if (SHORT_ALIAS_HOSTS.has(rawHost)) {
    const { pathname, search } = request.nextUrl;
    return NextResponse.redirect(`${PERMANENT_SITE_URL}${pathname}${search}`, 301);
  }

  let supabaseResponse = NextResponse.next({ request });

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!supabaseUrl || !supabaseAnonKey) {
    return supabaseResponse;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value)
        );
        supabaseResponse = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options)
        );
      },
    },
  });

  // Verify & refresh session claims on the server cleanly without blocking every route on a network fetch
  const { data } = await supabase.auth.getClaims();
  const user = data?.claims ?? null;

  const { pathname, search } = request.nextUrl;

  if (!user && isProtectedPath(pathname)) {
    const authUrl = request.nextUrl.clone();
    authUrl.pathname =
      pathname === "/admin" || pathname.startsWith("/admin/")
        ? "/login"
        : "/signup";
    authUrl.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(authUrl);
  }

  if (user && isAuthPath(pathname)) {
    const target = getSafeNext(request.nextUrl.searchParams.get("next"));
    const destUrl = request.nextUrl.clone();
    destUrl.pathname = target;
    destUrl.search = "";
    return NextResponse.redirect(destUrl);
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|woff2)$).*)",
  ],
};
