import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { AdminPortal } from "@/components/admin-portal";
import { Loader } from "@/components/loader";
import { fetchDirectoryContactsUncached } from "@/lib/directory";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";

export const metadata = {
  title: "Admin · JCB Niwas",
  description:
    "Manage JCB Hostel Student Council, Complaint Contacts, Hostel Staff, and Resident roles.",
  robots: { index: false, follow: false },
};

const ROLE_WEIGHT = { super_admin: 0, admin: 1, student: 2 };

async function AdminContent() {
  // With cacheComponents + partialPrefetching, opt this auth-gated branch out of prerender.
  await io();

  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    if (gate.status === 401) {
      redirect("/login?next=/admin");
    }
    redirect("/profile");
  }

  const admin = createAdminClient();
  const [directoryResult, residentsResult, allowlistResult] = await Promise.all([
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
          .select("email, role, note, created_at")
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  const sortedResidents = [...(residentsResult.data ?? [])].sort(
    (a, b) => (ROLE_WEIGHT[a.role] ?? 9) - (ROLE_WEIGHT[b.role] ?? 9),
  );

  return (
    <AdminPortal
      currentProfile={gate.profile}
      initialContacts={directoryResult.contacts}
      initialTableReady={directoryResult.tableReady}
      initialTableError={directoryResult.tableError}
      initialResidents={sortedResidents}
      initialAllowlist={allowlistResult.data ?? []}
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
