import { unstable_cache } from "next/cache";
import { createAdminClient } from "@/lib/supabase/admin";
import {
  DIRECTORY_CONTACTS,
  HOSTEL_STAFF,
  MAINTENANCE_CONTACTS,
  STUDENT_COUNCIL,
} from "@/lib/hostel-data";

export const DIRECTORY_CACHE_TAG = "directory-contacts";

export function groupDirectoryContacts(rows = []) {
  const studentCouncil = rows.filter((c) => c.category === "STUDENT_COUNCIL");
  const maintenanceContacts = rows.filter((c) => c.category === "MAINTENANCE");
  const hostelStaff = rows.filter(
    (c) => c.category === "ATTENDANT" || c.category === "ADMINISTRATION",
  );

  return { studentCouncil, maintenanceContacts, hostelStaff };
}

/**
 * Fetches directory contacts directly from Supabase (non-cached, for /admin).
 * Falls back cleanly to static seed data if directory_contacts table isn't created yet.
 */
export async function fetchDirectoryContactsUncached() {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("directory_contacts")
      .select(
        "id, category, role_title, person_name, phone_number, shift_or_room, sort_order",
      )
      .order("sort_order", { ascending: true })
      .order("created_at", { ascending: true });

    if (error || !Array.isArray(data)) {
      return {
        contacts: DIRECTORY_CONTACTS.map((c, idx) => ({
          ...c,
          sort_order: (idx + 1) * 10,
        })),
        tableReady: false,
        tableError: error?.message || "directory_contacts table not initialized.",
      };
    }

    return {
      contacts: data,
      tableReady: true,
      tableError: null,
    };
  } catch (err) {
    return {
      contacts: DIRECTORY_CONTACTS.map((c, idx) => ({
        ...c,
        sort_order: (idx + 1) * 10,
      })),
      tableReady: false,
      tableError:
        err instanceof Error ? err.message : "Could not connect to directory_contacts.",
    };
  }
}

/**
 * Cached live directory loader for the public Home Page (`/`).
 * Invalidated on Admin/Super Admin edits via revalidateTag / revalidatePath.
 */
export const getDirectoryData = unstable_cache(
  async () => {
    const { contacts, tableReady } = await fetchDirectoryContactsUncached();
    if (!tableReady || contacts.length === 0) {
      return {
        studentCouncil: STUDENT_COUNCIL,
        maintenanceContacts: MAINTENANCE_CONTACTS,
        hostelStaff: HOSTEL_STAFF,
        source: "fallback",
      };
    }

    const grouped = groupDirectoryContacts(contacts);
    return {
      studentCouncil:
        grouped.studentCouncil.length > 0 ? grouped.studentCouncil : STUDENT_COUNCIL,
      maintenanceContacts:
        grouped.maintenanceContacts.length > 0
          ? grouped.maintenanceContacts
          : MAINTENANCE_CONTACTS,
      hostelStaff:
        grouped.hostelStaff.length > 0 ? grouped.hostelStaff : HOSTEL_STAFF,
      source: "supabase",
    };
  },
  [DIRECTORY_CACHE_TAG],
  { tags: [DIRECTORY_CACHE_TAG], revalidate: 60 },
);
