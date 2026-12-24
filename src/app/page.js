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
import { getWhatsappCommunityUrl } from "@/lib/settings";
import {
  OG_IMAGE,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TITLE,
  getSiteUrl,
} from "@/lib/site";

export const dynamic = "force-dynamic";

export const metadata = {
  alternates: {
    canonical: "/",
  },
  openGraph: {
    title: SITE_TITLE,
    description: SITE_DESCRIPTION,
    url: "/",
    images: [OG_IMAGE],
  },
};

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: SITE_NAME,
  alternateName: "Sir Jagdish Chandra Bose Hostel Portal, DTU",
  description: SITE_DESCRIPTION,
  url: getSiteUrl(),
  publisher: {
    "@type": "Organization",
    name: "Sir Jagdish Chandra Bose Hostel, Delhi Technological University",
  },
};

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

async function LiveCommunityOrbit() {
  const inviteUrl = await getWhatsappCommunityUrl();
  return <CommunityOrbit inviteUrl={inviteUrl} />;
}

export default function Home() {
  return (
    <div className="flex flex-1 flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(STRUCTURED_DATA) }}
      />
      <Header />
      <main className="flex-1 divide-y divide-dashed divide-[#161513]/[0.12] dark:divide-white/[0.12]">
        <Hero />
        <TrustBanner />
        <Suspense fallback={<DirectoryFallbackSections />}>
          <LiveDirectorySections />
        </Suspense>
        <Suspense fallback={<CommunityOrbit />}>
          <LiveCommunityOrbit />
        </Suspense>
        <FaqSection />
      </main>
      <Footer />
    </div>
  );
}
