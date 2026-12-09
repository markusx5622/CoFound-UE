"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useSearchParams } from "next/navigation";
import { applyActionCode, verifyPasswordResetCode, confirmPasswordReset } from "firebase/auth";
import { CheckCircle2, AlertCircle, ArrowRight } from "lucide-react";
import { auth } from "@/lib/firebase";
import { useLanguage } from "@/context/LanguageContext";
import AuthResetForm from "@/components/auth-reset-form";

type ActionStatus = "loading" | "verified" | "reset-form" | "reset-done" | "error";

export default function AuthActionHandler() {
  const searchParams = useSearchParams();
  const { t } = useLanguage();

  const mode = searchParams.get("mode");
  const oobCode = searchParams.get("oobCode");

  const [status, setStatus] = useState<ActionStatus>("loading");
  const [accountEmail, setAccountEmail] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;

    const handleAction = async () => {
      if (!mode || !oobCode) {
        if (active) setStatus("error");
        return;
      }

      if (mode === "verifyEmail") {
        try {
          await applyActionCode(auth, oobCode);
          if (auth.currentUser) {
            await auth.currentUser.reload().catch(() => {});
            await auth.currentUser.getIdToken(true).catch(() => {});
          }
          if (active) setStatus("verified");
        } catch {
          if (active) setStatus("error");
        }
        return;
      }

      if (mode === "resetPassword") {
        try {
          const email = await verifyPasswordResetCode(auth, oobCode);
          if (active) {
            setAccountEmail(email);
            setStatus("reset-form");
          }
        } catch {
          if (active) setStatus("error");
        }
        return;
      }

      if (active) setStatus("error");
    };

    handleAction();
    return () => {
      active = false;
    };
  }, [mode, oobCode]);

  const handleConfirmReset = async (newPassword: string) => {
    if (!oobCode) {
      setStatus("error");
      return;
    }
    setSubmitting(true);
    try {
      await confirmPasswordReset(auth, oobCode, newPassword);
      setStatus("reset-done");
    } catch {
      setStatus("error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="flex-grow flex items-center justify-center px-4 py-16">
      <div className="w-full max-w-md bg-zinc-900/75 backdrop-blur-md border border-zinc-800 rounded-3xl p-8 shadow-[0_20px_60px_rgba(0,0,0,0.65)] text-center">
        <div className="flex justify-center mb-6">
          <Image
            src="/CoFoundUE_logo.png"
            alt="CoFound UE"
            width={64}
            height={64}
            className="w-16 h-16 rounded-2xl border border-zinc-800 object-cover shadow-md"
            priority
          />
        </div>

        {status === "loading" && (
          <div className="py-4">
            <div className="animate-spin rounded-full h-10 w-10 border-2 border-zinc-800 border-t-[#E60000] mx-auto mb-5" />
            <h1 className="text-xl font-bold text-white mb-2">{t("authAction.verifyingTitle")}</h1>
            <p className="text-sm text-zinc-400">{t("authAction.verifyingDesc")}</p>
          </div>
        )}

        {status === "verified" && (
          <div>
            <div className="w-12 h-12 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6 text-green-500" />
            </div>
            <h1 className="text-2xl font-extrabold text-white mb-2">{t("authAction.verifiedTitle")}</h1>
            <p className="text-sm text-zinc-400 mb-6 leading-relaxed">{t("authAction.verifiedDesc")}</p>
            <Link
              href="/dashboard"
              className="w-full inline-flex items-center justify-center gap-2 bg-[#E60000] hover:bg-red-700 text-white font-semibold py-3 px-5 rounded-xl transition-all shadow-md"
            >
              <span>{t("authAction.goToDashboardBtn")}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {status === "reset-form" && (
          <AuthResetForm
            accountEmail={accountEmail}
            submitting={submitting}
            onSubmit={handleConfirmReset}
          />
        )}

        {status === "reset-done" && (
          <div>
            <div className="w-12 h-12 rounded-2xl bg-green-500/10 border border-green-500/20 flex items-center justify-center mx-auto mb-4">
              <CheckCircle2 className="w-6 h-6 text-green-500" />
            </div>
            <h1 className="text-2xl font-extrabold text-white mb-2">{t("authAction.resetSuccessTitle")}</h1>
            <p className="text-sm text-zinc-400 mb-6">{t("authAction.resetSuccessDesc")}</p>
            <Link
              href="/"
              className="w-full inline-flex items-center justify-center gap-2 bg-[#E60000] hover:bg-red-700 text-white font-semibold py-3 px-5 rounded-xl transition-all shadow-md"
            >
              <span>{t("authAction.goToLoginBtn")}</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        )}

        {status === "error" && (
          <div>
            <div className="w-12 h-12 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mx-auto mb-4">
              <AlertCircle className="w-6 h-6 text-[#E60000]" />
            </div>
            <h1 className="text-xl font-bold text-white mb-2">{t("authAction.invalidTitle")}</h1>
            <p className="text-sm text-zinc-400 mb-6 leading-relaxed">{t("authAction.invalidDesc")}</p>
            <Link
              href="/"
              className="w-full inline-flex items-center justify-center gap-2 bg-zinc-800 hover:bg-zinc-700 text-white font-semibold py-3 px-5 rounded-xl transition-all"
            >
              <span>{t("authAction.backHomeBtn")}</span>
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
