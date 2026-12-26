import { NextResponse } from "next/server";
import { Resend } from "resend";
import { getTicketPhotoUrl } from "@/lib/image-compress";
import { getSiteUrl } from "@/lib/site";
import { createAdminClient } from "@/lib/supabase/admin";
import { runQuotaCleanup } from "@/lib/supabase/cleanup";
import { getTicketCategoryLabel, getTicketFloorLabel } from "@/lib/tickets";

/**
 * Scheduled lifecycle endpoint (protected by CRON_SECRET):
 * 1. Auto-closes tickets resolved > 24h ago without student rejection.
 * 2. Emails Hostel Warden via Resend once per ticket that crosses 3 days (72h) unresolved.
 * 3. Cleans up stale photos, dismissed reports, expired announcements, and old closed tickets.
 */
export async function POST(request) {
  const secret = process.env.CRON_SECRET;
  const authHeader = request.headers.get("authorization") || "";
  if (!secret || authHeader !== `Bearer ${secret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const admin = createAdminClient();
  const now = new Date();
  const cutoff24h = new Date(now.getTime() - 24 * 60 * 60 * 1000).toISOString();
  const cutoff72h = new Date(now.getTime() - 72 * 60 * 60 * 1000).toISOString();

  // 1. Auto-close unverified resolved tickets after 24 hours
  const { data: closedRows, error: closeError } = await admin
    .from("tickets")
    .update({ status: "closed", closed_at: now.toISOString() })
    .eq("status", "resolved")
    .lte("resolved_at", cutoff24h)
    .select("id");

  if (closeError) {
    return NextResponse.json({ error: closeError.message }, { status: 500 });
  }

  // 2. Escalate live tickets older than 3 days (72h) once
  let escalatedCount = 0;
  const resendKey = process.env.RESEND_API_KEY;
  const wardenEmail = process.env.WARDEN_EMAIL;

  if (resendKey && wardenEmail) {
    const { data: overdue } = await admin
      .from("tickets")
      .select(
        `
        id,
        title,
        description,
        category,
        floor,
        spot,
        photo_path,
        created_at,
        author:profiles!tickets_author_id_fkey(full_name, roll_no, room_no)
      `
      )
      .in("status", ["open", "reopened"])
      .is("warden_escalated_at", null)
      .lte("created_at", cutoff72h)
      .limit(20);

    if (Array.isArray(overdue) && overdue.length > 0) {
      const resend = new Resend(resendKey);
      const fromEmail =
        process.env.RESEND_FROM_EMAIL || "JCB Niwas <noreply@jcb-niwas.me>";
      const siteUrl = getSiteUrl();

      for (const ticket of overdue) {
        const photoUrl = getTicketPhotoUrl(ticket.photo_path);
        const { error: mailError } = await resend.emails.send({
          from: fromEmail,
          to: wardenEmail,
          subject: `[3d+ Escalation] ${ticket.title}`,
          text: [
            `A hostel issue has remained unresolved for over 3 days (72+ hours):`,
            ``,
            `Title: ${ticket.title}`,
            `Category: ${getTicketCategoryLabel(ticket.category)}`,
            `Location: ${getTicketFloorLabel(ticket.floor)} · ${ticket.spot}`,
            `Reported by: ${ticket.author?.full_name || "Resident"} (${ticket.author?.roll_no || "DTU"}, Room ${ticket.author?.room_no || "N/A"})`,
            `Details: ${ticket.description}`,
            photoUrl ? `Photo: ${photoUrl}` : null,
            `Feed link: ${siteUrl}/feed`,
          ]
            .filter(Boolean)
            .join("\n"),
        });

        if (!mailError) {
          await admin
            .from("tickets")
            .update({ warden_escalated_at: now.toISOString() })
            .eq("id", ticket.id);
          escalatedCount += 1;
        }
      }
    }
  }

  const cleanup = await runQuotaCleanup(admin);

  return NextResponse.json({
    ok: true,
    autoClosed: closedRows?.length ?? 0,
    escalatedToWarden: escalatedCount,
    cleanup,
  });
}
