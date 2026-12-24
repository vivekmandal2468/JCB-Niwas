import { unstable_cache } from "next/cache";
import { WHATSAPP_COMMUNITY_URL } from "@/lib/hostel-data";
import { createAdminClient } from "@/lib/supabase/admin";

export const SITE_SETTINGS_CACHE_TAG = "site-settings";
export const WHATSAPP_SETTING_KEY = "whatsapp_community_url";

/**
 * Fetches the WhatsApp community URL directly from Supabase (uncached, for /admin).
 */
export async function fetchWhatsappCommunityUrlUncached() {
  try {
    const admin = createAdminClient();
    const { data, error } = await admin
      .from("site_settings")
      .select("value, updated_at")
      .eq("key", WHATSAPP_SETTING_KEY)
      .maybeSingle();

    if (error || typeof data?.value !== "string") {
      return {
        url: WHATSAPP_COMMUNITY_URL,
        source: "fallback",
        updatedAt: null,
      };
    }

    return {
      url: data.value,
      source: "supabase",
      updatedAt: data.updated_at ?? null,
    };
  } catch {
    return {
      url: WHATSAPP_COMMUNITY_URL,
      source: "fallback",
      updatedAt: null,
    };
  }
}

/**
 * Cached loader for the public Home Page (`/`).
 */
export const getWhatsappCommunityUrl = unstable_cache(
  async () => {
    const result = await fetchWhatsappCommunityUrlUncached();
    return result.url;
  },
  [SITE_SETTINGS_CACHE_TAG, WHATSAPP_SETTING_KEY],
  { tags: [SITE_SETTINGS_CACHE_TAG], revalidate: 60 }
);
