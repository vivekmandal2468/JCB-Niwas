import { cleanDtuDisplayName } from "@/lib/dtu";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@/lib/supabase/server";
import { getDailyTicketLimit } from "@/lib/tickets";

export const TICKET_SELECT = `
  id,
  author_id,
  title,
  description,
  category,
  floor,
  spot,
  photo_path,
  status,
  reopen_count,
  upvote_count,
  admin_note,
  admin_note_by,
  admin_note_at,
  resolved_by,
  resolved_at,
  closed_at,
  created_at,
  updated_at,
  author:profiles!tickets_author_id_fkey(
    id,
    full_name,
    roll_no,
    branch,
    room_no,
    avatar_url
  )
`;

/**
 * Verifies the current request has an authenticated user and returns their SSR client + role.
 */
export async function getAuthenticatedResident() {
  const supabase = await createClient();
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return { ok: false, status: 401, error: "Not authenticated" };
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  return {
    ok: true,
    supabase,
    user,
    role: profile?.role ?? "student",
  };
}

/**
 * Computes how many tickets the user has raised in the rolling 24h window.
 */
export async function getDailyTicketQuota(supabase, userId, userEmail = "") {
  const windowStart = new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
  const limit = getDailyTicketLimit(userEmail);

  const { data } = await supabase
    .from("tickets")
    .select("created_at")
    .eq("author_id", userId)
    .gte("created_at", windowStart)
    .order("created_at", { ascending: true });

  const recent = Array.isArray(data) ? data : [];
  const used = recent.length;
  const remaining = Math.max(0, limit - used);
  const oldestAt = recent[0]?.created_at
    ? new Date(recent[0].created_at).getTime()
    : null;
  const nextSlotAt =
    remaining === 0 && oldestAt
      ? new Date(oldestAt + 24 * 60 * 60 * 1000).toISOString()
      : null;

  return {
    limit,
    used,
    remaining,
    nextSlotAt,
  };
}

/**
 * Attaches viewer_has_upvoted to a list of ticket rows in one batched query.
 */
export async function attachViewerUpvoteState(supabase, userId, tickets) {
  if (!Array.isArray(tickets) || tickets.length === 0) return [];

  const ticketIds = tickets.map((t) => t.id);
  const { data: upvotes } = await supabase
    .from("ticket_upvotes")
    .select("ticket_id")
    .eq("user_id", userId)
    .in("ticket_id", ticketIds);

  const upvotedSet = new Set((upvotes ?? []).map((row) => row.ticket_id));

  return tickets.map((ticket) => {
    const cleanAuthorName = ticket.author?.full_name
      ? cleanDtuDisplayName(ticket.author.full_name)
      : ticket.author?.full_name;
    return {
      ...ticket,
      author: ticket.author
        ? { ...ticket.author, full_name: cleanAuthorName }
        : ticket.author,
      viewer_has_upvoted: upvotedSet.has(ticket.id),
    };
  });
}

/**
 * Fetches pending ticket reports grouped by ticket for the Super Admin Reported tab.
 */
export async function fetchPendingReportsGrouped() {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("ticket_reports")
      .select(
        `
        id,
        ticket_id,
        reason,
        status,
        created_at,
        reporter:profiles!ticket_reports_reporter_id_fkey(id, full_name, roll_no),
        ticket:tickets!ticket_reports_ticket_id_fkey(
          id,
          title,
          description,
          category,
          floor,
          spot,
          photo_path,
          status,
          created_at,
          author:profiles!tickets_author_id_fkey(id, full_name, roll_no, room_no)
        )
      `
      )
      .eq("status", "pending")
      .order("created_at", { ascending: false });

    if (error || !Array.isArray(data)) {
      return [];
    }

    const byTicket = new Map();
    for (const row of data) {
      if (!row.ticket) continue;
      if (!byTicket.has(row.ticket_id)) {
        byTicket.set(row.ticket_id, {
          ticket: row.ticket,
          reports: [],
        });
      }
      byTicket.get(row.ticket_id).reports.push({
        id: row.id,
        reason: row.reason,
        created_at: row.created_at,
        reporter: row.reporter,
      });
    }

    return Array.from(byTicket.values());
  } catch {
    return [];
  }
}
