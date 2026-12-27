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
import { HOSTEL_FAQS } from "@/lib/hostel-data";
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

const SITE_URL = getSiteUrl();

const STRUCTURED_DATA = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#website`,
      name: SITE_NAME,
      alternateName: [
        "JCB Hostel DTU",
        "Sir Jagdish Chandra Bose Hostel Portal, DTU",
        "DTU JCB Hostel",
      ],
      description: SITE_DESCRIPTION,
      url: SITE_URL,
    },
    {
      "@type": "Residence",
      "@id": `${SITE_URL}/#hostel`,
      name: "Sir Jagdish Chandra Bose Hostel (JCB Hostel), DTU",
      url: SITE_URL,
      address: {
        "@type": "PostalAddress",
        streetAddress: "Delhi Technological University, Shahbad Daulatpur, Bawana Road",
        addressLocality: "Rohini, New Delhi",
        addressRegion: "Delhi",
        postalCode: "110042",
        addressCountry: "IN",
      },
    },
    {
      "@type": "FAQPage",
      "@id": `${SITE_URL}/#faq`,
      mainEntity: HOSTEL_FAQS.map((faq) => ({
        "@type": "Question",
        name: faq.question,
        acceptedAnswer: {
          "@type": "Answer",
          text: faq.answer,
        },
      })),
    },
  ],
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
      <main className="flex-1 divide-y divide-[#161513]/[0.06] dark:divide-white/[0.06]">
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
