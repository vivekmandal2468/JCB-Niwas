import { Suspense } from "react";
import { redirect } from "next/navigation";
import { Loader } from "@/components/loader";
import { ProfilePortal } from "@/components/profile-portal";
import { cleanDtuDisplayName, isDtuEmail, parseDtuEmail } from "@/lib/dtu";
import { syncUserProfile } from "@/lib/supabase/auth-access";
import { createClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Profile · JCB Niwas",
  description: "Resident profile, room details, and theme preferences.",
  robots: { index: false, follow: false },
};

async function ProfileContent() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/signup?next=/profile");
  }

  let { data: profile } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", user.id)
    .maybeSingle();

  const emailIsDtu = isDtuEmail(user.email || "");
  const parsedFromEmail = emailIsDtu ? parseDtuEmail(user.email) : null;
  const storedName = profile?.full_name?.trim() || "";
  const cleanedStored = cleanDtuDisplayName(storedName);
  const needsDtuBackfill =
    !profile ||
    (storedName && cleanedStored !== storedName) ||
    (emailIsDtu &&
      (!profile.roll_no ||
        (cleanedStored &&
          !/\s/.test(cleanedStored) &&
          parsedFromEmail?.emailFormattedName?.includes(" ") &&
          cleanedStored.toLowerCase() ===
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
