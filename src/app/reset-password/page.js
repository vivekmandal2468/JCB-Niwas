import { Suspense } from "react";
import { Loader } from "@/components/loader";
import { ResetPasswordPortal } from "@/components/reset-password-portal";

export const metadata = {
  title: "Reset Password · JCB Niwas",
  description: "Choose a new password for your JCB Niwas account.",
  robots: { index: false, follow: false },
};

export default function ResetPasswordPage() {
  return (
    <Suspense
      fallback={
        <div className="flex flex-1 items-center justify-center">
          <Loader variant="section" label="Loading password recovery..." />
        </div>
      }
    >
      <ResetPasswordPortal />
    </Suspense>
  );
}
