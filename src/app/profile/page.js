import { Suspense } from "react";
import { io } from "next/cache";
import { redirect } from "next/navigation";
import { Loader } from "@/components/loader";
import { ProfilePortal } from "@/components/profile-portal";
import { isDtuEmail, parseDtuEmail } from "@/lib/dtu";
import { syncUserProfile } from "@/lib/supabase/auth-access";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Profile · JCB Niwas",
  description: "Resident profile, room details, and theme preferences.",
  robots: { index: false, follow: false },
};

async function ProfileContent() {
  // With cacheComponents + partialPrefetching, Supabase's internal Date.now() check
  // runs after cookies() unless we opt this Suspense branch out of runtime prefetching.
  await io();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=/profile");
  }

  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const emailIsDtu = isDtuEmail(user.email || "");
  const parsedFromEmail = emailIsDtu ? parseDtuEmail(user.email) : null;
  const needsDtuBackfill =
    !profile ||
    (emailIsDtu &&
      (!profile.roll_no ||
        (profile.full_name &&
          !/\s/.test(profile.full_name) &&
          parsedFromEmail?.emailFormattedName?.includes(" ") &&
          profile.full_name.toLowerCase() ===
            parsedFromEmail.nameSlug.toLowerCase())));

  if (needsDtuBackfill) {
    const synced = await syncUserProfile(user);
    if (!synced.allowed) {
      await supabase.auth.signOut();
      redirect("/login?error=dtu_only");
    }
    profile = synced.profile;
  }

  return <ProfilePortal initialProfile={profile} />;
}

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <Loader variant="section" label="Loading resident profile..." />
        </div>
      }
    >
      <ProfileContent />
    </Suspense>
  );
}
