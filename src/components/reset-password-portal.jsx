"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, KeyRound } from "lucide-react";
import { Container } from "@/components/container";
import { LiquidDots, Loader } from "@/components/loader";
import { playCue } from "@/lib/sound";
import { createClient } from "@/lib/supabase/client";

export function ResetPasswordPortal() {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [checking, setChecking] = useState(true);
  const [userEmail, setUserEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadSession() {
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!active) return;
      setUserEmail(user?.email || "");
      setChecking(false);
    }
    loadSession();
    return () => {
      active = false;
    };
  }, [supabase]);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match.");
      return;
    }

    setBusy(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password,
      });
      if (updateError) {
        setError(updateError.message);
        return;
      }

      playCue("success", { emphasis: "subtle" });
      setDone(true);
      window.setTimeout(() => {
        router.replace("/profile");
        router.refresh();
      }, 900);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="flex flex-1 flex-col justify-center py-10 pb-32 sm:py-14 sm:pb-36">
      <Container className="flex flex-col items-center">
        <div className="mb-6 flex w-full max-w-[420px] items-center justify-between">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#57544D] transition-colors hover:bg-[#161513]/[0.05] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
          >
            Back to Sign in
          </Link>
          <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
            Password Recovery
          </span>
        </div>

        <div className="w-full max-w-[420px] rounded-[32px] bg-white p-6 text-[#161513] ring-1 ring-[#161513]/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.18)] dark:bg-[#171717] dark:text-white dark:ring-white/[0.1] dark:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.85)]">
          {checking ? (
            <Loader variant="section" label="Checking recovery session..." />
          ) : !userEmail ? (
            <div className="py-4 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#161513]/[0.05] text-[#161513] dark:bg-white/[0.08] dark:text-white">
                <KeyRound className="size-5" />
              </div>
              <h1 className="mt-4 text-[20px] font-semibold tracking-tight">
                Recovery link expired
              </h1>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
                Open the latest password reset link from your email, or request a new one on Sign in.
              </p>
              <Link
                href="/login"
                className="mt-5 inline-flex h-11 items-center justify-center rounded-full bg-[#161513] px-6 text-[13.5px] font-medium text-white transition-opacity hover:opacity-90 dark:bg-white dark:text-black"
              >
                Go to Sign in
              </Link>
            </div>
          ) : done ? (
            <div className="py-6 text-center">
              <div className="mx-auto grid size-12 place-items-center rounded-2xl bg-[#269a5a]/15 text-[#269a5a]">
                <KeyRound className="size-5" />
              </div>
              <h1 className="mt-4 text-[20px] font-semibold tracking-tight">
                Password updated
              </h1>
              <p className="mt-1.5 text-[13.5px] text-[#57544D] dark:text-[#A1A1A1]">
                Taking you to your profile...
              </p>
            </div>
          ) : (
            <>
              <div className="flex flex-col items-center text-center">
                <div className="grid size-12 place-items-center rounded-2xl bg-[#161513]/[0.05] text-[#9381FF] dark:bg-white/[0.08] dark:text-[#B8B8FF]">
                  <KeyRound className="size-5" />
                </div>
                <h1 className="mt-4 text-[22px] font-semibold tracking-tight">
                  Set new password
                </h1>
                <p className="mt-1 text-[13px] text-[#57544D] dark:text-[#A1A1A1]">
                  Updating password for{" "}
                  <span className="font-medium text-[#161513] dark:text-white">
                    {userEmail}
                  </span>
                </p>
              </div>

              <form onSubmit={handleSubmit} className="mt-6 space-y-3.5">
                <div>
                  <label
                    htmlFor="new-password"
                    className="mb-1.5 block px-1 text-[12px] font-medium text-[#57544D] dark:text-[#A1A1A1]"
                  >
                    New password
                  </label>
                  <div className="relative flex items-center rounded-2xl bg-[#161513]/[0.045] ring-1 ring-inset ring-transparent focus-within:bg-white focus-within:ring-[#161513]/30 dark:bg-black/60 dark:focus-within:bg-black dark:focus-within:ring-white/30">
                    <input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      required
                      minLength={8}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="At least 8 characters"
                      autoComplete="new-password"
                      className="h-11 w-full bg-transparent px-4 pr-11 text-[14px] text-[#161513] outline-none placeholder:text-[#57544D]/60 dark:text-white dark:placeholder:text-[#A1A1A1]/50"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((s) => !s)}
                      aria-label={showPassword ? "Hide password" : "Show password"}
                      className="absolute right-2 grid size-8 cursor-pointer place-items-center rounded-full text-[#57544D] hover:bg-[#161513]/[0.06] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08]"
                    >
                      {showPassword ? (
                        <EyeOff className="size-4" />
                      ) : (
                        <Eye className="size-4" />
                      )}
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirm-password"
                    className="mb-1.5 block px-1 text-[12px] font-medium text-[#57544D] dark:text-[#A1A1A1]"
                  >
                    Confirm password
                  </label>
                  <input
                    id="confirm-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={8}
                    value={confirm}
                    onChange={(e) => setConfirm(e.target.value)}
                    placeholder="Re-enter password"
                    autoComplete="new-password"
                    className="h-11 w-full rounded-2xl bg-[#161513]/[0.045] px-4 text-[14px] text-[#161513] outline-none ring-1 ring-inset ring-transparent placeholder:text-[#57544D]/60 focus:bg-white focus:ring-[#161513]/30 dark:bg-black/60 dark:text-white dark:placeholder:text-[#A1A1A1]/50 dark:focus:bg-black dark:focus:ring-white/30"
                  />
                </div>

                {error && (
                  <p role="alert" className="px-1 text-[12.5px] text-[#E5484D]">
                    {error}
                  </p>
                )}

                <button
                  type="submit"
                  disabled={busy}
                  className="mt-2 flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-full bg-[#161513] text-[14px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-wait dark:bg-white dark:text-black"
                >
                  {busy ? (
                    <>
                      <LiquidDots size="xs" className="text-current" />
                      <span>Updating</span>
                    </>
                  ) : (
                    "Update password"
                  )}
                </button>
              </form>
            </>
          )}
        </div>
      </Container>
    </section>
  );
}
