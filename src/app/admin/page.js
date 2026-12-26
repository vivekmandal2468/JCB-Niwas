import { Suspense } from "react";
import { redirect } from "next/navigation";
import { fetchActiveAnnouncements } from "@/app/api/announcements/route";
import { AdminPortal } from "@/components/admin-portal";
import { Loader } from "@/components/loader";
import { fetchDirectoryContactsUncached } from "@/lib/directory";
import { fetchWhatsappCommunityUrlUncached } from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";
import { getCleanupOverview } from "@/lib/supabase/cleanup";
import { fetchPendingReportsGrouped } from "@/lib/supabase/tickets";

export const metadata = {
  title: "Admin · JCB Niwas",
  description:
    "Manage JCB Hostel Student Council, Complaint Contacts, Hostel Staff, and Resident roles.",
  robots: { index: false, follow: false },
};

const ROLE_WEIGHT = { super_admin: 0, admin: 1, student: 2 };

async function AdminContent() {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    if (gate.status === 401) {
      redirect("/login?next=/admin");
    }
    redirect("/profile");
  }

  const admin = createAdminClient();
  const [
    directoryResult,
    residentsResult,
    allowlistResult,
    whatsappResult,
    reportsResult,
    cleanupOverview,
    feedbackResult,
    announcementsResult,
  ] = await Promise.all([
    fetchDirectoryContactsUncached(),
    admin
      .from("profiles")
      .select(
        "id, email, full_name, roll_no, branch, room_no, phone, avatar_url, role, created_at",
      )
      .order("created_at", { ascending: false }),
    gate.profile.role === "super_admin"
      ? admin
          .from("admin_allowlist")
          .select("email, role")
          .order("email", { ascending: true })
      : Promise.resolve({ data: [] }),
    fetchWhatsappCommunityUrlUncached(),
    fetchPendingReportsGrouped(),
    gate.profile.role === "super_admin"
      ? getCleanupOverview(admin).catch(() => null)
      : Promise.resolve(null),
    gate.profile.role === "super_admin"
      ? admin
          .from("feature_requests")
          .select(
            `
            id,
            category,
            message,
            status,
            created_at,
            author:profiles!feature_requests_author_id_fkey(id, full_name, email, roll_no, room_no)
          `,
          )
          .order("created_at", { ascending: false })
          .limit(100)
      : Promise.resolve({ data: [], error: null }),
    fetchActiveAnnouncements(admin).catch(() => ({
      tableReady: false,
      announcements: [],
    })),
  ]);

  const sortedResidents = [...(residentsResult.data ?? [])].sort(
    (a, b) => (ROLE_WEIGHT[a.role] ?? 9) - (ROLE_WEIGHT[b.role] ?? 9),
  );
  const feedbackReady = !feedbackResult?.error;

  return (
    <AdminPortal
      currentProfile={gate.profile}
      initialContacts={directoryResult.contacts}
      initialTableReady={directoryResult.tableReady}
      initialTableError={directoryResult.tableError}
      initialResidents={sortedResidents}
      initialAllowlist={allowlistResult.data ?? []}
      initialWhatsappUrl={whatsappResult.url}
      initialReports={reportsResult}
      initialCleanupOverview={cleanupOverview}
      initialFeedbackItems={feedbackReady ? (feedbackResult.data ?? []) : []}
      initialFeedbackReady={feedbackReady}
      initialAnnouncements={announcementsResult?.announcements ?? []}
      initialAnnouncementsReady={announcementsResult?.tableReady !== false}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <Loader variant="section" label="Loading admin workspace..." />
        </div>
      }
    >
      <AdminContent />
    </Suspense>
  );
}
