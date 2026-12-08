"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// Matches SIGNED_IN_HINT in src/lib/auth.ts (not imported: that module is server-only).
const HINT = /(?:^|;\s*)smt_in=1(?:;|$)/;

/**
 * Sends signed-in visitors from the static landing page to /dashboard.
 * The inline script runs during HTML parsing on a full load (before paint where possible);
 * the effect covers client-side navigations, where inline scripts do not run.
 * Only a hint: the dashboard still validates the real session.
 */
export function SignedInRedirect() {
  const router = useRouter();
  useEffect(() => {
    if (HINT.test(document.cookie)) router.replace("/dashboard");
  }, [router]);
  return (
    <script
      dangerouslySetInnerHTML={{
        __html: `if(${HINT}.test(document.cookie))location.replace("/dashboard")`,
      }}
    />
  );
}
