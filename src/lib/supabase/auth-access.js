import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { isDtuEmail, normalizeEmail, parseDtuEmail } from "@/lib/dtu";

const PRIVILEGED_ROLES = new Set(["admin", "super_admin"]);

/**
 * Checks whether an email may sign up or log in to JCB Niwas.
 * Students must use @dtu.ac.in; non-DTU emails are allowed only if
 * already promoted in profiles or pre-listed in admin_allowlist.
 */
export async function checkAuthEmailAccess(email) {
  const normalized = normalizeEmail(email);
  if (!normalized || !normalized.includes("@")) {
    return {
      allowed: false,
      isDtu: false,
      preapprovedRole: null,
      reason: "Please enter a valid email address.",
    };
  }

  // Fast-path: DTU student emails are always allowed without waiting on admin_allowlist
  if (isDtuEmail(normalized)) {
    return {
      allowed: true,
      isDtu: true,
      preapprovedRole: null,
      reason: null,
    };
  }

  const admin = createAdminClient();

  const [{ data: allowRow }, { data: profileRow }] = await Promise.all([
    admin
      .from("admin_allowlist")
      .select("role")
      .eq("email", normalized)
      .maybeSingle(),
    admin.from("profiles").select("role").eq("email", normalized).maybeSingle(),
  ]);

  const preapprovedRole =
    (profileRow && PRIVILEGED_ROLES.has(profileRow.role)
      ? profileRow.role
      : null) ??
    (allowRow && PRIVILEGED_ROLES.has(allowRow.role) ? allowRow.role : null);

  if (preapprovedRole) {
    return {
      allowed: true,
      isDtu: false,
      preapprovedRole,
      reason: null,
    };
  }

  return {
    allowed: false,
    isDtu: false,
    preapprovedRole: null,
    reason:
      "Only @dtu.ac.in student emails are allowed (except authorized Admins).",
  };
}

/**
 * Enforces DTU/Admin access and enriches profiles with name, roll_no, branch,
 * and avatar extracted from the DTU email + OAuth metadata.
 */
export async function syncUserProfile(user, extra = {}) {
  if (!user?.id || !user?.email) {
    return { allowed: false, profile: null };
  }

  const admin = createAdminClient();
  const normalizedEmail = normalizeEmail(user.email);
  const access = await checkAuthEmailAccess(normalizedEmail);

  if (!access.allowed) {
    // Reject unauthorized non-DTU OAuth/new accounts immediately
    await admin.auth.admin.deleteUser(user.id).catch(() => {});
    return {
      allowed: false,
      profile: null,
      reason: access.reason,
    };
  }

  const parsed = parseDtuEmail(normalizedEmail, {
    ...user.user_metadata,
    ...extra,
  });

  const { data: existing } = await admin
    .from("profiles")
    .select("id, full_name, roll_no, branch, room_no, avatar_url, role")
    .eq("id", user.id)
    .maybeSingle();

  // Preserve custom user edits; only elevate role from student when allowlisted
  let nextRole = existing?.role ?? "student";
  if (access.preapprovedRole === "super_admin") {
    nextRole = "super_admin";
  } else if (access.preapprovedRole === "admin" && nextRole === "student") {
    nextRole = "admin";
  }

  const metaRoomNo = String(
    extra.room_no ?? user.user_metadata?.room_no ?? ""
  ).trim();

  const storedName = existing?.full_name?.trim() || "";
  const isUnspacedStoredMatch =
    parsed.isDtu &&
    storedName &&
    !/\s/.test(storedName) &&
    parsed.emailFormattedName.includes(" ") &&
    storedName.toLowerCase() === parsed.nameSlug.toLowerCase();

  const payload = {
    id: user.id,
    email: normalizedEmail,
    full_name:
      (isUnspacedStoredMatch ? parsed.emailFormattedName : storedName) ||
      parsed.fullName ||
      "",
    roll_no: existing?.roll_no || parsed.rollNo || "",
    branch: existing?.branch || parsed.branch || "",
    room_no: existing?.room_no || metaRoomNo || "",
    avatar_url: parsed.avatarUrl || existing?.avatar_url || null,
    role: nextRole,
  };

  const { data: profile, error } = await admin
    .from("profiles")
    .upsert(payload, { onConflict: "id" })
    .select()
    .single();

  if (error) {
    throw error;
  }

  return { allowed: true, profile };
}

/**
 * Verifies the current authenticated session has admin (or super_admin) role.
 */
export async function requireStaffProfile(minRole = "admin") {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, status: 401, error: "Not authenticated", user: null, profile: null };
  }

  const admin = createAdminClient();
  const { data: profile, error: profileError } = await admin
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  if (profileError || !profile) {
    return {
      ok: false,
      status: 403,
      error: "Resident profile not found.",
      user,
      profile: null,
    };
  }

  const isSuper = profile.role === "super_admin";
  const isAdmin = isSuper || profile.role === "admin";

  if (minRole === "super_admin" && !isSuper) {
    return {
      ok: false,
      status: 403,
      error: "Super Admin access required.",
      user,
      profile,
    };
  }

  if (!isAdmin) {
    return {
      ok: false,
      status: 403,
      error: "Admin access required.",
      user,
      profile,
    };
  }

  return { ok: true, status: 200, error: null, user, profile };
}
