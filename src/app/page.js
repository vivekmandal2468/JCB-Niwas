import { Suspense } from "react";
import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { TrustBanner } from "@/components/trust-banner";
import { StudentCouncil } from "@/components/student-council";
import { ComplaintContacts } from "@/components/complaint-contacts";
import { HostelStaff } from "@/components/hostel-staff";
import { CommunityOrbit } from "@/components/community-orbit";
import { FaqSection } from "@/components/faq-section";
import { Footer } from "@/components/footer";
import { getDirectoryData } from "@/lib/directory";

async function LiveDirectorySections() {
  const { studentCouncil, maintenanceContacts, hostelStaff } =
    await getDirectoryData();

  return (
    <>
      <StudentCouncil members={studentCouncil} />
      <ComplaintContacts contacts={maintenanceContacts} />
      <HostelStaff staff={hostelStaff} />
    </>
  );
}

function DirectoryFallbackSections() {
  return (
    <>
      <StudentCouncil />
      <ComplaintContacts />
      <HostelStaff />
    </>
  );
}

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      {/* <Header /> */}
      <main className="flex-1 divide-y divide-dashed divide-[#161513]/[0.12] dark:divide-white/[0.12]">
        <Hero />
        <TrustBanner />
        <Suspense fallback={<DirectoryFallbackSections />}>
          <LiveDirectorySections />
        </Suspense>
        <CommunityOrbit />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
