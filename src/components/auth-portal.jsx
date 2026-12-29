"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { AuthCard } from "@/components/auth-card";
import { Container } from "@/components/container";
import { Loader } from "@/components/loader";
import { OtpCode } from "@/components/otp-code";
import { isDtuEmail, parseDtuEmail } from "@/lib/dtu";
import { createClient } from "@/lib/supabase/client";

function getSafeNext(rawNext) {
  if (!rawNext || !rawNext.startsWith("/") || rawNext.startsWith("//")) {
    return "/profile";
  }
  return rawNext;
}

function JcbEmblem() {
  return (
    <span className="grid size-12 place-items-center rounded-[14px] bg-[#161513] ring-1 ring-inset ring-[#161513]/15 shadow-[0_10px_24px_-10px_rgba(0,0,0,0.4)] dark:bg-black dark:ring-white/20">
      <svg aria-hidden="true" viewBox="0 0 32 32" fill="none" className="size-8">
        <path
          d="M19.5 8.5V17.2C19.5 20.95 16.55 23.5 12.9 23.5C10.5 23.5 8.65 22.25 7.9 20.3"
          className="stroke-[#9381FF] dark:stroke-white"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <path
          d="M13.5 9V15.8C13.5 17.55 12.1 18.8 10.3 18.8"
          className="stroke-white dark:stroke-[#A1A1A1]"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle
          cx="23.5"
          cy="9.5"
          r="2.2"
          className="fill-[#B8B8FF] dark:fill-[#9381FF]"
        />
      </svg>
    </span>
  );
}

export function AuthPortal({ defaultMode = "signin" }) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const reduced = !!useReducedMotion();
  const supabase = useMemo(() => createClient(), []);

  const nextPath = getSafeNext(searchParams.get("next"));
  const urlError = searchParams.get("error");

  const [mode, setMode] = useState(defaultMode);
  const [typedEmail, setTypedEmail] = useState("");
  const [notice, setNotice] = useState(null);
  const [pendingOtp, setPendingOtp] = useState(null);
  const [redirecting, setRedirecting] = useState(false);

  const dtuPreview = useMemo(() => {
    const clean = typedEmail.trim();
    if (!clean.includes("@")) return null;
    const parsed = parseDtuEmail(clean);
    if (!parsed.isDtu) return { isDtu: false };
    return {
      isDtu: true,
      fullName: parsed.fullName,
      rollNo: parsed.rollNo,
      branch: parsed.branch,
    };
  }, [typedEmail]);

  const urlErrorText =
    urlError === "dtu_only"
      ? "Only @dtu.ac.in student emails are allowed (except authorized Admins)."
      : urlError;

  async function verifyAccess(email) {
    if (isDtuEmail(email)) return;

    const res = await fetch("/api/auth/check-access", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.allowed) {
      throw new Error(
        data?.message ||
          "Only @dtu.ac.in student emails are allowed (except authorized Admins)."
      );
    }
  }

  async function syncProfile({ fullName = "", roomNo = "" } = {}) {
    const res = await fetch("/api/auth/sync-profile", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ fullName, roomNo }),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok || !data?.allowed) {
      throw new Error(data?.error || "Access denied for this account.");
    }
  }

  async function handleSubmit(details) {
    setNotice(null);
    await verifyAccess(details.email);

    if (details.mode === "signup") {
      const parsedFromEmail = parseDtuEmail(details.email);
      const cleanRoom = details.roomNo?.trim() || "";
      if (!cleanRoom) {
        throw new Error("Enter your hostel room number.");
      }

      const { data, error } = await supabase.auth.signUp({
        email: details.email,
        password: details.password,
        options: {
          data: {
            full_name: parsedFromEmail.fullName || "",
            room_no: cleanRoom,
          },
          emailRedirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        },
      });

      if (error) {
        throw new Error(error.message);
      }

      if (data?.user && Array.isArray(data.user.identities) && data.user.identities.length === 0) {
        throw new Error(
          "An account with this email already exists. Switch to Sign in."
        );
      }

      if (data?.session) {
        await syncProfile({
          fullName: parsedFromEmail.fullName || "",
          roomNo: cleanRoom,
        });
        setRedirecting(true);
        router.replace(nextPath);
        return;
      }

      window.setTimeout(() => {
        setPendingOtp({
          email: details.email,
          fullName: parsedFromEmail.fullName || "",
          roomNo: cleanRoom,
        });
      }, 250);
      return;
    }

    const { error } = await supabase.auth.signInWithPassword({
      email: details.email,
      password: details.password,
    });

    if (error) {
      if (error.message?.toLowerCase().includes("email not confirmed")) {
        await supabase.auth.resend({
          type: "signup",
          email: details.email,
        });
        setPendingOtp({ email: details.email, fullName: "" });
        return;
      }
      throw new Error(error.message);
    }

    await syncProfile();
    setRedirecting(true);
    router.replace(nextPath);
    router.refresh();
  }

  async function handleSocial(provider) {
    if (provider !== "google") return;
    setNotice(null);

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent(nextPath)}`,
        queryParams: {
          prompt: "select_account",
        },
      },
    });

    if (error) {
      setNotice(error.message);
    }
  }

  async function handleForgotPassword(email) {
    setNotice(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      setNotice("Enter your @dtu.ac.in email above, then tap Forgot password.");
      return;
    }

    try {
      await verifyAccess(cleanEmail);
      const { error } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
        redirectTo: `${window.location.origin}/auth/callback?next=${encodeURIComponent("/reset-password")}`,
      });
      if (error) {
        setNotice(error.message);
        return;
      }
      setNotice(`Password reset link sent to ${cleanEmail}.`);
    } catch (err) {
      setNotice(
        err instanceof Error ? err.message : "Could not send reset email."
      );
    }
  }

  async function handleVerifyOtp(code) {
    if (!pendingOtp?.email) return false;

    const firstTry = await supabase.auth.verifyOtp({
      email: pendingOtp.email,
      token: code,
      type: "signup",
    });

    let session = firstTry.data?.session ?? null;
    let verifyError = firstTry.error;

    if (verifyError || !session) {
      const secondTry = await supabase.auth.verifyOtp({
        email: pendingOtp.email,
        token: code,
        type: "email",
      });
      session = secondTry.data?.session ?? null;
      verifyError = secondTry.error;
    }

    if (verifyError || !session) {
      throw new Error(
        verifyError?.message || "That code didn't match. Try again."
      );
    }

    await syncProfile({
      fullName: pendingOtp.fullName,
      roomNo: pendingOtp.roomNo,
    });
    router.prefetch(nextPath);
    return true;
  }

  async function handleResendOtp() {
    if (!pendingOtp?.email) return;
    await supabase.auth.resend({
      type: "signup",
      email: pendingOtp.email,
    });
  }

  function handleContinueAfterOtp() {
    setRedirecting(true);
    router.replace(nextPath);
  }

  if (redirecting) {
    return <Loader variant="fullscreen" label="Opening your hostel portal..." />;
  }

  return (
    <section className="flex flex-1 flex-col justify-center py-10 pb-32 sm:py-14 sm:pb-36">
      <Container className="flex flex-col items-center">
        {/* Top Back Link */}
        <div className="mb-6 flex w-full max-w-[420px] items-center justify-between">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#57544D] transition-colors hover:bg-[#161513]/[0.05] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            <svg
              aria-hidden="true"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-3.5"
            >
              <path d="m15 18-6-6 6-6" />
            </svg>
            Back to Home
          </Link>

          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
            @dtu.ac.in Only
          </span>
        </div>

        {/* Redirect / Access Denied Alert */}
        {urlErrorText && !pendingOtp && (
          <div
            role="alert"
            className="mb-4 w-full max-w-[420px] rounded-2xl border border-[#E5484D]/30 bg-[#E5484D]/[0.06] px-4 py-3 text-[12.5px] leading-relaxed text-[#E5484D] dark:border-[#E5484D]/40 dark:bg-[#E5484D]/10 dark:text-[#ff8f92]"
          >
            {urlErrorText}
          </div>
        )}

        {/* AuthCard <-> OtpCode */}
        <AnimatePresence mode="wait">
          {pendingOtp ? (
            <motion.div
              key="otp"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="flex w-full flex-col items-center"
            >
              <OtpCode
                length={6}
                channel="email"
                destination={pendingOtp.email}
                maskDestination={false}
                autoFocus
                verify={handleVerifyOtp}
                onResend={handleResendOtp}
                onContinue={handleContinueAfterOtp}
                continueLabel="Enter JCB Niwas"
              />
              <button
                type="button"
                onClick={() => setPendingOtp(null)}
                className="mt-4 cursor-pointer text-[12px] font-medium text-[#57544D] transition-colors hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
              >
                Use a different email
              </button>
            </motion.div>
          ) : (
            <motion.div
              key="auth"
              initial={reduced ? false : { opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -10 }}
              transition={{ duration: 0.25 }}
              className="flex w-full flex-col items-center"
            >
              <AuthCard
                mode={mode}
                onModeChange={(nextMode) => {
                  setMode(nextMode);
                  setNotice(null);
                }}
                logo={<JcbEmblem />}
                providers={["google"]}
                onEmailChange={setTypedEmail}
                onSubmit={handleSubmit}
                onSocial={handleSocial}
                onForgotPassword={handleForgotPassword}
                notice={notice}
                className="sm:w-[420px]"
              />

              {/* Live DTU Email Extraction Preview */}
              <div className="mt-4 min-h-7 max-w-[420px] text-center">
                {dtuPreview?.isDtu && dtuPreview.rollNo ? (
                  <span className="inline-flex flex-wrap items-center justify-center gap-1.5 rounded-full bg-[#F8F7FF] px-3 py-1 font-mono text-[11px] text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-[#171717] dark:text-[#FAFAFA] dark:ring-white/[0.1]">
                    <span className="size-1.5 rounded-full bg-emerald-500" />
                    {dtuPreview.fullName && (
                      <span className="font-sans font-medium">
                        {dtuPreview.fullName} ·
                      </span>
                    )}
                    <span>{dtuPreview.rollNo}</span>
                    {dtuPreview.branch && (
                      <span className="text-[#57544D] dark:text-[#A1A1A1]">
                        · {dtuPreview.branch}
                      </span>
                    )}
                  </span>
                ) : dtuPreview && !dtuPreview.isDtu ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-[#F8F7FF] px-3 py-1 font-mono text-[11px] text-[#57544D] ring-1 ring-inset ring-[#B8B8FF]/45 dark:bg-[#171717] dark:text-[#A1A1A1] dark:ring-white/[0.1]">
                    Use <strong className="text-[#161513] dark:text-white">@dtu.ac.in</strong> (authorized Admins exempt)
                  </span>
                ) : (
                  <span className="font-mono text-[11px] text-[#57544D]/80 dark:text-[#A1A1A1]/80">
                    Name, Roll No &amp; branch auto-extracted from your @dtu.ac.in email
                  </span>
                )}
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </Container>
    </section>
  );
}
