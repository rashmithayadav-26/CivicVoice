"use client";

import { Suspense, useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { LanguageProvider } from "../lib/language";

// Keeps field staff on their own page
function StaffGuard({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const allowed =
    path === "/staff" || path.startsWith("/admin") || path === "/login" || path.startsWith("/issue/");
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (allowed) return;
    let active = true;

    async function check() {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        const { data } = await supabase
          .from("staff")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (!active) return;
        if (data) {
          router.replace("/staff");
          return;
        }
      }
      // Admins skip the citizen home page
      if (session && path === "/") {
        const { data } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", session.user.id)
          .maybeSingle();
        if (!active) return;
        if (data) {
          router.replace("/admin");
          return;
        }
      }
      if (active) setReady(true);
    }

    check();
    return () => {
      active = false;
    };
  }, [allowed, path, router]);

  return <LanguageProvider>{allowed || ready ? children : null}</LanguageProvider>;
}

// usePathname() needs a Suspense boundary on dynamic pages such as /issue/[id]
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={null}>
      <StaffGuard>{children}</StaffGuard>
    </Suspense>
  );
}
