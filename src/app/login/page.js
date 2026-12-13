import { Suspense } from "react";
import { AuthPortal } from "@/components/auth-portal";
import { Loader } from "@/components/loader";

export const metadata = {
  title: "Sign in · JCB Niwas",
  description: "Sign in with your @dtu.ac.in account to access JCB Niwas.",
  robots: { index: false, follow: false },
};

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <Loader variant="section" label="Loading sign in..." />
        </div>
      }
    >
      <AuthPortal defaultMode="signin" />
    </Suspense>
  );
}
