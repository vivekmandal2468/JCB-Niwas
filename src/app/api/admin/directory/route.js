import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  DIRECTORY_CACHE_TAG,
  fetchDirectoryContactsUncached,
} from "@/lib/directory";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";

const ALLOWED_CATEGORIES = new Set([
  "STUDENT_COUNCIL",
  "MAINTENANCE",
  "ATTENDANT",
  "ADMINISTRATION",
]);

function sanitizeContactInput(body) {
  const category = String(body?.category ?? "").trim().toUpperCase();
  const roleTitle = String(body?.role_title ?? "").trim().slice(0, 120);
  const personName = String(body?.person_name ?? "").trim().slice(0, 100);
  const phoneNumber = String(body?.phone_number ?? "").trim().slice(0, 32);
  const shiftOrRoom = String(body?.shift_or_room ?? "").trim().slice(0, 120);
  const parsedSort = Number.parseInt(String(body?.sort_order ?? "100"), 10);
  const sortOrder = Number.isFinite(parsedSort)
    ? Math.max(0, Math.min(9999, parsedSort))
    : 100;

  return {
    category,
    role_title: roleTitle,
    person_name: personName,
    phone_number: phoneNumber,
    shift_or_room: shiftOrRoom,
    sort_order: sortOrder,
  };
}

function invalidateDirectoryCache() {
  revalidateTag(DIRECTORY_CACHE_TAG, { expire: 0 });
  revalidatePath("/");
}

export async function GET() {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const data = await fetchDirectoryContactsUncached();
  return NextResponse.json(data);
}

export async function POST(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const payload = sanitizeContactInput(body);

  if (!ALLOWED_CATEGORIES.has(payload.category)) {
    return NextResponse.json(
      { error: "Invalid directory category." },
      { status: 400 },
    );
  }
  if (!payload.role_title || !payload.person_name) {
    return NextResponse.json(
      { error: "Role/title and contact name are required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("directory_contacts")
    .insert(payload)
    .select(
      "id, category, role_title, person_name, phone_number, shift_or_room, sort_order",
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  invalidateDirectoryCache();
  return NextResponse.json({ contact: data }, { status: 201 });
}

export async function PATCH(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const id = String(body?.id ?? "").trim();
  if (!id) {
    return NextResponse.json(
      { error: "Contact id is required." },
      { status: 400 },
    );
  }

  const payload = sanitizeContactInput(body);
  if (!ALLOWED_CATEGORIES.has(payload.category)) {
    return NextResponse.json(
      { error: "Invalid directory category." },
      { status: 400 },
    );
  }
  if (!payload.role_title || !payload.person_name) {
    return NextResponse.json(
      { error: "Role/title and contact name are required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("directory_contacts")
    .update(payload)
    .eq("id", id)
    .select(
      "id, category, role_title, person_name, phone_number, shift_or_room, sort_order",
    )
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  invalidateDirectoryCache();
  return NextResponse.json({ contact: data });
}

export async function DELETE(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const id = String(body?.id ?? "").trim();
  if (!id) {
    return NextResponse.json(
      { error: "Contact id is required." },
      { status: 400 },
    );
  }

  const admin = createAdminClient();
  const { error } = await admin
    .from("directory_contacts")
    .delete()
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  invalidateDirectoryCache();
  return NextResponse.json({ deleted: true, id });
}
