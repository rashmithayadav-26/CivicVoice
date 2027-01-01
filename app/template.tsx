
"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { LanguageProvider } from "../lib/language";

// Handles staff authentication and redirects
function StaffRedirectGuard({
  children,
}: {
  children: React.ReactNode;
}) {
  const path = usePathname();
  const router = useRouter();

  const allowed =
    path === "/staff" ||
    path === "/login" ||
    path.startsWith("/issue/");

  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (allowed) {
      setReady(true);
      return;
    }

    let active = true;

    async function check() {
      try {
        const {
          data: { session },
        } = await supabase.auth.getSession();

        if (!session) {
          if (active) setReady(true);
          return;
        }

        const { data, error } = await supabase
          .from("staff")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();

        if (!active) return;

        if (!error && data) {
          router.replace("/staff");
          return;
        }

        setReady(true);
      } catch (error) {
        console.error("Staff authentication check failed:", error);

        if (active) setReady(true);
      }
    }

    check();

    return () => {
      active = false;
    };
  }, [allowed, router]);

  if (!ready) return null;

  return <>{children}</>;
}

// Main template
export default function Template({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <LanguageProvider>
      <Suspense fallback={null}>
        <StaffRedirectGuard>
          {children}
        </StaffRedirectGuard>
      </Suspense>
    </LanguageProvider>
  );
}
