import { TICKET_PHOTO_BUCKET } from "@/lib/tickets";

export const DEFAULT_PRUNE_PHOTOS_DAYS = 30;
export const DEFAULT_PRUNE_REPORTS_DAYS = 30;
export const DEFAULT_PURGE_CLOSED_DAYS = 180;

function cutoffIso(days) {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

/**
 * Summarizes current ticket / storage volume and stale records eligible for cleanup.
 */
export async function getCleanupOverview(admin) {
  const photosCutoff = cutoffIso(DEFAULT_PRUNE_PHOTOS_DAYS);
  const reportsCutoff = cutoffIso(DEFAULT_PRUNE_REPORTS_DAYS);
  const closedCutoff = cutoffIso(DEFAULT_PURGE_CLOSED_DAYS);

  const [
    totalTicketsRes,
    closedTicketsRes,
    photosStoredRes,
    staleClosedPhotosRes,
    oldClosedTicketsRes,
    oldDismissedReportsRes,
  ] = await Promise.all([
    admin.from("tickets").select("id", { count: "exact", head: true }),
    admin
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("status", "closed"),
    admin
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .not("photo_path", "is", null),
    admin
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("status", "closed")
      .not("photo_path", "is", null)
      .lte("closed_at", photosCutoff),
    admin
      .from("tickets")
      .select("id", { count: "exact", head: true })
      .eq("status", "closed")
      .lte("closed_at", closedCutoff),
    admin
      .from("ticket_reports")
      .select("id", { count: "exact", head: true })
      .eq("status", "dismissed")
      .lte("dismissed_at", reportsCutoff),
  ]);

  return {
    totalTickets: totalTicketsRes.count ?? 0,
    closedTickets: closedTicketsRes.count ?? 0,
    photosStored: photosStoredRes.count ?? 0,
    staleClosedPhotos: staleClosedPhotosRes.count ?? 0,
    oldClosedTickets: oldClosedTicketsRes.count ?? 0,
    oldDismissedReports: oldDismissedReportsRes.count ?? 0,
    thresholds: {
      prunePhotosDays: DEFAULT_PRUNE_PHOTOS_DAYS,
      pruneReportsDays: DEFAULT_PRUNE_REPORTS_DAYS,
      purgeClosedDays: DEFAULT_PURGE_CLOSED_DAYS,
    },
  };
}

/**
 * Deletes stale ticket photos from Supabase Storage and prunes old closed tickets
 * and dismissed reports to preserve free-tier database and storage quotas.
 */
export async function runQuotaCleanup(
  admin,
  {
    prunePhotosDays = DEFAULT_PRUNE_PHOTOS_DAYS,
    pruneDismissedReportsDays = DEFAULT_PRUNE_REPORTS_DAYS,
    purgeClosedTicketsDays = DEFAULT_PURGE_CLOSED_DAYS,
  } = {},
) {
  const photosCutoff = cutoffIso(prunePhotosDays);
  const reportsCutoff = cutoffIso(pruneDismissedReportsDays);
  const closedCutoff = cutoffIso(purgeClosedTicketsDays);

  // 1. Delete Storage photos on closed tickets past the photo retention window
  let prunedPhotos = 0;
  const { data: stalePhotoRows } = await admin
    .from("tickets")
    .select("id, photo_path")
    .eq("status", "closed")
    .not("photo_path", "is", null)
    .lte("closed_at", photosCutoff)
    .limit(200);

  if (Array.isArray(stalePhotoRows) && stalePhotoRows.length > 0) {
    const paths = stalePhotoRows.map((r) => r.photo_path).filter(Boolean);
    const ids = stalePhotoRows.map((r) => r.id);

    if (paths.length > 0) {
      await admin.storage
        .from(TICKET_PHOTO_BUCKET)
        .remove(paths)
        .catch(() => {});
    }

    const { error: clearErr } = await admin
      .from("tickets")
      .update({ photo_path: null })
      .in("id", ids);

    if (!clearErr) {
      prunedPhotos = stalePhotoRows.length;
    }
  }

  // 2. Purge dismissed reports past retention window
  let prunedDismissedReports = 0;
  const { data: oldReports } = await admin
    .from("ticket_reports")
    .select("id")
    .eq("status", "dismissed")
    .lte("dismissed_at", reportsCutoff)
    .limit(500);

  if (Array.isArray(oldReports) && oldReports.length > 0) {
    const { error: repDelErr } = await admin
      .from("ticket_reports")
      .delete()
      .in(
        "id",
        oldReports.map((r) => r.id),
      );
    if (!repDelErr) {
      prunedDismissedReports = oldReports.length;
    }
  }

  // 3. Purge closed tickets past semester retention window (and any remaining photos)
  let purgedClosedTickets = 0;
  const { data: oldClosed } = await admin
    .from("tickets")
    .select("id, photo_path")
    .eq("status", "closed")
    .lte("closed_at", closedCutoff)
    .limit(200);

  if (Array.isArray(oldClosed) && oldClosed.length > 0) {
    const remainingPaths = oldClosed.map((r) => r.photo_path).filter(Boolean);
    if (remainingPaths.length > 0) {
      await admin.storage
        .from(TICKET_PHOTO_BUCKET)
        .remove(remainingPaths)
        .catch(() => {});
    }

    const { error: ticketDelErr } = await admin
      .from("tickets")
      .delete()
      .in(
        "id",
        oldClosed.map((r) => r.id),
      );
    if (!ticketDelErr) {
      purgedClosedTickets = oldClosed.length;
    }
  }

  // 4. Purge expired announcements older than 30 days (skip safely if table absent)
  let prunedAnnouncements = 0;
  try {
    const { data: oldAnnouncements } = await admin
      .from("announcements")
      .select("id")
      .not("expires_at", "is", null)
      .lte("expires_at", reportsCutoff)
      .limit(200);

    if (Array.isArray(oldAnnouncements) && oldAnnouncements.length > 0) {
      const { error: annDelErr } = await admin
        .from("announcements")
        .delete()
        .in(
          "id",
          oldAnnouncements.map((a) => a.id),
        );
      if (!annDelErr) {
        prunedAnnouncements = oldAnnouncements.length;
      }
    }
  } catch {
    // Ignore if announcements table isn't initialized yet
  }

  return {
    prunedPhotos,
    prunedDismissedReports,
    purgedClosedTickets,
    prunedAnnouncements,
  };
}

/**
 * Clears student room numbers once per academic year so returning residents
 * re-enter their updated room allocation.
 */
export async function resetStudentRooms(admin) {
  const { data, error } = await admin
    .from("profiles")
    .update({ room_no: "" })
    .eq("role", "student")
    .neq("room_no", "")
    .select("id");

  if (error) {
    throw error;
  }

  return data?.length ?? 0;
}
