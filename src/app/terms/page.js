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
    heading: "1. Independent Notice (Not an Official DTU App)",
    body: "This is not an official application or service of Delhi Technological University (DTU). JCB Niwas is an independent, student-maintained community portal created solely for J.C. Bose Hostel residents, and DTU is not responsible for its operation or user-submitted content.",
  },
  {
    heading: "2. Eligibility",
    body: "Sign-in is limited to Delhi Technological University students with an active @dtu.ac.in email address and hostel staff or administrators pre-approved on the admin allowlist.",
  },
  {
    heading: "3. Accurate Information & Conduct",
    body: "Residents must maintain accurate room details and use hostel contact lines, directory information, and issue-reporting tools respectfully and solely for genuine hostel maintenance and community coordination.",
  },
  {
    heading: "4. Directory & Helpline Availability",
    body: "Helpline numbers, shift timings, and council contacts are maintained by hostel administrators as a convenience reference. During emergencies, always follow official DTU campus security and hostel office instructions.",
  },
  {
    heading: "5. Administration & Moderation",
    body: "Hostel Admins and Super Admins may update directory listings, correct resident records, or revoke access for accounts that violate hostel guidelines or misuse the portal.",
  },
];

export default function TermsPage() {
  return (
    <LegalPage
      eyebrow="Terms"
      title="Terms of Service"
      updated="December 2026"
      summary="This is not an official application of Delhi Technological University (DTU). By accessing or signing in to JCB Niwas, you agree to use this student-built hostel portal responsibly as a resident, staff member, or administrator."
      sections={TERMS_SECTIONS}
    />
  );
}
