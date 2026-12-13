import { Suspense } from "react";
import { AuthPortal } from "@/components/auth-portal";
import { Loader } from "@/components/loader";

export const metadata = {
  title: "Create account · JCB Niwas",
  description: "Register with your @dtu.ac.in email for JCB Niwas.",
  robots: { index: false, follow: false },
};

export default function SignupPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <Loader variant="section" label="Loading registration..." />
        </div>
      }
    >
      <AuthPortal defaultMode="signup" />
    </Suspense>
  );
}
