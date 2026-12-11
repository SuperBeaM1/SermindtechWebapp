"use client";

import { useState } from "react";
import { LogOut, Loader2 } from "lucide-react";
import { useT } from "@/i18n/client";

export function LogoutButton() {
  const { t } = useT();
  const [loading, setLoading] = useState(false);

  return (
    <button
      type="button"
      disabled={loading}
      aria-label={t("ออกจากระบบ")}
      title={t("ออกจากระบบ")}
      onClick={async () => {
        setLoading(true);
        await fetch("/api/auth/logout", { method: "POST" });
        // Full navigation so no cached client state (e.g. this spinner) survives a later login.
        window.location.replace("/login");
      }}
      className="inline-flex min-h-11 shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-xl min-w-11 justify-center px-3 text-sm sm:gap-2 sm:px-4 font-semibold text-muted-foreground ring-1 ring-border transition-colors hover:bg-violet-50 hover:text-primary focus-visible:outline-2 focus-visible:outline-primary disabled:opacity-60"
    >
      {loading ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <LogOut className="size-4" aria-hidden />}
      <span className="hidden sm:inline">{t("ออกจากระบบ")}</span>
    </button>
  );
}
