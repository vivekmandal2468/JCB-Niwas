"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/container";
import { Heading } from "@/components/heading";
import { LiquidDots } from "@/components/loader";
import { getTicketPhotoUrl } from "@/lib/image-compress";
import { playCue } from "@/lib/sound";
import { getTicketCategoryLabel, getTicketFloorLabel } from "@/lib/tickets";

const EASE = [0.22, 1, 0.36, 1];

const TABS = [
  { id: "council", label: "Student Council" },
  { id: "maintenance", label: "Complaint Contacts" },
  { id: "staff", label: "Hostel Staff" },
  { id: "residents", label: "Residents & Details" },
  { id: "community", label: "Community Link" },
  { id: "reported", label: "Reported", superAdminOnly: true },
];

const ROLE_STYLES = {
  super_admin:
    "bg-[#161513] text-white dark:bg-white dark:text-black",
  admin:
    "bg-[#FFDD00] text-black dark:bg-[#C084FC]/20 dark:text-[#E9D5FF] dark:ring-1 dark:ring-inset dark:ring-[#C084FC]/35",
  student:
    "bg-[#161513]/[0.06] text-[#57544D] dark:bg-white/[0.08] dark:text-[#A1A1A1]",
};

const ROLE_LABELS = {
  super_admin: "Super Admin",
  admin: "Admin",
  student: "Student",
};

const INPUT_CLASS =
  "h-10 w-full rounded-xl bg-[#161513]/[0.04] px-3.5 text-[13px] text-[#161513] outline-none ring-1 ring-inset ring-[#161513]/[0.08] transition-[background-color,box-shadow] placeholder:text-[#57544D]/60 focus:bg-white focus:ring-[#161513]/30 dark:bg-black/60 dark:text-white dark:ring-white/[0.1] dark:placeholder:text-[#A1A1A1]/50 dark:focus:bg-black dark:focus:ring-white/30";

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "JC";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
}

function getEmptyContactForm(tabId) {
  if (tabId === "council") {
    return {
      category: "STUDENT_COUNCIL",
      role_title: "",
      person_name: "",
      phone_number: "",
      shift_or_room: "",
      sort_order: 110,
    };
  }
  if (tabId === "maintenance") {
    return {
      category: "MAINTENANCE",
      role_title: "",
      person_name: "",
      phone_number: "",
      shift_or_room: "",
      sort_order: 80,
    };
  }
  return {
    category: "ATTENDANT",
    role_title: "",
    person_name: "",
    phone_number: "",
    shift_or_room: "",
    sort_order: 60,
  };
}

function getFieldLabels(category) {
  if (category === "STUDENT_COUNCIL") {
    return {
      role: "Council Post",
      rolePlaceholder: "e.g. Mess Secretary",
      name: "Student Name",
      namePlaceholder: "e.g. Mr. Ayush Thakur",
      meta: "Room & Roll No",
      metaPlaceholder: "e.g. Room 225 • 24/CS/128",
    };
  }
  if (category === "MAINTENANCE") {
    return {
      role: "Service Title",
      rolePlaceholder: "e.g. Electrician (Day)",
      name: "Contact / Person Name",
      namePlaceholder: "e.g. Muktadar Ali",
      meta: "Hours / Coverage",
      metaPlaceholder: "e.g. 9:00 AM – 5:00 PM (Rest: Sat)",
    };
  }
  return {
    role: "Staff Title",
    rolePlaceholder: "e.g. Morning Attendant",
    name: "Staff Name",
    namePlaceholder: "e.g. Sumit Kumar",
    meta: "Shift / Office",
    metaPlaceholder: "e.g. 8:00 AM – 4:00 PM (Rest: Sun)",
  };
}

export function AdminPortal({
  currentProfile,
  initialContacts,
  initialTableReady,
  initialTableError,
  initialResidents,
  initialAllowlist = [],
  initialWhatsappUrl = "",
  initialReports = [],
}) {
  const router = useRouter();
  const reduced = !!useReducedMotion();
  const isSuperAdmin = currentProfile?.role === "super_admin";

  const [activeTab, setActiveTab] = useState("council");
  const [contacts, setContacts] = useState(initialContacts ?? []);
  const [tableReady] = useState(initialTableReady);
  const [residents, setResidents] = useState(initialResidents ?? []);
  const [allowlist, setAllowlist] = useState(initialAllowlist ?? []);

  const [banner, setBanner] = useState(null);

  // Directory Editor States
  const [editingContactId, setEditingContactId] = useState(null);
  const [contactDraft, setContactDraft] = useState(null);
  const [addingForTab, setAddingForTab] = useState(false);
  const [newContactDraft, setNewContactDraft] = useState(
    getEmptyContactForm("council"),
  );
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyContactId, setBusyContactId] = useState(null);

  // Residents Editor States
  const [residentQuery, setResidentQuery] = useState("");
  const [editingResidentId, setEditingResidentId] = useState(null);
  const [residentDraft, setResidentDraft] = useState(null);
  const [busyResidentId, setBusyResidentId] = useState(null);

  // Super Admin Allowlist States
  const [allowEmail, setAllowEmail] = useState("");
  const [allowNote, setAllowNote] = useState("");
  const [allowBusy, setAllowBusy] = useState(false);

  // Community WhatsApp Link States (Admin & Super Admin)
  const [whatsappUrl, setWhatsappUrl] = useState(initialWhatsappUrl);
  const [whatsappBusy, setWhatsappBusy] = useState(false);

  // Reported Posts States (Super Admin)
  const [reportedItems, setReportedItems] = useState(initialReports);
  const [busyReportTicketId, setBusyReportTicketId] = useState(null);

  const visibleTabs = useMemo(
    () => TABS.filter((t) => !t.superAdminOnly || isSuperAdmin),
    [isSuperAdmin],
  );

  const tabCounts = useMemo(() => {
    return {
      council: contacts.filter((c) => c.category === "STUDENT_COUNCIL").length,
      maintenance: contacts.filter((c) => c.category === "MAINTENANCE").length,
      staff: contacts.filter(
        (c) => c.category === "ATTENDANT" || c.category === "ADMINISTRATION",
      ).length,
      residents: residents.length,
      community: whatsappUrl ? 1 : 0,
      reported: reportedItems.length,
    };
  }, [contacts, residents, whatsappUrl, reportedItems]);

  const visibleContacts = useMemo(() => {
    const filterFn =
      activeTab === "council"
        ? (c) => c.category === "STUDENT_COUNCIL"
        : activeTab === "maintenance"
          ? (c) => c.category === "MAINTENANCE"
          : (c) =>
              c.category === "ATTENDANT" || c.category === "ADMINISTRATION";

    return [...contacts]
      .filter(filterFn)
      .sort((a, b) => (a.sort_order ?? 100) - (b.sort_order ?? 100));
  }, [contacts, activeTab]);

  const filteredResidents = useMemo(() => {
    const q = residentQuery.trim().toLowerCase();
    if (!q) return residents;
    return residents.filter((r) =>
      [r.full_name, r.email, r.roll_no, r.branch, r.room_no, r.phone, r.role]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(q)),
    );
  }, [residents, residentQuery]);

  function notifyBanner(type, text, cue = type === "error" ? "error" : "success") {
    setBanner({ type, text });
    playCue(cue, { emphasis: "subtle" });
  }

  function switchTab(nextTab) {
    setActiveTab(nextTab);
    setBanner(null);
    setEditingContactId(null);
    setContactDraft(null);
    setAddingForTab(false);
    setConfirmDeleteId(null);
    setNewContactDraft(getEmptyContactForm(nextTab));
  }

  async function handleAddContact(e) {
    e.preventDefault();
    if (busyContactId || !tableReady) return;
    setBusyContactId("new");
    setBanner(null);

    try {
      const res = await fetch("/api/admin/directory", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newContactDraft),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.contact) {
        throw new Error(data?.error || "Could not add contact.");
      }

      setContacts((prev) => [...prev, data.contact]);
      setAddingForTab(false);
      setNewContactDraft(getEmptyContactForm(activeTab));
      notifyBanner("success", `Added ${data.contact.person_name} — Home Page updated.`);
      router.refresh();
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not add contact.");
    } finally {
      setBusyContactId(null);
    }
  }

  async function handleSaveContact(e) {
    e.preventDefault();
    if (!contactDraft || busyContactId || !tableReady) return;
    setBusyContactId(contactDraft.id);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/directory", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(contactDraft),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.contact) {
        throw new Error(data?.error || "Could not update contact.");
      }

      setContacts((prev) =>
        prev.map((c) => (c.id === data.contact.id ? data.contact : c)),
      );
      setEditingContactId(null);
      setContactDraft(null);
      notifyBanner("success", `Updated ${data.contact.person_name} — live on Home Page.`);
      router.refresh();
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not update contact.");
    } finally {
      setBusyContactId(null);
    }
  }

  async function handleDeleteContact(contact) {
    if (busyContactId || !tableReady) return;
    setBusyContactId(contact.id);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/directory", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: contact.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.deleted) {
        throw new Error(data?.error || "Could not remove contact.");
      }

      setContacts((prev) => prev.filter((c) => c.id !== contact.id));
      setConfirmDeleteId(null);
      notifyBanner("success", `Removed ${contact.person_name} from Home Page.`, "close");
      router.refresh();
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not remove contact.");
    } finally {
      setBusyContactId(null);
    }
  }

  async function handleSaveResidentDetails(e) {
    e.preventDefault();
    if (!residentDraft || busyResidentId) return;
    setBusyResidentId(residentDraft.id);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/residents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: residentDraft.id,
          full_name: residentDraft.full_name,
          roll_no: residentDraft.roll_no,
          branch: residentDraft.branch,
          room_no: residentDraft.room_no,
          phone: residentDraft.phone,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.resident) {
        throw new Error(data?.error || "Could not update details.");
      }

      setResidents((prev) =>
        prev.map((r) => (r.id === data.resident.id ? data.resident : r)),
      );
      setEditingResidentId(null);
      setResidentDraft(null);
      notifyBanner("success", `Updated details for ${data.resident.full_name}.`);
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not update details.");
    } finally {
      setBusyResidentId(null);
    }
  }

  async function handleRoleChange(resident, nextRole) {
    if (!isSuperAdmin || busyResidentId) return;
    setBusyResidentId(resident.id);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/residents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: resident.id, role: nextRole }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.resident) {
        throw new Error(data?.error || "Could not update role.");
      }

      setResidents((prev) =>
        prev.map((r) => (r.id === data.resident.id ? data.resident : r)),
      );
      notifyBanner("success", `${data.resident.full_name} is now ${ROLE_LABELS[nextRole]}.`);
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not update role.");
    } finally {
      setBusyResidentId(null);
    }
  }

  async function handleAddAllowlist(e) {
    e.preventDefault();
    if (!isSuperAdmin || allowBusy) return;
    setAllowBusy(true);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/allowlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: allowEmail, note: allowNote }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.entry) {
        throw new Error(data?.error || "Could not authorize email.");
      }

      setAllowlist((prev) => [
        data.entry,
        ...prev.filter((row) => row.email !== data.entry.email),
      ]);
      if (data.updatedResident) {
        setResidents((prev) =>
          prev.map((r) =>
            r.id === data.updatedResident.id ? data.updatedResident : r,
          ),
        );
      }
      setAllowEmail("");
      setAllowNote("");
      notifyBanner("success", `${data.entry.email} authorized as Admin.`);
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not authorize email.");
    } finally {
      setAllowBusy(false);
    }
  }

  async function handleRemoveAllowlist(email) {
    if (!isSuperAdmin || allowBusy) return;
    setAllowBusy(true);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/allowlist", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.removed) {
        throw new Error(data?.error || "Could not remove entry.");
      }

      setAllowlist((prev) => prev.filter((row) => row.email !== email));
      notifyBanner("success", `Removed ${email} from admin allowlist.`, "close");
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not remove entry.");
    } finally {
      setAllowBusy(false);
    }
  }

  async function handleSaveWhatsappUrl(e) {
    e.preventDefault();
    if (whatsappBusy) return;
    setWhatsappBusy(true);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ whatsapp_community_url: whatsappUrl.trim() }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.url) {
        throw new Error(data?.error || "Could not update WhatsApp link.");
      }

      setWhatsappUrl(data.url);
      notifyBanner(
        "success",
        "Official WhatsApp Community link updated — Home Page refreshed.",
      );
      router.refresh();
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Could not update WhatsApp link.",
      );
    } finally {
      setWhatsappBusy(false);
    }
  }

  async function handleReportAction(ticketId, action) {
    if (busyReportTicketId) return;
    setBusyReportTicketId(ticketId);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/reports", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ticketId, action }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || "Moderation action failed.");
      }

      setReportedItems((prev) =>
        prev.filter((item) => item.ticket.id !== ticketId),
      );
      notifyBanner(
        "success",
        action === "delete_ticket"
          ? "Reported post deleted."
          : "Reports dismissed.",
        action === "delete_ticket" ? "close" : "success",
      );
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Moderation action failed.",
      );
    } finally {
      setBusyReportTicketId(null);
    }
  }

  return (
    <section className="flex flex-1 flex-col py-8 pb-32 sm:py-12 sm:pb-36">
      <Container>
        {/* Top Utility Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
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
              Home
            </Link>
            <Link
              href="/profile"
              className="inline-flex items-center rounded-full px-3 py-1.5 text-[12px] font-medium text-[#57544D] transition-colors hover:bg-[#161513]/[0.05] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              Profile
            </Link>
          </div>

          <span
            className={`inline-flex items-center rounded-full px-3 py-1 font-mono text-[11px] font-semibold uppercase tracking-[0.06em] ${
              ROLE_STYLES[currentProfile?.role] ?? ROLE_STYLES.admin
            }`}
          >
            {ROLE_LABELS[currentProfile?.role] ?? "Admin"}
          </span>
        </div>

        {/* Page Heading */}
        <div className="mt-5">
          <Heading as="h1" size="section">
            Hostel Administration
          </Heading>
          <p className="mt-1.5 text-[13.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
            Edit live Home Page directory cards and update resident details.
            {isSuperAdmin
              ? " As Super Admin, you can also promote or demote Admins."
              : ""}
          </p>
        </div>

        {/* Supabase Setup Notice when directory_contacts table hasn't been created */}
        {!tableReady && (
          <div
            role="alert"
            className="mt-5 rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-4 text-[12.5px] leading-relaxed text-amber-950 dark:border-amber-400/30 dark:bg-amber-400/[0.08] dark:text-amber-200"
          >
            <p className="font-semibold">
              Run Supabase SQL once to unlock live Directory editing
            </p>
            <p className="mt-1 opacity-90">
              Showing fallback contacts from{" "}
              <code className="font-mono">src/lib/hostel-data.js</code>. Paste{" "}
              <code className="font-mono">
                docs/sql/02_directory_contacts.sql
              </code>{" "}
              into Supabase → SQL Editor and refresh this page.
              {initialTableError ? ` (${initialTableError})` : ""}
            </p>
          </div>
        )}

        {/* Segmented Tabs */}
        <div className="mt-6 flex flex-wrap gap-1.5 rounded-2xl bg-[#F5F5F5] p-1.5 ring-1 ring-inset ring-[#161513]/[0.06] dark:bg-[#171717] dark:ring-white/[0.08]">
          {visibleTabs.map((tab) => {
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => switchTab(tab.id)}
                className={`relative flex flex-1 cursor-pointer items-center justify-center gap-1.5 rounded-xl px-3 py-2 text-[12.5px] font-medium whitespace-nowrap transition-colors ${
                  active
                    ? "text-[#161513] dark:text-white"
                    : "text-[#57544D] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
                }`}
              >
                {active && (
                  <motion.span
                    layoutId="jcb-admin-tab-pill"
                    transition={
                      reduced
                        ? { duration: 0 }
                        : { type: "spring", stiffness: 420, damping: 32 }
                    }
                    className="absolute inset-0 rounded-xl bg-white shadow-[0_1px_2px_rgba(0,0,0,0.06)] ring-1 ring-[#161513]/[0.06] dark:bg-white/[0.1] dark:ring-white/[0.1]"
                  />
                )}
                <span className="relative z-10">{tab.label}</span>
                <span className="relative z-10 rounded-full bg-[#161513]/[0.06] px-1.5 py-0.5 font-mono text-[10px] dark:bg-white/[0.1]">
                  {tabCounts[tab.id]}
                </span>
              </button>
            );
          })}
        </div>

        {/* Status Toast / Feedback */}
        <AnimatePresence>
          {banner && (
            <motion.div
              initial={reduced ? false : { opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={reduced ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: EASE }}
              role="status"
              className={`mt-4 flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-[12.5px] ring-1 ring-inset ${
                banner.type === "error"
                  ? "bg-[#E5484D]/[0.08] text-[#B4232C] ring-[#E5484D]/25 dark:bg-[#E5484D]/15 dark:text-[#ff9da0]"
                  : "bg-emerald-500/[0.08] text-emerald-900 ring-emerald-500/25 dark:bg-emerald-500/15 dark:text-emerald-200"
              }`}
            >
              <span>{banner.text}</span>
              <button
                type="button"
                onClick={() => setBanner(null)}
                className="cursor-pointer font-mono text-[11px] opacity-70 hover:opacity-100"
              >
                Dismiss
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        {/* DIRECTORY TABS (Student Council / Complaint Contacts / Hostel Staff) */}
        {(activeTab === "council" ||
          activeTab === "maintenance" ||
          activeTab === "staff") && (
          <div className="mt-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                {activeTab === "council"
                  ? "Live Home Page · Student Council"
                  : activeTab === "maintenance"
                    ? "Live Home Page · Maintenance & Helplines"
                    : "Live Home Page · Warden & Attendants"}
              </span>

              <button
                type="button"
                disabled={!tableReady}
                onClick={() => {
                  setEditingContactId(null);
                  setContactDraft(null);
                  setNewContactDraft(getEmptyContactForm(activeTab));
                  setAddingForTab((prev) => !prev);
                }}
                className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full bg-[#161513] px-4 text-[12.5px] font-medium text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white dark:text-black"
              >
                {addingForTab ? "Close Form" : "+ Add Entry"}
              </button>
            </div>

            {/* Add Contact Drawer */}
            <AnimatePresence initial={false}>
              {addingForTab && (
                <motion.form
                  initial={reduced ? false : { opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={reduced ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22, ease: EASE }}
                  onSubmit={handleAddContact}
                  className="mt-4 rounded-2xl bg-[#F5F5F5] p-4 ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]"
                >
                  <ContactFormFields
                    draft={newContactDraft}
                    onChange={setNewContactDraft}
                    showStaffCategory={activeTab === "staff"}
                    busy={busyContactId === "new"}
                    submitLabel="Add to Home Page"
                    onCancel={() => setAddingForTab(false)}
                  />
                </motion.form>
              )}
            </AnimatePresence>

            {/* Contact Cards List */}
            <div className="mt-4 space-y-3">
              {visibleContacts.map((contact) => {
                const isEditing = editingContactId === contact.id;
                const isConfirmingDelete = confirmDeleteId === contact.id;
                const isBusy = busyContactId === contact.id;

                return (
                  <div
                    key={contact.id}
                    className="rounded-2xl bg-white p-4 ring-1 ring-[#161513]/[0.08] transition-colors dark:bg-[#171717] dark:ring-white/[0.1]"
                  >
                    {isEditing && contactDraft ? (
                      <form onSubmit={handleSaveContact}>
                        <ContactFormFields
                          draft={contactDraft}
                          onChange={setContactDraft}
                          showStaffCategory={activeTab === "staff"}
                          busy={isBusy}
                          submitLabel="Save Changes"
                          onCancel={() => {
                            setEditingContactId(null);
                            setContactDraft(null);
                          }}
                        />
                      </form>
                    ) : (
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[14px] font-semibold tracking-[-0.01em] text-[#161513] dark:text-white">
                              {contact.person_name}
                            </span>
                            {contact.category === "ADMINISTRATION" && (
                              <span className="rounded-full bg-[#FFDD00] px-2 py-0.5 font-mono text-[10px] font-semibold text-black dark:bg-white/15 dark:text-white">
                                Administration
                              </span>
                            )}
                          </div>
                          <p className="mt-0.5 text-[12.5px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                            {contact.role_title}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                            <span>
                              {contact.phone_number || "No phone listed"}
                            </span>
                            {contact.shift_or_room && (
                              <span>· {contact.shift_or_room}</span>
                            )}
                            <span>· #{contact.sort_order ?? 100}</span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isConfirmingDelete ? (
                            <>
                              <button
                                type="button"
                                disabled={isBusy}
                                onClick={() => handleDeleteContact(contact)}
                                className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#E5484D] px-3 text-[12px] font-medium text-white hover:opacity-90 disabled:cursor-wait"
                              >
                                {isBusy ? (
                                  <LiquidDots
                                    size="xs"
                                    className="text-current"
                                  />
                                ) : (
                                  "Confirm Delete"
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="inline-flex h-8 cursor-pointer items-center rounded-full px-3 text-[12px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/12 hover:text-[#161513] dark:text-[#A1A1A1] dark:ring-white/15 dark:hover:text-white"
                              >
                                Cancel
                              </button>
                            </>
                          ) : (
                            <>
                              <button
                                type="button"
                                disabled={!tableReady}
                                onClick={() => {
                                  setAddingForTab(false);
                                  setConfirmDeleteId(null);
                                  setEditingContactId(contact.id);
                                  setContactDraft({ ...contact });
                                }}
                                className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#161513]/[0.05] px-3.5 text-[12px] font-medium text-[#161513] transition-colors hover:bg-[#161513]/[0.1] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white/[0.08] dark:text-white dark:hover:bg-white/[0.14]"
                              >
                                Edit
                              </button>
                              <button
                                type="button"
                                disabled={!tableReady}
                                onClick={() => setConfirmDeleteId(contact.id)}
                                className="inline-flex h-8 cursor-pointer items-center rounded-full px-3 text-[12px] font-medium text-[#E5484D] ring-1 ring-inset ring-[#E5484D]/25 transition-colors hover:bg-[#E5484D]/[0.08] disabled:cursor-not-allowed disabled:opacity-45"
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* RESIDENTS & ROLES TAB */}
        {activeTab === "residents" && (
          <div className="mt-6 space-y-6">
            {/* Super Admin Only: Pre-authorize Non-DTU Email */}
            {isSuperAdmin && (
              <div className="rounded-2xl bg-[#F5F5F5] p-4 ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-[14px] font-semibold text-[#161513] dark:text-white">
                      Pre-Approve Non-DTU Admin
                    </h2>
                    <p className="mt-0.5 text-[12px] text-[#57544D] dark:text-[#A1A1A1]">
                      Allow an external email (e.g. Warden or Staff Gmail) to
                      sign up directly as an Admin.
                    </p>
                  </div>
                </div>

                <form
                  onSubmit={handleAddAllowlist}
                  className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_180px_auto]"
                >
                  <input
                    type="email"
                    required
                    value={allowEmail}
                    onChange={(e) => setAllowEmail(e.target.value)}
                    placeholder="e.g. warden.jcb@gmail.com"
                    className={INPUT_CLASS}
                  />
                  <input
                    type="text"
                    value={allowNote}
                    onChange={(e) => setAllowNote(e.target.value)}
                    placeholder="Role note (optional)"
                    className={INPUT_CLASS}
                  />
                  <button
                    type="submit"
                    disabled={allowBusy}
                    className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-xl bg-[#161513] px-4 text-[12.5px] font-medium text-white hover:opacity-90 disabled:cursor-wait dark:bg-white dark:text-black"
                  >
                    {allowBusy ? (
                      <LiquidDots size="xs" className="text-current" />
                    ) : (
                      "Authorize Admin"
                    )}
                  </button>
                </form>

                {allowlist.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {allowlist.map((entry) => (
                      <span
                        key={entry.email}
                        className="inline-flex items-center gap-2 rounded-full bg-white px-3 py-1 text-[11.5px] ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-black/60 dark:ring-white/[0.1]"
                      >
                        <span className="font-mono text-[#161513] dark:text-white">
                          {entry.email}
                        </span>
                        <span className="text-[10px] uppercase text-[#57544D] dark:text-[#A1A1A1]">
                          {entry.role === "super_admin" ? "Super" : "Admin"}
                        </span>
                        {entry.role !== "super_admin" && (
                          <button
                            type="button"
                            disabled={allowBusy}
                            onClick={() => handleRemoveAllowlist(entry.email)}
                            aria-label={`Remove ${entry.email}`}
                            className="cursor-pointer text-[#E5484D] hover:opacity-80"
                          >
                            ×
                          </button>
                        )}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Search Residents */}
            <div>
              <input
                type="search"
                value={residentQuery}
                onChange={(e) => setResidentQuery(e.target.value)}
                placeholder="Search residents by name, email, roll no, or room..."
                className={INPUT_CLASS}
              />
            </div>

            {/* Resident List */}
            <div className="space-y-3">
              {filteredResidents.map((resident) => {
                const isEditing = editingResidentId === resident.id;
                const isBusy = busyResidentId === resident.id;
                const canChangeRole =
                  isSuperAdmin && resident.role !== "super_admin";

                return (
                  <div
                    key={resident.id}
                    className="rounded-2xl bg-white p-4 ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]"
                  >
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                      <div className="flex min-w-0 items-start gap-3">
                        {resident.avatar_url ? (
                          <img
                            src={resident.avatar_url}
                            alt=""
                            className="size-10 shrink-0 rounded-full object-cover ring-1 ring-[#161513]/10 dark:ring-white/15"
                          />
                        ) : (
                          <span className="grid size-10 shrink-0 place-items-center rounded-full bg-[#161513] font-mono text-[12px] font-semibold text-white dark:bg-white dark:text-black">
                            {getInitials(resident.full_name || resident.email)}
                          </span>
                        )}

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="truncate text-[14px] font-semibold text-[#161513] dark:text-white">
                              {resident.full_name || "Unnamed Resident"}
                            </span>
                            <span
                              className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                                ROLE_STYLES[resident.role] ?? ROLE_STYLES.student
                              }`}
                            >
                              {ROLE_LABELS[resident.role] ?? "Student"}
                            </span>
                          </div>
                          <p className="mt-0.5 truncate font-mono text-[11.5px] text-[#57544D] dark:text-[#A1A1A1]">
                            {resident.email}
                          </p>
                          <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                            <span>{resident.roll_no || "No Roll No"}</span>
                            {resident.branch && <span>· {resident.branch}</span>}
                            <span>
                              · {resident.room_no ? `Room ${resident.room_no}` : "No Room"}
                            </span>
                            {resident.phone && <span>· {resident.phone}</span>}
                          </div>
                        </div>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            if (isEditing) {
                              setEditingResidentId(null);
                              setResidentDraft(null);
                            } else {
                              setEditingResidentId(resident.id);
                              setResidentDraft({
                                id: resident.id,
                                full_name: resident.full_name ?? "",
                                roll_no: resident.roll_no ?? "",
                                branch: resident.branch ?? "",
                                room_no: resident.room_no ?? "",
                                phone: resident.phone ?? "",
                              });
                            }
                          }}
                          className="inline-flex h-8 cursor-pointer items-center rounded-full bg-[#161513]/[0.05] px-3.5 text-[12px] font-medium text-[#161513] hover:bg-[#161513]/[0.1] dark:bg-white/[0.08] dark:text-white dark:hover:bg-white/[0.14]"
                        >
                          {isEditing ? "Cancel" : "Edit Details"}
                        </button>

                        {canChangeRole && (
                          <button
                            type="button"
                            disabled={isBusy}
                            onClick={() =>
                              handleRoleChange(
                                resident,
                                resident.role === "admin" ? "student" : "admin",
                              )
                            }
                            className={`inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium transition-colors disabled:cursor-wait ${
                              resident.role === "admin"
                                ? "text-[#E5484D] ring-1 ring-inset ring-[#E5484D]/30 hover:bg-[#E5484D]/[0.08]"
                                : "bg-[#FFDD00] text-black hover:bg-[#f2d200] dark:bg-white dark:text-black"
                            }`}
                          >
                            {isBusy ? (
                              <LiquidDots size="xs" className="text-current" />
                            ) : resident.role === "admin" ? (
                              "Demote to Student"
                            ) : (
                              "Make Admin"
                            )}
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Inline Resident Details Editor (Admin & Super Admin) */}
                    {isEditing && residentDraft && (
                      <form
                        onSubmit={handleSaveResidentDetails}
                        className="mt-4 border-t border-dashed border-[#161513]/[0.1] pt-4 dark:border-white/[0.1]"
                      >
                        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                              Full Name
                            </label>
                            <input
                              type="text"
                              required
                              value={residentDraft.full_name}
                              onChange={(e) =>
                                setResidentDraft((d) => ({
                                  ...d,
                                  full_name: e.target.value,
                                }))
                              }
                              className={INPUT_CLASS}
                            />
                          </div>

                          <div>
                            <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                              Roll No
                            </label>
                            <input
                              type="text"
                              value={residentDraft.roll_no}
                              onChange={(e) =>
                                setResidentDraft((d) => ({
                                  ...d,
                                  roll_no: e.target.value,
                                }))
                              }
                              placeholder="e.g. 24/CS/001"
                              className={INPUT_CLASS}
                            />
                          </div>

                          <div>
                            <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                              Room / Office
                            </label>
                            <input
                              type="text"
                              value={residentDraft.room_no}
                              onChange={(e) =>
                                setResidentDraft((d) => ({
                                  ...d,
                                  room_no: e.target.value,
                                }))
                              }
                              placeholder="e.g. 210"
                              className={INPUT_CLASS}
                            />
                          </div>

                          <div>
                            <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                              Branch / Department
                            </label>
                            <input
                              type="text"
                              value={residentDraft.branch}
                              onChange={(e) =>
                                setResidentDraft((d) => ({
                                  ...d,
                                  branch: e.target.value,
                                }))
                              }
                              placeholder="e.g. Computer Science & Engineering (CSE)"
                              className={INPUT_CLASS}
                            />
                          </div>

                          <div>
                            <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
                              Phone
                            </label>
                            <input
                              type="tel"
                              value={residentDraft.phone}
                              onChange={(e) =>
                                setResidentDraft((d) => ({
                                  ...d,
                                  phone: e.target.value,
                                }))
                              }
                              placeholder="Optional"
                              className={INPUT_CLASS}
                            />
                          </div>
                        </div>

                        <div className="mt-3 flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => {
                              setEditingResidentId(null);
                              setResidentDraft(null);
                            }}
                            className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[12px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/12 hover:text-[#161513] dark:text-[#A1A1A1] dark:ring-white/15 dark:hover:text-white"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isBusy}
                            className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#161513] px-4 text-[12px] font-medium text-white hover:opacity-90 disabled:cursor-wait dark:bg-white dark:text-black"
                          >
                            {isBusy ? (
                              <LiquidDots size="xs" className="text-current" />
                            ) : (
                              "Save Details"
                            )}
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}

              {filteredResidents.length === 0 && (
                <div className="rounded-2xl border border-dashed border-[#161513]/[0.12] py-10 text-center text-[13px] text-[#57544D] dark:border-white/[0.12] dark:text-[#A1A1A1]">
                  No matching residents found.
                </div>
              )}
            </div>
          </div>
        )}

        {/* COMMUNITY WHATSAPP LINK TAB (Admin & Super Admin) */}
        {activeTab === "community" && (
          <div className="mt-6 rounded-2xl bg-[#F5F5F5] p-5 ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]">
            <h2 className="text-[15px] font-semibold text-[#161513] dark:text-white">
              Official WhatsApp Community Invite Link
            </h2>
            <p className="mt-1 text-[12.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
              Updating this link changes the &ldquo;Join the Community&rdquo;
              card on the Home Page for the current academic year.
            </p>

            <form onSubmit={handleSaveWhatsappUrl} className="mt-4 space-y-3">
              <div>
                <label
                  htmlFor="whatsapp-community-url"
                  className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]"
                >
                  WhatsApp Invite URL
                </label>
                <input
                  id="whatsapp-community-url"
                  type="url"
                  required
                  value={whatsappUrl}
                  onChange={(e) => setWhatsappUrl(e.target.value)}
                  placeholder="https://chat.whatsapp.com/..."
                  className={INPUT_CLASS}
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                {whatsappUrl && (
                  <a
                    href={whatsappUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono text-[11.5px] text-[#57544D] underline hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:text-white"
                  >
                    Test current link ↗
                  </a>
                )}

                <button
                  type="submit"
                  disabled={whatsappBusy}
                  className="ml-auto inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#161513] px-4 text-[12.5px] font-medium text-white hover:opacity-90 disabled:cursor-wait dark:bg-white dark:text-black"
                >
                  {whatsappBusy ? (
                    <LiquidDots size="xs" className="text-current" />
                  ) : (
                    "Save Community Link"
                  )}
                </button>
              </div>
            </form>
          </div>
        )}

        {/* REPORTED POSTS TAB (Super Admin Only) */}
        {activeTab === "reported" && isSuperAdmin && (
          <div className="mt-6 space-y-3">
            {reportedItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#161513]/[0.12] py-12 text-center text-[13px] text-[#57544D] dark:border-white/[0.12] dark:text-[#A1A1A1]">
                No pending reported posts right now.
              </div>
            ) : (
              reportedItems.map(({ ticket, reports }) => {
                const isBusy = busyReportTicketId === ticket.id;
                const photoUrl = getTicketPhotoUrl(ticket.photo_path);

                return (
                  <div
                    key={ticket.id}
                    className="rounded-2xl bg-white p-4 ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <span className="inline-flex items-center rounded-full bg-[#E5484D]/10 px-2.5 py-0.5 font-mono text-[10.5px] font-semibold text-[#B4232C] dark:bg-[#E5484D]/15 dark:text-[#ff9da0]">
                          {reports.length}{" "}
                          {reports.length === 1 ? "report" : "reports"}
                        </span>
                        <h3 className="mt-2 text-[15px] font-semibold text-[#161513] dark:text-white">
                          {ticket.title}
                        </h3>
                        <p className="mt-0.5 font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                          By {ticket.author?.full_name || "Resident"} (
                          {ticket.author?.roll_no || "DTU"}) ·{" "}
                          {getTicketFloorLabel(ticket.floor)} ·{" "}
                          {getTicketCategoryLabel(ticket.category)}
                        </p>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleReportAction(ticket.id, "dismiss")
                          }
                          className="inline-flex h-8 cursor-pointer items-center rounded-full px-3.5 text-[12px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/12 hover:text-[#161513] dark:text-[#A1A1A1] dark:ring-white/15 dark:hover:text-white"
                        >
                          Dismiss
                        </button>
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            handleReportAction(ticket.id, "delete_ticket")
                          }
                          className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-full bg-[#E5484D] px-3.5 text-[12px] font-medium text-white hover:opacity-90 disabled:cursor-wait"
                        >
                          {isBusy ? (
                            <LiquidDots size="xs" className="text-white" />
                          ) : (
                            "Delete Post"
                          )}
                        </button>
                      </div>
                    </div>

                    <p className="mt-2 text-[13px] text-[#242423] dark:text-[#FAFAFA]/85">
                      {ticket.description}
                    </p>

                    {photoUrl && (
                      <img
                        src={photoUrl}
                        alt={ticket.title}
                        className="mt-2.5 max-h-48 w-full rounded-xl object-cover ring-1 ring-[#161513]/[0.08] dark:ring-white/[0.1]"
                      />
                    )}

                    <div className="mt-3 space-y-1.5 rounded-xl bg-[#F5F5F5] p-3 dark:bg-black/50">
                      {reports.map((rep) => (
                        <div
                          key={rep.id}
                          className="text-[12px] text-[#57544D] dark:text-[#A1A1A1]"
                        >
                          <span className="font-medium text-[#161513] dark:text-white">
                            {rep.reporter?.full_name || "Resident"}:
                          </span>{" "}
                          {rep.reason}
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}
      </Container>
    </section>
  );
}

function ContactFormFields({
  draft,
  onChange,
  showStaffCategory,
  busy,
  submitLabel,
  onCancel,
}) {
  const labels = getFieldLabels(draft.category);

  return (
    <div className="space-y-3">
      {showStaffCategory && (
        <div className="flex items-center gap-2">
          {["ATTENDANT", "ADMINISTRATION"].map((cat) => {
            const active = draft.category === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => onChange({ ...draft, category: cat })}
                className={`cursor-pointer rounded-full px-3 py-1 font-mono text-[11px] font-medium transition-colors ${
                  active
                    ? "bg-[#161513] text-white dark:bg-white dark:text-black"
                    : "bg-[#161513]/[0.06] text-[#57544D] dark:bg-white/[0.08] dark:text-[#A1A1A1]"
                }`}
              >
                {cat === "ATTENDANT" ? "Attendant" : "Warden / Administration"}
              </button>
            );
          })}
        </div>
      )}

      <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
        <div>
          <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
            {labels.role}
          </label>
          <input
            type="text"
            required
            value={draft.role_title}
            onChange={(e) => onChange({ ...draft, role_title: e.target.value })}
            placeholder={labels.rolePlaceholder}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
            {labels.name}
          </label>
          <input
            type="text"
            required
            value={draft.person_name}
            onChange={(e) => onChange({ ...draft, person_name: e.target.value })}
            placeholder={labels.namePlaceholder}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
            Phone Number
          </label>
          <input
            type="tel"
            value={draft.phone_number}
            onChange={(e) =>
              onChange({ ...draft, phone_number: e.target.value })
            }
            placeholder="e.g. 9876543210 (optional)"
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
            {labels.meta}
          </label>
          <input
            type="text"
            value={draft.shift_or_room}
            onChange={(e) =>
              onChange({ ...draft, shift_or_room: e.target.value })
            }
            placeholder={labels.metaPlaceholder}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
            Display Order (smaller = higher)
          </label>
          <input
            type="number"
            min={0}
            max={9999}
            value={draft.sort_order ?? 100}
            onChange={(e) =>
              onChange({
                ...draft,
                sort_order: Number.parseInt(e.target.value || "100", 10),
              })
            }
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="flex justify-end gap-2 pt-1">
        <button
          type="button"
          onClick={onCancel}
          className="inline-flex h-9 cursor-pointer items-center rounded-full px-4 text-[12px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/12 hover:text-[#161513] dark:text-[#A1A1A1] dark:ring-white/15 dark:hover:text-white"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={busy}
          className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#161513] px-4 text-[12px] font-medium text-white hover:opacity-90 disabled:cursor-wait dark:bg-white dark:text-black"
        >
          {busy ? <LiquidDots size="xs" className="text-current" /> : submitLabel}
        </button>
      </div>
    </div>
  );
}
