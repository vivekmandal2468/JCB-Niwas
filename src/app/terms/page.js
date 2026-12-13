import { LegalPage } from "@/components/legal-page";
import { OG_IMAGE } from "@/lib/site";

export const metadata = {
  title: "Terms of Service · JCB Niwas",
  description:
    "Usage guidelines for the Sir Jagdish Chandra Bose (JCB) Hostel portal at DTU.",
  alternates: { canonical: "/terms" },
  openGraph: {
    title: "Terms of Service · JCB Niwas",
    description:
      "Usage guidelines for the Sir Jagdish Chandra Bose (JCB) Hostel portal at DTU.",
    url: "/terms",
    images: [OG_IMAGE],
  },
};

const TERMS_SECTIONS = [
  {
    heading: "1. Eligibility",
    body: "Sign-in is limited to Delhi Technological University students with an active @dtu.ac.in email address and hostel staff or administrators pre-approved on the admin allowlist.",
  },
  {
    heading: "2. Accurate Information & Conduct",
    body: "Residents must maintain accurate room details and use hostel contact lines, directory information, and upcoming issue-reporting tools respectfully and solely for genuine hostel maintenance and community coordination.",
  },
  {
    heading: "3. Directory & Helpline Availability",
    body: "Helpline numbers, shift timings, and council contacts are maintained by hostel administrators as a convenience reference. During emergencies, always follow official DTU campus security and hostel office instructions.",
  },
  {
    heading: "4. Administration & Moderation",
    body: "Hostel Admins and Super Admins may update directory listings, correct resident records, or revoke access for accounts that violate DTU hostel guidelines or misuse the portal.",
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of Service"
      updated="December 2026"
      summary="By accessing or signing in to JCB Niwas, you agree to use the portal responsibly as a resident, staff member, or administrator of JCB Hostel, DTU."
      sections={TERMS_SECTIONS}
    />
  );
}
