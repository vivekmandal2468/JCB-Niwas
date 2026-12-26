export const TICKET_CATEGORIES = [
  { id: "ELECTRICITY", label: "Electricity" },
  { id: "PLUMBING", label: "Plumbing" },
  { id: "WATER_COOLER", label: "Water Cooler" },
  { id: "WIFI", label: "Wi-Fi / LAN" },
  { id: "CLEANLINESS", label: "Cleanliness" },
  { id: "FURNITURE", label: "Furniture" },
  { id: "OTHER", label: "Other" },
];

export const TICKET_FLOORS = [
  { id: "GROUND", label: "Ground Floor" },
  { id: "FIRST", label: "First Floor" },
  { id: "SECOND", label: "Second Floor" },
  { id: "THIRD", label: "Third Floor" },
  { id: "COMMON_AREA", label: "Common Area" },
];

export const TICKET_TABS = {
  live: ["open", "resolved", "reopened"],
  past: ["closed"],
};

export const TICKET_SORTS = new Set(["newest", "oldest", "upvotes"]);

export const DAILY_TICKET_LIMIT = 2;
export const DAILY_TICKET_LIMIT_OVERRIDES = {
  "vivekkumarmandal_23se176@dtu.ac.in": 15,
};
export const MAX_REOPEN_COUNT = 2;

export function getDailyTicketLimit(email = "") {
  const normalized = String(email).trim().toLowerCase();
  return DAILY_TICKET_LIMIT_OVERRIDES[normalized] ?? DAILY_TICKET_LIMIT;
}
export const TICKET_PHOTO_BUCKET = "ticket-photos";

const CATEGORY_SET = new Set(TICKET_CATEGORIES.map((c) => c.id));
const FLOOR_SET = new Set(TICKET_FLOORS.map((f) => f.id));
const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export function isValidUuid(value) {
  return typeof value === "string" && UUID_RE.test(value.trim());
}

/**
 * Validates and normalizes ticket content fields for create (full) or edit (partial).
 */
export function validateTicketFields(body, { partial = false, userId = "" } = {}) {
  const data = {};

  if (!partial || body?.title !== undefined) {
    const title = String(body?.title ?? "").trim();
    if (title.length < 3 || title.length > 120) {
      return { ok: false, error: "Title must be between 3 and 120 characters." };
    }
    data.title = title;
  }

  if (!partial || body?.description !== undefined) {
    const description = String(body?.description ?? "").trim();
    if (description.length < 5 || description.length > 1000) {
      return {
        ok: false,
        error: "Description must be between 5 and 1000 characters.",
      };
    }
    data.description = description;
  }

  if (!partial || body?.category !== undefined) {
    const category = String(body?.category ?? "").trim().toUpperCase();
    if (!CATEGORY_SET.has(category)) {
      return { ok: false, error: "Select a valid issue category." };
    }
    data.category = category;
  }

  if (!partial || body?.floor !== undefined) {
    const floor = String(body?.floor ?? "").trim().toUpperCase();
    if (!FLOOR_SET.has(floor)) {
      return { ok: false, error: "Select a valid floor or common area." };
    }
    data.floor = floor;
  }

  if (!partial || body?.spot !== undefined) {
    const spot = String(body?.spot ?? "").trim();
    if (spot.length < 2 || spot.length > 120) {
      return {
        ok: false,
        error: "Exact spot must be between 2 and 120 characters.",
      };
    }
    data.spot = spot;
  }

  if (body?.photo_path !== undefined) {
    if (body.photo_path === null || body.photo_path === "") {
      data.photo_path = null;
    } else if (typeof body.photo_path === "string") {
      const cleanPath = body.photo_path.trim();
      const ownsPath = userId ? cleanPath.startsWith(`${userId}/`) : true;
      if (!ownsPath || cleanPath.includes("..") || cleanPath.length > 255) {
        return { ok: false, error: "Invalid photo path." };
      }
      data.photo_path = cleanPath;
    } else {
      return { ok: false, error: "Invalid photo path." };
    }
  }

  if (partial && Object.keys(data).length === 0) {
    return { ok: false, error: "Provide at least one field to update." };
  }

  return { ok: true, data };
}

export function getTicketCategoryLabel(id) {
  return TICKET_CATEGORIES.find((c) => c.id === id)?.label ?? id;
}

export function getTicketFloorLabel(id) {
  return TICKET_FLOORS.find((f) => f.id === id)?.label ?? id;
}
