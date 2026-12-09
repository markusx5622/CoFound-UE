import type { Metadata } from "next";
import { Suspense } from "react";
import AuthActionHandler from "@/components/auth-action-handler";

export const metadata: Metadata = {
  title: "Verificación de cuenta",
  description: "Verificación de correo institucional y gestión de acceso en CoFound UE.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function AuthActionPage() {
  return (
    <Suspense
      fallback={
        <div className="flex-grow flex items-center justify-center min-h-[70dvh]">
          <div className="animate-spin rounded-full h-10 w-10 border-2 border-zinc-800 border-t-[#E60000]" />
        </div>
      }
    >
      <AuthActionHandler />
    </Suspense>
  );
}
