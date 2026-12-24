import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  fetchWhatsappCommunityUrlUncached,
  SITE_SETTINGS_CACHE_TAG,
  WHATSAPP_SETTING_KEY,
} from "@/lib/settings";
import { createAdminClient } from "@/lib/supabase/admin";
import { requireStaffProfile } from "@/lib/supabase/auth-access";

const WHATSAPP_URL_PREFIX = "https://chat.whatsapp.com/";

export async function GET() {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const result = await fetchWhatsappCommunityUrlUncached();
  return NextResponse.json(result);
}

export async function PATCH(request) {
  const gate = await requireStaffProfile("admin");
  if (!gate.ok) {
    return NextResponse.json({ error: gate.error }, { status: gate.status });
  }

  const body = await request.json().catch(() => ({}));
  const rawUrl = String(body?.whatsapp_community_url ?? "").trim();

  if (
    !rawUrl ||
    !rawUrl.startsWith(WHATSAPP_URL_PREFIX) ||
    rawUrl.length <= WHATSAPP_URL_PREFIX.length ||
    rawUrl.length > 300
  ) {
    return NextResponse.json(
      {
        error:
          "Enter a valid official WhatsApp invite link starting with https://chat.whatsapp.com/",
      },
      { status: 400 }
    );
  }

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("site_settings")
    .upsert(
      {
        key: WHATSAPP_SETTING_KEY,
        value: rawUrl,
        updated_by: gate.user.id,
      },
      { onConflict: "key" }
    )
    .select("value, updated_at")
    .single();

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  revalidateTag(SITE_SETTINGS_CACHE_TAG, { expire: 0 });
  revalidatePath("/");

  return NextResponse.json({
    url: data.value,
    updatedAt: data.updated_at,
  });
}
