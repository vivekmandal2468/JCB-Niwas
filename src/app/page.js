import { Header } from "@/components/header";
import { Hero } from "@/components/hero";
import { TrustBanner } from "@/components/trust-banner";
import { StudentCouncil } from "@/components/student-council";
import { ComplaintContacts } from "@/components/complaint-contacts";
import { HostelStaff } from "@/components/hostel-staff";
import { CommunityOrbit } from "@/components/community-orbit";
import { FaqSection } from "@/components/faq-section";
import { Footer } from "@/components/footer";

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <Header />
      <main className="flex-1 divide-y divide-dashed divide-[#161513]/[0.12] dark:divide-white/[0.12]">
        <Hero />
        <TrustBanner />
        <StudentCouncil />
        <ComplaintContacts />
        <HostelStaff />
        <CommunityOrbit />
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
