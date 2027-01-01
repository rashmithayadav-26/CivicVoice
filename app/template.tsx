"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";
import { LanguageProvider } from "../lib/language";

// Keeps field staff on their own page
export default function Template({ children }: { children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const allowed =
    path === "/staff" || path === "/login" || path.startsWith("/issue/");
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
      if (active) setReady(true);
    }

    check();
    return () => {
      active = false;
    };
  }, [allowed, router]);

  return <LanguageProvider>{allowed || ready ? children : null}</LanguageProvider>;
}
