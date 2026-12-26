import { LegalPage } from "@/components/legal-page";
import { OG_IMAGE } from "@/lib/site";

export const metadata = {
  title: "Privacy Policy · JCB Niwas",
  description:
    "How JCB Niwas handles DTU resident authentication, profile fields, and cookies.",
  alternates: { canonical: "/privacy" },
  openGraph: {
    title: "Privacy Policy · JCB Niwas",
    description:
      "How JCB Niwas handles DTU resident authentication, profile fields, and cookies.",
    url: "/privacy",
    images: [OG_IMAGE],
  },
};

const PRIVACY_SECTIONS = [
  {
    heading: "1. Independent Notice (Not an Official DTU App)",
    body: "This is not an official application of Delhi Technological University (DTU). JCB Niwas is an independent, student-maintained portal built for J.C. Bose Hostel residents.",
  },
  {
    heading: "2. Account & Identity Data",
    body: "JCB Niwas restricts student access to verified @dtu.ac.in accounts (plus explicitly allowlisted hostel staff/admins). When you sign in, we store your email, derived full name, roll number, branch, optional room number, phone number (if added by staff), and role in Supabase.",
  },
  {
    heading: "3. Cookies & Local Preferences",
    body: "We use essential authentication cookies managed by Supabase SSR to keep you signed in, an HttpOnly jcb_vid cookie to count unique portal visitors without profiling, and browser localStorage (jcb-theme, jcb-sound) to remember your theme and sound settings.",
  },
  {
    heading: "4. Public Directory & Access",
    body: "The Home Page directory displays official Student Council, Maintenance, and Hostel Staff contact details managed by hostel admins. Individual student room numbers and profiles are accessible only to signed-in users and authorized hostel administrators.",
  },
  {
    heading: "5. Updates & Removal",
    body: "Residents can update their room number anytime from Profile. For name, phone, or account corrections or deletion requests, contact the JCB Hostel Office or Student Council.",
  },
];

export default function PrivacyPage() {
  return (
    <LegalPage
      eyebrow="Privacy"
      title="Privacy Policy"
      updated="December 2026"
      summary="JCB Niwas is a student-built portal for Sir Jagdish Chandra Bose (JCB) Hostel residents. This is not an official app of Delhi Technological University (DTU). We collect only the minimum information required to verify residency and run hostel support tools."
      sections={PRIVACY_SECTIONS}
    />
  );
}
