"use client";

import { useState } from "react";
import { Lock, Eye, EyeOff } from "lucide-react";
import { useLanguage } from "@/context/LanguageContext";

interface AuthResetFormProps {
  accountEmail: string;
  submitting: boolean;
  onSubmit: (newPassword: string) => Promise<void>;
}

export default function AuthResetForm({
  accountEmail,
  submitting,
  onSubmit,
}: AuthResetFormProps) {
  const { t } = useLanguage();
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [formError, setFormError] = useState("");

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setFormError("");

    if (newPassword.length < 8) {
      setFormError(t("authAction.passwordTooShort"));
      return;
    }
    if (newPassword !== confirmPassword) {
      setFormError(t("authAction.passwordMismatch"));
      return;
    }
    await onSubmit(newPassword);
  };

  return (
    <div className="text-left">
      <h1 className="text-2xl font-extrabold text-white mb-2 text-center">
        {t("authAction.resetTitle")}
      </h1>
      <p className="text-sm text-zinc-400 mb-6 text-center">
        {t("authAction.resetDescPrefix")}
        <span className="text-white font-medium">{accountEmail}</span>
      </p>
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="new-password" className="block text-sm font-medium text-zinc-300 mb-1.5">
            {t("authAction.newPasswordLabel")}
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="new-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder={t("authAction.passwordPlaceholder")}
              className="w-full bg-zinc-950/90 border border-zinc-800 focus:border-[#E60000] rounded-xl pl-10 pr-10 py-3 text-sm text-white outline-none transition-colors"
            />
            <button
              type="button"
              onClick={() => setShowPassword((prev) => !prev)}
              aria-label="Mostrar u ocultar contraseña"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-zinc-500 hover:text-zinc-300"
            >
              {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
        </div>

        <div>
          <label htmlFor="confirm-password" className="block text-sm font-medium text-zinc-300 mb-1.5">
            {t("authAction.confirmPasswordLabel")}
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-zinc-500 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              id="confirm-password"
              type={showPassword ? "text" : "password"}
              required
              minLength={8}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              placeholder={t("authAction.passwordPlaceholder")}
              className="w-full bg-zinc-950/90 border border-zinc-800 focus:border-[#E60000] rounded-xl pl-10 pr-4 py-3 text-sm text-white outline-none transition-colors"
            />
          </div>
        </div>

        {formError && (
          <p className="text-xs text-red-400 bg-red-500/10 border border-red-500/20 rounded-xl px-3.5 py-2.5">
            {formError}
          </p>
        )}

        <button
          type="submit"
          disabled={submitting}
          className="w-full bg-[#E60000] hover:bg-red-700 disabled:opacity-60 text-white font-semibold py-3 px-5 rounded-xl transition-all shadow-md"
        >
          {submitting ? t("authAction.savingPasswordBtn") : t("authAction.savePasswordBtn")}
        </button>
      </form>
    </div>
  );
}
