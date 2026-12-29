"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Award,
  ChevronRight,
  Database,
  Flag,
  Link2,
  Megaphone,
  ShieldCheck,
  ShieldOff,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  Wrench,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Container } from "@/components/container";
import { Heading } from "@/components/heading";
import { HoldToConfirm } from "@/components/hold-to-confirm";
import {
  formatFullDateTime,
  formatRelativeTime,
} from "@/components/hostel-alerts-layer";
import { LiquidDots } from "@/components/loader";
import { MorphSearch } from "@/components/morph-search";
import { PillTabs } from "@/components/pill-tabs";
import { QuotaGauge } from "@/components/quota-gauge";
import { SwipeDismissCard } from "@/components/swipe-dismiss";
import { getTicketPhotoUrl } from "@/lib/image-compress";
import { notifyToast, refreshHostelAlerts } from "@/lib/notify";
import { playCue } from "@/lib/sound";
import { getTicketCategoryLabel, getTicketFloorLabel } from "@/lib/tickets";

const EASE = [0.22, 1, 0.36, 1];

const TABS = [
  { id: "residents", label: "Residents & Details", group: "system" },
  { id: "authorize", label: "Make Admin", group: "system", superAdminOnly: true },
  { id: "cleanup", label: "Cleanup", group: "system", superAdminOnly: true },
  { id: "feedback", label: "Dev Notes", group: "system", superAdminOnly: true },
  { id: "announcements", label: "Announcements", group: "operations" },
  { id: "reported", label: "Reported", group: "operations" },
  { id: "council", label: "Student Council", group: "directory" },
  { id: "maintenance", label: "Complaint Contacts", group: "directory" },
  { id: "staff", label: "Hostel Staff", group: "directory" },
  { id: "community", label: "Community Link", group: "directory" },
];

const WORKSPACE_GROUPS = [
  {
    id: "system",
    title: "Residents & Admin",
    items: [
      {
        id: "residents",
        label: "Residents & Details",
        hint: "View, edit, or delete users",
        icon: Users,
      },
      {
        id: "authorize",
        label: "Make Admin",
        hint: "Pre-approve & manage admins",
        icon: ShieldCheck,
        superAdminOnly: true,
      },
      {
        id: "cleanup",
        label: "Cleanup & Quota",
        hint: "Clear old closed photos",
        icon: Database,
        superAdminOnly: true,
        highlightBadge: true,
      },
      {
        id: "feedback",
        label: "Dev Notes",
        hint: "Resident feature requests",
        icon: Sparkles,
        superAdminOnly: true,
        highlightBadge: true,
      },
    ],
  },
  {
    id: "operations",
    title: "Feed & Notices",
    items: [
      {
        id: "announcements",
        label: "Announcements",
        hint: "Post or edit feed notices",
        icon: Megaphone,
      },
      {
        id: "reported",
        label: "Reported Posts",
        hint: "Dismiss or remove flags",
        icon: Flag,
        highlightBadge: true,
      },
    ],
  },
  {
    id: "directory",
    title: "Home Directory",
    items: [
      {
        id: "council",
        label: "Student Council",
        hint: "Reps & room numbers",
        icon: Award,
      },
      {
        id: "maintenance",
        label: "Complaint Contacts",
        hint: "Repair & helpline numbers",
        icon: Wrench,
      },
      {
        id: "staff",
        label: "Hostel Staff",
        hint: "Warden & attendants",
        icon: UserCheck,
      },
      {
        id: "community",
        label: "Community Link",
        hint: "WhatsApp group invite",
        icon: Link2,
      },
    ],
  },
];

const ROLE_STYLES = {
  super_admin:
    "bg-[#161513] text-white dark:bg-white dark:text-black",
  admin:
    "bg-[#B8B8FF]/45 text-[#161513] dark:bg-[#9381FF]/25 dark:text-[#E9E6FF] dark:ring-1 dark:ring-inset dark:ring-[#B8B8FF]/35",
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
  initialCleanupOverview = null,
  initialFeedbackItems = [],
  initialFeedbackReady = true,
  initialAnnouncements = [],
  initialAnnouncementsReady = true,
}) {
  const router = useRouter();
  const reduced = !!useReducedMotion();
  const isSuperAdmin = currentProfile?.role === "super_admin";

  const [activeTab, setActiveTab] = useState(null);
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
  const [busyContactId, setBusyContactId] = useState(null);

  // Top Spotlight & Residents Editor States
  const [selectedAuthResidentId, setSelectedAuthResidentId] = useState(null);
  const [spotlightDraft, setSpotlightDraft] = useState(null);
  const [residentQuery, setResidentQuery] = useState("");
  const [editingResidentId, setEditingResidentId] = useState(null);
  const [residentDraft, setResidentDraft] = useState(null);
  const [busyResidentId, setBusyResidentId] = useState(null);

  // Super Admin Allowlist States
  const [allowEmail, setAllowEmail] = useState("");
  const [allowBusy, setAllowBusy] = useState(false);

  // Community WhatsApp Link States (Admin & Super Admin)
  const [whatsappUrl, setWhatsappUrl] = useState(initialWhatsappUrl);
  const [whatsappBusy, setWhatsappBusy] = useState(false);

  // Reported Posts States
  const [reportedItems, setReportedItems] = useState(initialReports);
  const [busyReportTicketId, setBusyReportTicketId] = useState(null);

  // Super Admin Cleanup & Quota States
  const [cleanupOverview, setCleanupOverview] = useState(initialCleanupOverview);
  const [cleanupBusy, setCleanupBusy] = useState(false);

  // Super Admin Dev Notes / Feature Requests States
  const [feedbackItems, setFeedbackItems] = useState(initialFeedbackItems);
  const [feedbackTableReady] = useState(initialFeedbackReady);
  const [busyFeedbackId, setBusyFeedbackId] = useState(null);

  // Announcements States (Admin & Super Admin)
  const [announcements, setAnnouncements] = useState(initialAnnouncements);
  const [announcementsTableReady, setAnnouncementsTableReady] = useState(
    initialAnnouncementsReady,
  );
  const [editingAnnId, setEditingAnnId] = useState(null);
  const [annTitle, setAnnTitle] = useState("");
  const [annBody, setAnnBody] = useState("");
  const [annPriority, setAnnPriority] = useState("normal");
  const [annExpiryHours, setAnnExpiryHours] = useState("72");
  const [annBusy, setAnnBusy] = useState(false);

  const visibleTabs = useMemo(
    () => TABS.filter((t) => !t.superAdminOnly || isSuperAdmin),
    [isSuperAdmin],
  );

  useEffect(() => {
    const requested = new URLSearchParams(window.location.search).get("tab");
    if (requested && visibleTabs.some((t) => t.id === requested)) {
      setActiveTab(requested);
    }
  }, [visibleTabs]);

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
      announcements: announcements.length,
      authorize: residents.filter(
        (r) => r.role === "admin" || r.role === "super_admin",
      ).length,
      cleanup: cleanupOverview?.staleClosedPhotos ?? 0,
      feedback: feedbackItems.filter((f) => f.status === "new").length,
    };
  }, [
    contacts,
    residents,
    whatsappUrl,
    reportedItems,
    announcements,
    cleanupOverview,
    feedbackItems,
  ]);

  const residentSearchItems = useMemo(
    () =>
      residents.map((r) => ({
        id: r.id,
        title: r.full_name || r.email || "Unnamed Resident",
        subtitle: [
          r.roll_no,
          r.room_no ? `Room ${r.room_no}` : null,
          r.email,
        ]
          .filter(Boolean)
          .join(" · "),
        keywords: [r.email, r.roll_no, r.branch, r.room_no, r.phone, r.role]
          .filter(Boolean)
          .join(" "),
        badge: ROLE_LABELS[r.role] ?? "Student",
      })),
    [residents],
  );

  const selectedAuthResident = useMemo(
    () => residents.find((r) => r.id === selectedAuthResidentId) ?? null,
    [residents, selectedAuthResidentId],
  );

  const privilegedResidents = useMemo(
    () =>
      residents.filter(
        (r) => r.role === "super_admin" || r.role === "admin",
      ),
    [residents],
  );

  const pendingAllowlist = useMemo(() => {
    const activeSet = new Set(
      privilegedResidents.map((p) => String(p.email || "").toLowerCase()),
    );
    return allowlist.filter(
      (entry) =>
        entry.role !== "super_admin" &&
        !activeSet.has(String(entry.email || "").toLowerCase()),
    );
  }, [allowlist, privilegedResidents]);

  const visibleContacts = useMemo(() => {
    if (
      activeTab !== "council" &&
      activeTab !== "maintenance" &&
      activeTab !== "staff"
    ) {
      return [];
    }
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
    notifyToast({
      kind: type === "error" ? "error" : "success",
      title: text,
      duration: 3400,
    });
    playCue(cue, { emphasis: "subtle" });
  }

  function openTab(nextTab) {
    playCue("select", { emphasis: "subtle" });
    setActiveTab(nextTab);
    if (nextTab) {
      setNewContactDraft(getEmptyContactForm(nextTab));
    }
    setBanner(null);
    setEditingContactId(null);
    setContactDraft(null);
    setAddingForTab(false);
  }

  const activeGroup = useMemo(() => {
    if (!activeTab) return null;
    return (
      WORKSPACE_GROUPS.find((g) => g.items.some((it) => it.id === activeTab)) ??
      null
    );
  }, [activeTab]);

  const activeGroupPillTabs = useMemo(() => {
    if (!activeGroup) return [];
    return activeGroup.items
      .filter((it) => !it.superAdminOnly || isSuperAdmin)
      .map((it) => ({
        id: it.id,
        label: it.label,
        badge: tabCounts[it.id] > 0 ? tabCounts[it.id] : undefined,
      }));
  }, [activeGroup, isSuperAdmin, tabCounts]);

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
      notifyBanner("success", `Removed ${contact.person_name} from Home Page.`, "close");
      router.refresh();
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not remove contact.");
    } finally {
      setBusyContactId(null);
    }
  }

  async function saveResidentDraft(draft, onDone) {
    if (!draft || busyResidentId) return;
    setBusyResidentId(draft.id);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/residents", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: draft.id,
          full_name: draft.full_name,
          roll_no: draft.roll_no,
          branch: draft.branch,
          room_no: draft.room_no,
          phone: draft.phone,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.resident) {
        throw new Error(data?.error || "Could not update details.");
      }

      setResidents((prev) =>
        prev.map((r) => (r.id === data.resident.id ? data.resident : r)),
      );
      onDone?.();
      notifyBanner("success", `Updated details for ${data.resident.full_name}.`);
    } catch (err) {
      notifyBanner("error", err instanceof Error ? err.message : "Could not update details.");
    } finally {
      setBusyResidentId(null);
    }
  }

  async function handleDeleteResident(resident) {
    if (!resident || busyResidentId) return;
    setBusyResidentId(resident.id);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/residents", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: resident.id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.deleted) {
        throw new Error(data?.error || "Could not delete user.");
      }

      setResidents((prev) => prev.filter((r) => r.id !== resident.id));
      if (resident.email) {
        const lower = resident.email.toLowerCase();
        setAllowlist((prev) => prev.filter((e) => e.email !== lower));
      }
      if (selectedAuthResidentId === resident.id) {
        setSelectedAuthResidentId(null);
        setSpotlightDraft(null);
      }
      if (editingResidentId === resident.id) {
        setEditingResidentId(null);
        setResidentDraft(null);
      }
      notifyBanner(
        "success",
        `Deleted user ${resident.full_name || resident.email}.`,
        "close",
      );
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Could not delete user.",
      );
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

  async function authorizeAllowlistEmail() {
    if (!isSuperAdmin || allowBusy) return;
    const cleanEmail = allowEmail.trim();
    if (!cleanEmail || !cleanEmail.includes("@")) {
      notifyBanner("error", "Enter a valid email address first.");
      return;
    }
    setAllowBusy(true);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/allowlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: cleanEmail }),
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

  async function handleRunCleanup(mode = "recommended") {
    if (!isSuperAdmin || cleanupBusy) return;
    setCleanupBusy(true);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/cleanup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        throw new Error(data?.error || "Cleanup failed.");
      }

      if (data.overview) setCleanupOverview(data.overview);
      if (typeof data.resetCount === "number") {
        setResidents((prev) =>
          prev.map((r) => (r.role === "student" ? { ...r, room_no: "" } : r)),
        );
        notifyBanner(
          "success",
          `Reset room numbers for ${data.resetCount} student accounts.`,
        );
        refreshHostelAlerts();
        return;
      }

      const { prunedPhotos = 0, prunedDismissedReports = 0, purgedClosedTickets = 0 } =
        data.cleaned ?? {};
      notifyBanner(
        "success",
        `Cleaned ${prunedPhotos} photos, ${prunedDismissedReports} dismissed reports, and ${purgedClosedTickets} old closed tickets.`,
      );
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Cleanup failed.",
      );
    } finally {
      setCleanupBusy(false);
    }
  }

  async function handleFeedbackStatus(id, status) {
    if (!isSuperAdmin || busyFeedbackId) return;
    setBusyFeedbackId(id);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/feedback", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.updated) {
        throw new Error(data?.error || "Could not update feedback status.");
      }

      setFeedbackItems((prev) =>
        prev.map((item) => (item.id === id ? { ...item, status } : item)),
      );
      notifyBanner("success", `Marked note as ${status}.`);
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Could not update status.",
      );
    } finally {
      setBusyFeedbackId(null);
    }
  }

  function startEditAnnouncement(ann) {
    setEditingAnnId(ann.id);
    setAnnTitle(ann.title ?? "");
    setAnnBody(ann.body ?? "");
    setAnnPriority(ann.priority ?? "normal");
    setAnnExpiryHours("72");
  }

  function resetAnnouncementForm() {
    setEditingAnnId(null);
    setAnnTitle("");
    setAnnBody("");
    setAnnPriority("normal");
    setAnnExpiryHours("72");
  }

  async function handleSaveAnnouncement(e) {
    e.preventDefault();
    if (annBusy) return;
    setAnnBusy(true);
    setBanner(null);

    const isEditing = Boolean(editingAnnId);
    try {
      const res = await fetch("/api/announcements", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEditing ? { id: editingAnnId } : {}),
          title: annTitle.trim(),
          body: annBody.trim(),
          priority: annPriority,
          expiresInHours: annExpiryHours === "none" ? null : annExpiryHours,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.announcement) {
        if (data?.tableReady === false) setAnnouncementsTableReady(false);
        throw new Error(data?.error || "Could not save announcement.");
      }

      if (isEditing) {
        setAnnouncements((prev) =>
          prev.map((a) =>
            a.id === data.announcement.id ? data.announcement : a,
          ),
        );
        notifyBanner("success", "Announcement updated.");
      } else {
        setAnnouncements((prev) => [data.announcement, ...prev]);
        notifyBanner("success", "Announcement published to Feed & Popups.");
      }
      resetAnnouncementForm();
      refreshHostelAlerts();
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Could not save announcement.",
      );
    } finally {
      setAnnBusy(false);
    }
  }

  async function handleDeleteAnnouncement(id) {
    if (annBusy) return;
    setAnnBusy(true);
    setBanner(null);

    try {
      const res = await fetch("/api/announcements", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.deleted) {
        throw new Error(data?.error || "Could not delete announcement.");
      }

      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      if (editingAnnId === id) resetAnnouncementForm();
      notifyBanner("success", "Announcement deleted.", "close");
      refreshHostelAlerts();
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Could not delete announcement.",
      );
    } finally {
      setAnnBusy(false);
    }
  }

  async function handleDeleteFeedback(id) {
    if (!isSuperAdmin || busyFeedbackId) return;
    setBusyFeedbackId(id);
    setBanner(null);

    try {
      const res = await fetch("/api/admin/feedback", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.deleted) {
        throw new Error(data?.error || "Could not delete note.");
      }

      setFeedbackItems((prev) => prev.filter((item) => item.id !== id));
      notifyBanner("success", "Developer note deleted.", "close");
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Could not delete note.",
      );
    } finally {
      setBusyFeedbackId(null);
    }
  }

  function startEditAnnouncement(ann) {
    setEditingAnnId(ann.id);
    setAnnTitle(ann.title ?? "");
    setAnnBody(ann.body ?? "");
    setAnnPriority(ann.priority ?? "normal");
    setAnnExpiryHours("72");
  }

  function resetAnnouncementForm() {
    setEditingAnnId(null);
    setAnnTitle("");
    setAnnBody("");
    setAnnPriority("normal");
    setAnnExpiryHours("72");
  }

  async function handleSaveAnnouncement(e) {
    e.preventDefault();
    if (annBusy) return;
    setAnnBusy(true);
    setBanner(null);

    const isEditing = Boolean(editingAnnId);
    try {
      const res = await fetch("/api/announcements", {
        method: isEditing ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...(isEditing ? { id: editingAnnId } : {}),
          title: annTitle.trim(),
          body: annBody.trim(),
          priority: annPriority,
          expiresInHours: annExpiryHours === "none" ? null : annExpiryHours,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.announcement) {
        if (data?.tableReady === false) setAnnouncementsTableReady(false);
        throw new Error(data?.error || "Could not save announcement.");
      }

      if (isEditing) {
        setAnnouncements((prev) =>
          prev.map((a) =>
            a.id === data.announcement.id ? data.announcement : a,
          ),
        );
        notifyBanner("success", "Announcement updated.");
      } else {
        setAnnouncements((prev) => [data.announcement, ...prev]);
        notifyBanner("success", "Announcement published to Feed & Popups.");
      }
      resetAnnouncementForm();
      refreshHostelAlerts();
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Could not save announcement.",
      );
    } finally {
      setAnnBusy(false);
    }
  }

  async function handleDeleteAnnouncement(id) {
    if (annBusy) return;
    setAnnBusy(true);
    setBanner(null);

    try {
      const res = await fetch("/api/announcements", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.deleted) {
        throw new Error(data?.error || "Could not delete announcement.");
      }

      setAnnouncements((prev) => prev.filter((a) => a.id !== id));
      if (editingAnnId === id) resetAnnouncementForm();
      notifyBanner("success", "Announcement deleted.", "close");
      refreshHostelAlerts();
    } catch (err) {
      notifyBanner(
        "error",
        err instanceof Error ? err.message : "Could not delete announcement.",
      );
    } finally {
      setAnnBusy(false);
    }
  }

  return (
    <section className="flex flex-1 flex-col py-8 pb-32 sm:py-12 sm:pb-36">
      <Container>
        {/* Top Utility Row */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-1.5">
            <Link
              href="/"
              className="inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-[12px] font-medium text-[#57544D] transition-colors hover:bg-[#161513]/[0.05] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              <ArrowLeft className="size-3.5" />
              Home
            </Link>
            <Link
              href="/feed"
              className="inline-flex items-center rounded-full px-3 py-1.5 text-[12px] font-medium text-[#57544D] transition-colors hover:bg-[#161513]/[0.05] hover:text-[#161513] dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
            >
              Feed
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
          <p className="mt-1 text-[13.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
            Search any resident above or choose a minimal workspace below.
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

        {/* Unified MorphSearch + Resident Details / Edit / Delete Console */}
        <div className="mt-6">
          <MorphSearch
            items={residentSearchItems}
            placeholder="Search any resident to view details, edit, or delete..."
            limit={6}
            onSelect={(item) => {
              setSelectedAuthResidentId(item.id ?? null);
              setSpotlightDraft(null);
            }}
          />

          <AnimatePresence initial={false}>
            {selectedAuthResident && (
              <motion.div
                key={selectedAuthResident.id}
                initial={reduced ? false : { opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -6 }}
                transition={{ duration: 0.24, ease: EASE }}
                className="mt-3 rounded-3xl bg-[#F8F7FF] p-4 ring-1 ring-[#B8B8FF]/55 sm:p-5 dark:bg-[#171717] dark:ring-white/[0.12]"
              >
                <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex min-w-0 items-start gap-3">
                    {selectedAuthResident.avatar_url ? (
                      <img
                        src={selectedAuthResident.avatar_url}
                        alt=""
                        className="size-11 shrink-0 rounded-full object-cover ring-1 ring-[#161513]/10 dark:ring-white/15"
                      />
                    ) : (
                      <span className="grid size-11 shrink-0 place-items-center rounded-full bg-[#161513] font-mono text-[12.5px] font-semibold text-white dark:bg-white dark:text-black">
                        {getInitials(
                          selectedAuthResident.full_name ||
                            selectedAuthResident.email,
                        )}
                      </span>
                    )}

                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-[15px] font-semibold text-[#161513] dark:text-white">
                          {selectedAuthResident.full_name || "Unnamed Resident"}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                            ROLE_STYLES[selectedAuthResident.role] ??
                            ROLE_STYLES.student
                          }`}
                        >
                          {ROLE_LABELS[selectedAuthResident.role] ?? "Student"}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate font-mono text-[11.5px] text-[#57544D] dark:text-[#A1A1A1]">
                        {selectedAuthResident.email}
                      </p>
                      <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                        <span>{selectedAuthResident.roll_no || "No Roll No"}</span>
                        {selectedAuthResident.branch && (
                          <span>· {selectedAuthResident.branch}</span>
                        )}
                        <span>
                          ·{" "}
                          {selectedAuthResident.room_no
                            ? `Room ${selectedAuthResident.room_no}`
                            : "No Room"}
                        </span>
                        {selectedAuthResident.phone && (
                          <span>· {selectedAuthResident.phone}</span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    type="button"
                    aria-label="Close resident details"
                    onClick={() => {
                      setSelectedAuthResidentId(null);
                      setSpotlightDraft(null);
                    }}
                    className="grid size-8 shrink-0 cursor-pointer place-items-center self-end rounded-full text-[#57544D] hover:bg-[#161513]/[0.06] hover:text-[#161513] sm:self-start dark:text-[#A1A1A1] dark:hover:bg-white/[0.08] dark:hover:text-white"
                  >
                    ×
                  </button>
                </div>

                {/* Action Row: Edit Details + Hold to Delete User */}
                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-dashed border-[#161513]/[0.1] pt-3.5 dark:border-white/[0.1]">
                  <button
                    type="button"
                    onClick={() => {
                      if (spotlightDraft) {
                        setSpotlightDraft(null);
                      } else {
                        setSpotlightDraft({
                          id: selectedAuthResident.id,
                          full_name: selectedAuthResident.full_name ?? "",
                          roll_no: selectedAuthResident.roll_no ?? "",
                          branch: selectedAuthResident.branch ?? "",
                          room_no: selectedAuthResident.room_no ?? "",
                          phone: selectedAuthResident.phone ?? "",
                        });
                      }
                    }}
                    className="inline-flex h-10 cursor-pointer items-center rounded-full bg-white px-4 text-[12.5px] font-medium text-[#161513] ring-1 ring-inset ring-[#161513]/[0.1] hover:bg-[#161513]/[0.05] dark:bg-white/[0.08] dark:text-white dark:ring-white/[0.14] dark:hover:bg-white/[0.12]"
                  >
                    {spotlightDraft ? "Cancel Edit" : "Edit Details"}
                  </button>

                  {selectedAuthResident.id !== currentProfile?.id &&
                    selectedAuthResident.role !== "super_admin" &&
                    (isSuperAdmin ||
                      selectedAuthResident.role === "student") && (
                      <HoldToConfirm
                        key={`delete-${selectedAuthResident.id}`}
                        disabled={busyResidentId === selectedAuthResident.id}
                        duration={1200}
                        icon={<Trash2 className="size-4" />}
                        confirmedLabel="Deleted"
                        fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                        onConfirm={() =>
                          handleDeleteResident(selectedAuthResident)
                        }
                        className="ml-auto text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
                      >
                        Hold to Delete User
                      </HoldToConfirm>
                    )}
                </div>

                {/* Inline Edit Details Form inside Spotlight */}
                {spotlightDraft && (
                  <ResidentDetailsForm
                    draft={spotlightDraft}
                    busy={busyResidentId === selectedAuthResident.id}
                    onChange={setSpotlightDraft}
                    onCancel={() => setSpotlightDraft(null)}
                    onSubmit={(e) => {
                      e.preventDefault();
                      saveResidentDraft(spotlightDraft, () =>
                        setSpotlightDraft(null),
                      );
                    }}
                  />
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Organized Workspace Hub (when no section is open) OR Active Group PillTabs */}
        <AnimatePresence mode="wait">
          {!activeTab ? (
            <motion.div
              key="admin-hub"
              initial={reduced ? false : { opacity: 0, y: 8, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced
                  ? undefined
                  : { opacity: 0, y: -6, filter: "blur(4px)" }
              }
              transition={{ duration: 0.22, ease: EASE }}
              className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2"
            >
              {WORKSPACE_GROUPS.map((group) => {
                const items = group.items.filter(
                  (it) => !it.superAdminOnly || isSuperAdmin,
                );
                const isWideGroup = group.id === "directory";
                return (
                  <div
                    key={group.id}
                    className={`flex flex-col rounded-[24px] bg-white p-2 ring-1 ring-[#161513]/[0.08] shadow-[0_1px_2px_rgba(22,21,19,0.04),0_12px_32px_-16px_rgba(147,129,255,0.22)] dark:bg-[#171717] dark:ring-white/[0.1] dark:shadow-[0_18px_40px_-16px_rgba(0,0,0,0.85)] ${
                      isWideGroup ? "sm:col-span-2" : ""
                    }`}
                  >
                    <div className="border-b border-dashed border-[#161513]/[0.08] px-3 pb-2.5 pt-2 dark:border-white/[0.08]">
                      <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.07em] text-[#57544D] dark:text-[#A1A1A1]">
                        {group.title}
                      </span>
                    </div>

                    <div
                      className={`mt-1.5 flex-1 gap-1 ${
                        isWideGroup
                          ? "grid grid-cols-1 sm:grid-cols-2"
                          : "flex flex-col"
                      }`}
                    >
                      {items.map((item) => {
                        const Icon = item.icon;
                        const count = tabCounts[item.id] ?? 0;
                        const urgentHighlight = item.highlightBadge && count > 0;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => openTab(item.id)}
                            className="group flex w-full cursor-pointer items-center justify-between gap-2.5 rounded-2xl px-2.5 py-2.5 text-left transition-colors hover:bg-[#F8F7FF] dark:hover:bg-white/[0.06]"
                          >
                            <div className="flex min-w-0 items-center gap-2.5">
                              <span
                                className={`grid size-8 shrink-0 place-items-center rounded-xl ring-1 ring-inset transition-colors ${
                                  urgentHighlight
                                    ? "bg-[#9381FF] text-white ring-[#9381FF]"
                                    : "bg-[#F8F7FF] text-[#9381FF] ring-[#B8B8FF]/45 group-hover:bg-white dark:bg-white/[0.06] dark:text-[#B8B8FF] dark:ring-white/[0.08]"
                                }`}
                              >
                                <Icon className="size-4" />
                              </span>
                              <div className="min-w-0">
                                <p className="truncate text-[13px] font-semibold text-[#161513] dark:text-white">
                                  {item.label}
                                </p>
                                <p className="truncate text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                                  {item.hint}
                                </p>
                              </div>
                            </div>

                            <div className="flex shrink-0 items-center gap-1.5">
                              {count > 0 && (
                                <span
                                  className={`grid h-5 min-w-5 place-items-center rounded-full px-1.5 font-mono text-[10px] font-semibold tabular-nums ${
                                    urgentHighlight
                                      ? "bg-[#9381FF]/15 text-[#5b47d6] dark:bg-[#9381FF]/25 dark:text-[#B8B8FF]"
                                      : "bg-[#161513]/[0.06] text-[#57544D] dark:bg-white/[0.08] dark:text-[#A1A1A1]"
                                  }`}
                                >
                                  {count}
                                </span>
                              )}
                              <ChevronRight className="size-3.5 text-[#57544D]/60 transition-transform group-hover:translate-x-0.5 dark:text-[#A1A1A1]/60" />
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </motion.div>
          ) : (
            <motion.div
              key="admin-active-nav"
              initial={reduced ? false : { opacity: 0, y: 6, filter: "blur(4px)" }}
              animate={{ opacity: 1, y: 0, filter: "blur(0px)" }}
              exit={
                reduced
                  ? undefined
                  : { opacity: 0, y: -4, filter: "blur(4px)" }
              }
              transition={{ duration: 0.2, ease: EASE }}
              className="mt-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between"
            >
              <button
                type="button"
                onClick={() => openTab(null)}
                className="inline-flex h-9 w-fit cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 text-[12px] font-medium text-[#161513] shadow-[0_1px_2px_rgba(22,21,19,0.05)] ring-1 ring-inset ring-[#161513]/[0.1] transition-colors hover:bg-[#F8F7FF] dark:bg-[#171717] dark:text-white dark:ring-white/[0.12] dark:hover:bg-white/[0.08]"
              >
                <ArrowLeft className="size-3.5 text-[#9381FF]" />
                <span>All Sections</span>
                {activeGroup && (
                  <span className="font-mono text-[10.5px] text-[#57544D] dark:text-[#A1A1A1]">
                    · {activeGroup.title}
                  </span>
                )}
              </button>

              {activeGroupPillTabs.length > 1 && (
                <div className="max-w-full overflow-x-auto pb-1">
                  <PillTabs
                    tabs={activeGroupPillTabs}
                    value={activeTab}
                    onValueChange={(id) => openTab(id)}
                    label={activeGroup?.title ?? "Workspace tabs"}
                  />
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>

        {/* Status Toast / Feedback (slide or click to dismiss) */}
        <AnimatePresence>
          {banner && (
            <SwipeDismissCard
              key={banner.text}
              onDismiss={() => setBanner(null)}
              className="mt-4"
            >
              <motion.div
                initial={reduced ? false : { opacity: 0, y: -4 }}
                animate={{ opacity: 1, y: 0 }}
                exit={reduced ? undefined : { opacity: 0, y: -4 }}
                transition={{ duration: 0.2, ease: EASE }}
                role="status"
                className={`flex items-center justify-between gap-3 rounded-2xl px-4 py-2.5 text-[12.5px] ring-1 ring-inset ${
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
            </SwipeDismissCard>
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
                  className="mt-4 rounded-2xl bg-[#F8F7FF] p-4 ring-1 ring-[#B8B8FF]/45 dark:bg-[#171717] dark:ring-white/[0.1]"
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
                              <span className="rounded-full bg-[#B8B8FF]/45 px-2 py-0.5 font-mono text-[10px] font-semibold text-[#161513] dark:bg-[#9381FF]/25 dark:text-[#E9E6FF]">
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

                        <div className="flex shrink-0 flex-wrap items-center gap-2">
                          <button
                            type="button"
                            disabled={!tableReady}
                            onClick={() => {
                              setAddingForTab(false);
                              setEditingContactId(contact.id);
                              setContactDraft({ ...contact });
                            }}
                            className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#161513]/[0.05] px-3.5 text-[12px] font-medium text-[#161513] transition-colors hover:bg-[#161513]/[0.1] disabled:cursor-not-allowed disabled:opacity-45 dark:bg-white/[0.08] dark:text-white dark:hover:bg-white/[0.14]"
                          >
                            Edit
                          </button>
                          <HoldToConfirm
                            key={`del-contact-${contact.id}`}
                            disabled={!tableReady || isBusy}
                            duration={900}
                            icon={<Trash2 className="size-3.5" />}
                            confirmedLabel="Deleted"
                            fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                            onConfirm={() => handleDeleteContact(contact)}
                            className="h-9 px-3.5 text-[12px] text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
                          >
                            Hold to Delete
                          </HoldToConfirm>
                        </div>
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* RESIDENTS & DETAILS TAB */}
        {activeTab === "residents" && (
          <div className="mt-6 space-y-6">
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
                          className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#161513]/[0.05] px-3.5 text-[12px] font-medium text-[#161513] hover:bg-[#161513]/[0.1] dark:bg-white/[0.08] dark:text-white dark:hover:bg-white/[0.14]"
                        >
                          {isEditing ? "Cancel" : "Edit Details"}
                        </button>

                        {resident.id !== currentProfile?.id &&
                          resident.role !== "super_admin" &&
                          (isSuperAdmin || resident.role === "student") && (
                            <HoldToConfirm
                              key={`res-delete-${resident.id}`}
                              disabled={busyResidentId === resident.id}
                              duration={950}
                              icon={<Trash2 className="size-3.5" />}
                              confirmedLabel="Deleted"
                              fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                              onConfirm={() => handleDeleteResident(resident)}
                              className="h-9 px-3.5 text-[12px] text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
                            >
                              Hold to Delete
                            </HoldToConfirm>
                          )}
                      </div>
                    </div>

                    {/* Inline Resident Details Editor (Admin & Super Admin) */}
                    {isEditing && residentDraft && (
                      <ResidentDetailsForm
                        draft={residentDraft}
                        busy={busyResidentId === resident.id}
                        onChange={setResidentDraft}
                        onCancel={() => {
                          setEditingResidentId(null);
                          setResidentDraft(null);
                        }}
                        onSubmit={(e) => {
                          e.preventDefault();
                          saveResidentDraft(residentDraft, () => {
                            setEditingResidentId(null);
                            setResidentDraft(null);
                          });
                        }}
                      />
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
          <div className="mt-5 rounded-[24px] bg-white p-5 ring-1 ring-[#161513]/[0.08] shadow-[0_1px_2px_rgba(22,21,19,0.04),0_12px_32px_-16px_rgba(147,129,255,0.2)] dark:bg-[#171717] dark:ring-white/[0.1]">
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

        {/* MAKE ADMIN TAB (Single Unified Card: Pre-Approve Email + Active Roster + Pending Sign-Ups) */}
        {activeTab === "authorize" && isSuperAdmin && (
          <div className="mt-6">
            <div className="rounded-3xl bg-white p-5 ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#161513] dark:text-white">
                    Admins &amp; Pre-Approved Access ({privilegedResidents.length})
                  </h3>
                  <p className="mt-0.5 text-[12px] text-[#57544D] dark:text-[#A1A1A1]">
                    Enter any DTU or external email to promote immediately if signed
                    up, or auto-grant Admin when they join.
                  </p>
                </div>
              </div>

              <form
                onSubmit={(e) => e.preventDefault()}
                className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-[1fr_auto]"
              >
                <input
                  type="email"
                  list="jcb-resident-emails"
                  value={allowEmail}
                  onChange={(e) => setAllowEmail(e.target.value)}
                  placeholder="e.g. staff.jcb@gmail.com or student@dtu.ac.in"
                  className={INPUT_CLASS}
                />
                <datalist id="jcb-resident-emails">
                  {residents
                    .filter((r) => r.role === "student" && r.email)
                    .map((r) => (
                      <option key={r.id} value={r.email}>
                        {r.full_name || r.roll_no || r.email}
                      </option>
                    ))}
                </datalist>
                <HoldToConfirm
                  disabled={
                    allowBusy ||
                    !allowEmail.trim() ||
                    !allowEmail.includes("@")
                  }
                  duration={950}
                  icon={<ShieldCheck className="size-4" />}
                  confirmedLabel="Authorized"
                  fillClassName="bg-[#9381FF] dark:bg-[#9381FF]"
                  onConfirm={authorizeAllowlistEmail}
                  className="h-10 shrink-0 px-4 text-[12px]"
                >
                  Hold to Authorize
                </HoldToConfirm>
              </form>

              <div className="mt-5 space-y-2.5 border-t border-dashed border-[#161513]/[0.1] pt-4 dark:border-white/[0.1]">
                {privilegedResidents.map((person) => (
                  <div
                    key={person.id}
                    className="flex flex-col gap-3 rounded-2xl bg-[#F8F7FF] p-3.5 ring-1 ring-[#B8B8FF]/35 sm:flex-row sm:items-center sm:justify-between dark:bg-black/50 dark:ring-white/[0.08]"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {person.avatar_url ? (
                        <img
                          src={person.avatar_url}
                          alt=""
                          className="size-9 shrink-0 rounded-full object-cover ring-1 ring-[#161513]/10 dark:ring-white/15"
                        />
                      ) : (
                        <span className="grid size-9 shrink-0 place-items-center rounded-full bg-[#161513] font-mono text-[11px] font-semibold text-white dark:bg-white dark:text-black">
                          {getInitials(person.full_name || person.email)}
                        </span>
                      )}
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-[#161513] dark:text-white">
                            {person.full_name || "Unnamed"}
                          </span>
                          <span
                            className={`rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold ${
                              ROLE_STYLES[person.role] ?? ROLE_STYLES.admin
                            }`}
                          >
                            {ROLE_LABELS[person.role] ?? "Admin"}
                          </span>
                        </div>
                        <p className="truncate font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                          {person.email}
                        </p>
                      </div>
                    </div>

                    {person.role === "admin" && (
                      <HoldToConfirm
                        disabled={busyResidentId === person.id}
                        duration={950}
                        icon={<ShieldOff className="size-3.5" />}
                        confirmedLabel="Revoked"
                        fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                        onConfirm={() => handleRoleChange(person, "student")}
                        className="h-9 shrink-0 px-4 text-[12px] text-[#B4232C] ring-[#E5484D]/30 dark:text-[#ff9da0]"
                      >
                        Hold to Revoke
                      </HoldToConfirm>
                    )}
                  </div>
                ))}
              </div>

              {pendingAllowlist.length > 0 && (
                <div className="mt-5 border-t border-dashed border-[#161513]/[0.1] pt-4 dark:border-white/[0.1]">
                  <p className="font-mono text-[11px] uppercase tracking-[0.06em] text-[#57544D] dark:text-[#A1A1A1]">
                    Pending Sign-Up ({pendingAllowlist.length})
                  </p>
                  <div className="mt-2.5 space-y-2">
                    {pendingAllowlist.map((entry) => (
                      <div
                        key={entry.email}
                        className="flex flex-col gap-2.5 rounded-2xl bg-[#F8F7FF] p-3 ring-1 ring-[#B8B8FF]/35 sm:flex-row sm:items-center sm:justify-between dark:bg-black/50 dark:ring-white/[0.08]"
                      >
                        <div className="flex min-w-0 items-center gap-2">
                          <span className="truncate font-mono text-[12px] text-[#161513] dark:text-white">
                            {entry.email}
                          </span>
                          <span className="shrink-0 rounded-full bg-[#B8B8FF]/40 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-[#161513] dark:bg-[#9381FF]/20 dark:text-[#B8B8FF]">
                            Pending
                          </span>
                        </div>
                        <HoldToConfirm
                          disabled={allowBusy}
                          duration={900}
                          icon={<Trash2 className="size-3.5" />}
                          confirmedLabel="Removed"
                          fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                          onConfirm={() => handleRemoveAllowlist(entry.email)}
                          className="h-8 shrink-0 px-3.5 text-[11.5px] text-[#B4232C] ring-[#E5484D]/30 dark:text-[#ff9da0]"
                        >
                          Hold to Remove
                        </HoldToConfirm>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* REPORTED POSTS TAB (Admin: view & dismiss; Super Admin: also delete post) */}
        {activeTab === "reported" && (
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
                          className="inline-flex h-9 cursor-pointer items-center gap-1.5 rounded-full px-3.5 text-[12px] font-medium text-[#57544D] ring-1 ring-inset ring-[#161513]/12 hover:text-[#161513] disabled:cursor-wait dark:text-[#A1A1A1] dark:ring-white/15 dark:hover:text-white"
                        >
                          {isBusy && !isSuperAdmin ? (
                            <LiquidDots size="xs" className="text-current" />
                          ) : (
                            "Dismiss"
                          )}
                        </button>
                        {isSuperAdmin && (
                          <HoldToConfirm
                            key={`del-report-${ticket.id}`}
                            disabled={isBusy}
                            duration={950}
                            icon={<Trash2 className="size-3.5" />}
                            confirmedLabel="Deleted"
                            fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                            onConfirm={() =>
                              handleReportAction(ticket.id, "delete_ticket")
                            }
                            className="h-9 px-3.5 text-[12px] text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
                          >
                            Hold to Delete Post
                          </HoldToConfirm>
                        )}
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

                    <div className="mt-3 space-y-1.5 rounded-xl bg-[#F8F7FF] p-3 ring-1 ring-inset ring-[#B8B8FF]/35 dark:bg-black/50 dark:ring-white/[0.08]">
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

        {/* ANNOUNCEMENTS TAB (Admin & Super Admin: Create, Edit, Hold-to-Delete) */}
        {activeTab === "announcements" && (
          <div className="mt-6 space-y-5">
            {!announcementsTableReady ? (
              <div
                role="alert"
                className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-4 text-[12.5px] leading-relaxed text-amber-950 dark:border-amber-400/30 dark:bg-amber-400/[0.08] dark:text-amber-200"
              >
                Run <code className="font-mono">docs/sql/07_announcements.sql</code>{" "}
                in Supabase → SQL Editor and refresh this page to enable Hostel
                Announcements.
              </div>
            ) : (
              <>
                <form
                  onSubmit={handleSaveAnnouncement}
                  className="rounded-3xl bg-[#F8F7FF] p-5 ring-1 ring-[#B8B8FF]/45 dark:bg-[#171717] dark:ring-white/[0.1]"
                >
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-[#161513] dark:text-white">
                      {editingAnnId ? "Edit Announcement" : "New Hostel Announcement"}
                    </h3>
                    {editingAnnId && (
                      <button
                        type="button"
                        onClick={resetAnnouncementForm}
                        className="cursor-pointer font-mono text-[11px] text-[#57544D] hover:underline dark:text-[#A1A1A1]"
                      >
                        Cancel edit
                      </button>
                    )}
                  </div>
                  <p className="mt-0.5 text-[12px] text-[#57544D] dark:text-[#A1A1A1]">
                    Shows once as a popup to hostelites and stays pinned at the top
                    of the Feed.
                  </p>

                  <div className="mt-4 space-y-3">
                    <input
                      type="text"
                      required
                      maxLength={120}
                      value={annTitle}
                      onChange={(e) => setAnnTitle(e.target.value)}
                      placeholder="Announcement title (e.g. Water Tank Cleaning Tomorrow)"
                      className={INPUT_CLASS}
                    />
                    <textarea
                      rows={3}
                      required
                      maxLength={1200}
                      value={annBody}
                      onChange={(e) => setAnnBody(e.target.value)}
                      placeholder="Write the full notice details, timings, or instructions..."
                      className="w-full resize-none rounded-2xl bg-white p-3.5 text-[13px] text-[#161513] outline-none ring-1 ring-inset ring-[#161513]/[0.08] placeholder:text-[#57544D]/60 focus:ring-[#9381FF] dark:bg-black/60 dark:text-white dark:ring-white/[0.1] dark:placeholder:text-[#A1A1A1]/50"
                    />

                    <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <div className="flex rounded-full bg-white p-0.5 ring-1 ring-inset ring-[#161513]/[0.08] dark:bg-black/60 dark:ring-white/[0.1]">
                          {[
                            { id: "normal", label: "Normal" },
                            { id: "urgent", label: "Urgent" },
                          ].map((p) => (
                            <button
                              key={p.id}
                              type="button"
                              onClick={() => setAnnPriority(p.id)}
                              className={`cursor-pointer rounded-full px-3 py-1 text-[11.5px] font-medium transition-colors ${
                                annPriority === p.id
                                  ? p.id === "urgent"
                                    ? "bg-[#E5484D] text-white"
                                    : "bg-[#9381FF] text-white"
                                  : "text-[#57544D] dark:text-[#A1A1A1]"
                              }`}
                            >
                              {p.label}
                            </button>
                          ))}
                        </div>

                        <select
                          aria-label="Announcement expiry"
                          value={annExpiryHours}
                          onChange={(e) => setAnnExpiryHours(e.target.value)}
                          className="h-8 rounded-full bg-white px-3 font-mono text-[11px] text-[#161513] ring-1 ring-inset ring-[#161513]/[0.08] outline-none dark:bg-black/60 dark:text-white dark:ring-white/[0.1]"
                        >
                          <option value="24">Expires in 24h</option>
                          <option value="72">Expires in 3 days</option>
                          <option value="168">Expires in 7 days</option>
                          <option value="none">No expiry</option>
                        </select>
                      </div>

                      <button
                        type="submit"
                        disabled={annBusy}
                        className="inline-flex h-9 cursor-pointer items-center gap-2 rounded-full bg-[#9381FF] px-4 text-[12.5px] font-medium text-white hover:opacity-90 disabled:cursor-wait"
                      >
                        {annBusy ? (
                          <LiquidDots size="xs" className="text-white" />
                        ) : editingAnnId ? (
                          "Save Announcement"
                        ) : (
                          "Publish Announcement"
                        )}
                      </button>
                    </div>
                  </div>
                </form>

                <div className="space-y-3">
                  {announcements.length === 0 ? (
                    <div className="rounded-2xl border border-dashed border-[#161513]/[0.12] py-10 text-center text-[13px] text-[#57544D] dark:border-white/[0.12] dark:text-[#A1A1A1]">
                      No active announcements right now.
                    </div>
                  ) : (
                    announcements.map((ann) => (
                      <div
                        key={ann.id}
                        className="rounded-2xl bg-white p-4 ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]"
                      >
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              {ann.priority === "urgent" && (
                                <span className="rounded-full bg-[#E5484D]/12 px-2 py-0.5 font-mono text-[9.5px] font-semibold uppercase text-[#B4232C] dark:bg-[#E5484D]/20 dark:text-[#ff9da0]">
                                  Urgent
                                </span>
                              )}
                              <span className="text-[14px] font-semibold text-[#161513] dark:text-white">
                                {ann.title}
                              </span>
                            </div>
                            <div className="mt-1 flex flex-wrap items-center gap-2 font-mono text-[10.5px] text-[#57544D] dark:text-[#A1A1A1]">
                              <span>
                                Posted {formatRelativeTime(ann.created_at || ann.updated_at)}
                              </span>
                              <span className="rounded-full bg-[#161513]/[0.05] px-2 py-0.5 text-[10px] dark:bg-white/[0.08]">
                                {ann.expires_at
                                  ? `Expires ${formatFullDateTime(ann.expires_at)}`
                                  : "No expiry"}
                              </span>
                            </div>
                            <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
                              {ann.body}
                            </p>
                          </div>

                          <div className="flex shrink-0 flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => startEditAnnouncement(ann)}
                              className="inline-flex h-9 cursor-pointer items-center rounded-full bg-[#161513]/[0.05] px-3.5 text-[12px] font-medium text-[#161513] hover:bg-[#161513]/[0.1] dark:bg-white/[0.08] dark:text-white dark:hover:bg-white/[0.14]"
                            >
                              Edit
                            </button>
                            <HoldToConfirm
                              key={`del-ann-${ann.id}`}
                              disabled={annBusy}
                              duration={950}
                              icon={<Trash2 className="size-3.5" />}
                              confirmedLabel="Deleted"
                              fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                              onConfirm={() => handleDeleteAnnouncement(ann.id)}
                              className="h-9 px-3.5 text-[12px] text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
                            >
                              Hold to Delete
                            </HoldToConfirm>
                          </div>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </>
            )}
          </div>
        )}

        {/* DATABASE & STORAGE CLEANUP TAB (Super Admin Only) */}
        {activeTab === "cleanup" && isSuperAdmin && (
          <div className="mt-6 space-y-5">
            <div className="grid grid-cols-1 gap-5 md:grid-cols-[auto_1fr]">
              <QuotaGauge
                value={cleanupOverview?.photosStored ?? 0}
                goal={500}
                unit="ticket photos stored"
                color="#9381FF"
                captionTitle={`${cleanupOverview?.staleClosedPhotos ?? 0} stale closed`}
                captionSubtitle="30d photo · 180d ticket auto-prune"
                hoverTitle={`${cleanupOverview?.oldClosedTickets ?? 0} closed > 180d`}
                hoverSubtitle={`${cleanupOverview?.oldDismissedReports ?? 0} old dismissed reports`}
                className="mx-auto shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.18)]"
              />

              <div className="flex flex-col justify-between rounded-3xl bg-white p-5 ring-1 ring-[#161513]/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.04),0_12px_32px_-16px_rgba(0,0,0,0.14)] dark:bg-[#171717] dark:ring-white/[0.1]">
                <div>
                  <h3 className="text-[15px] font-semibold text-[#161513] dark:text-white">
                    Free-Tier Quota &amp; Storage Cleanup
                  </h3>
                  <p className="mt-1 text-[12.5px] leading-relaxed text-[#57544D] dark:text-[#A1A1A1]">
                    Automatic cron (<code className="font-mono">/api/cron/tickets</code>)
                    prunes photos 30 days after a ticket closes, removes dismissed
                    reports after 30 days, and archives closed tickets after 180 days.
                  </p>

                  <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3">
                    {[
                      {
                        label: "Total Tickets",
                        val: cleanupOverview?.totalTickets ?? 0,
                      },
                      {
                        label: "Closed Tickets",
                        val: cleanupOverview?.closedTickets ?? 0,
                      },
                      {
                        label: "Photos Stored",
                        val: cleanupOverview?.photosStored ?? 0,
                      },
                      {
                        label: "Photos > 30d",
                        val: cleanupOverview?.staleClosedPhotos ?? 0,
                      },
                      {
                        label: "Reports > 30d",
                        val: cleanupOverview?.oldDismissedReports ?? 0,
                      },
                      {
                        label: "Closed > 180d",
                        val: cleanupOverview?.oldClosedTickets ?? 0,
                      },
                    ].map((stat) => (
                      <div
                        key={stat.label}
                        className="rounded-2xl bg-[#F8F7FF] px-3 py-2.5 ring-1 ring-inset ring-[#B8B8FF]/35 dark:bg-black/50 dark:ring-white/[0.08]"
                      >
                        <p className="font-mono text-[10px] uppercase tracking-[0.04em] text-[#57544D] dark:text-[#A1A1A1]">
                          {stat.label}
                        </p>
                        <p className="mt-0.5 font-mono text-[16px] font-semibold tabular-nums text-[#161513] dark:text-white">
                          {stat.val}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-5 flex flex-wrap items-center gap-2.5 border-t border-dashed border-[#161513]/[0.1] pt-4 dark:border-white/[0.1]">
                  <a
                    href="/api/admin/cleanup?export=tickets"
                    className="inline-flex h-9 items-center rounded-full bg-[#F8F7FF] px-4 text-[12px] font-medium text-[#161513] ring-1 ring-inset ring-[#B8B8FF]/55 transition-colors hover:bg-[#B8B8FF]/30 dark:bg-white/[0.08] dark:text-white dark:ring-white/[0.14] dark:hover:bg-white/[0.14]"
                  >
                    Export Tickets JSON
                  </a>

                  <HoldToConfirm
                    disabled={cleanupBusy}
                    duration={950}
                    confirmedLabel="Cleaned"
                    fillClassName="bg-[#9381FF] dark:bg-[#9381FF]"
                    onConfirm={() => handleRunCleanup("recommended")}
                    className="h-9 px-4 text-[12px]"
                  >
                    Hold to Clean Stale (&gt;30d)
                  </HoldToConfirm>

                  <HoldToConfirm
                    disabled={cleanupBusy}
                    duration={1100}
                    icon={<Trash2 className="size-3.5" />}
                    confirmedLabel="Purged"
                    fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                    onConfirm={() => handleRunCleanup("all_closed_photos")}
                    className="h-9 px-4 text-[12px] text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
                  >
                    Hold to Purge All Closed Photos
                  </HoldToConfirm>

                  <HoldToConfirm
                    disabled={cleanupBusy}
                    duration={1200}
                    confirmedLabel="Rooms Reset"
                    fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                    onConfirm={() => handleRunCleanup("reset_student_rooms")}
                    className="h-9 px-4 text-[12px] text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
                  >
                    Hold to Reset Student Rooms (New Year)
                  </HoldToConfirm>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* DEVELOPER NOTES / FEATURE REQUESTS TAB (Super Admin Only) */}
        {activeTab === "feedback" && isSuperAdmin && (
          <div className="mt-6 space-y-3">
            {!feedbackTableReady ? (
              <div
                role="alert"
                className="rounded-2xl border border-amber-500/35 bg-amber-500/[0.08] p-4 text-[12.5px] leading-relaxed text-amber-950 dark:border-amber-400/30 dark:bg-amber-400/[0.08] dark:text-amber-200"
              >
                Run <code className="font-mono">docs/sql/06_feature_requests.sql</code>{" "}
                in Supabase → SQL Editor and refresh this page to enable the
                Developer Notes inbox.
              </div>
            ) : feedbackItems.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-[#161513]/[0.12] py-12 text-center text-[13px] text-[#57544D] dark:border-white/[0.12] dark:text-[#A1A1A1]">
                No feature requests or developer notes yet.
              </div>
            ) : (
              feedbackItems.map((item) => {
                const isBusy = busyFeedbackId === item.id;
                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-white p-4 ring-1 ring-[#161513]/[0.08] dark:bg-[#171717] dark:ring-white/[0.1]"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="rounded-full bg-[#9381FF]/15 px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase text-[#5b47d6] dark:text-[#B8B8FF]">
                            {item.category}
                          </span>
                          <span className="text-[13.5px] font-semibold text-[#161513] dark:text-white">
                            {item.author?.full_name || "JCB Resident"}
                          </span>
                          <span className="font-mono text-[11px] text-[#57544D] dark:text-[#A1A1A1]">
                            {item.author?.roll_no || item.author?.email}
                            {item.author?.room_no
                              ? ` · Room ${item.author.room_no}`
                              : ""}
                          </span>
                        </div>
                        <p className="mt-2 text-[13px] leading-relaxed text-[#161513] dark:text-white/90">
                          {item.message}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-1.5">
                        {["new", "planned", "done"].map((st) => {
                          const active = item.status === st;
                          return (
                            <button
                              key={st}
                              type="button"
                              disabled={isBusy || active}
                              onClick={() => handleFeedbackStatus(item.id, st)}
                              className={`h-8 cursor-pointer rounded-full px-3 font-mono text-[10.5px] font-medium uppercase transition-colors disabled:cursor-default ${
                                active
                                  ? "bg-[#9381FF] text-white"
                                  : "bg-[#F8F7FF] text-[#57544D] ring-1 ring-inset ring-[#B8B8FF]/45 hover:text-[#161513] dark:bg-black/60 dark:text-[#A1A1A1] dark:ring-white/[0.1] dark:hover:text-white"
                              }`}
                            >
                              {st}
                            </button>
                          );
                        })}

                        <HoldToConfirm
                          key={`del-fb-${item.id}`}
                          disabled={isBusy}
                          duration={900}
                          icon={<Trash2 className="size-3.5" />}
                          confirmedLabel="Deleted"
                          fillClassName="bg-[#E5484D] dark:bg-[#E5484D]"
                          onConfirm={() => handleDeleteFeedback(item.id)}
                          className="h-8 px-3 text-[11.5px] text-[#B4232C] ring-[#E5484D]/35 dark:text-[#ff9da0]"
                        >
                          Hold to Delete
                        </HoldToConfirm>
                      </div>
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

/**
 * Shared inline editor for updating a resident's profile details (used in both the
 * top MorphSearch spotlight card and the Residents & Details list tab).
 */
function ResidentDetailsForm({ draft, busy, onChange, onCancel, onSubmit }) {
  return (
    <form
      onSubmit={onSubmit}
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
            value={draft.full_name}
            onChange={(e) => onChange({ ...draft, full_name: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>

        <div>
          <label className="mb-1 block px-1 text-[11px] font-medium text-[#57544D] dark:text-[#A1A1A1]">
            Roll No
          </label>
          <input
            type="text"
            value={draft.roll_no}
            onChange={(e) => onChange({ ...draft, roll_no: e.target.value })}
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
            value={draft.room_no}
            onChange={(e) => onChange({ ...draft, room_no: e.target.value })}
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
            value={draft.branch}
            onChange={(e) => onChange({ ...draft, branch: e.target.value })}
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
            value={draft.phone}
            onChange={(e) => onChange({ ...draft, phone: e.target.value })}
            placeholder="Optional"
            className={INPUT_CLASS}
          />
        </div>
      </div>

      <div className="mt-3 flex justify-end gap-2">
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
          {busy ? <LiquidDots size="xs" className="text-current" /> : "Save Details"}
        </button>
      </div>
    </form>
  );
}
