"use client";

import { useEffect, useState } from "react";
import { supabase } from "../../lib/supabase";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  const [email, setEmail] = useState("");

  useEffect(() => {
    supabase.auth.getUser().then(({ data }) => setEmail(data.user?.email || ""));
  }, []);

  async function logout() {
    await supabase.auth.signOut();
    window.location.href = "/login";
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <aside className="flex gap-1 overflow-x-auto border-b border-slate-200 bg-white p-3 md:fixed md:inset-y-0 md:left-0 md:w-52 md:flex-col md:border-r">
        <p className="hidden p-2 text-xl font-bold text-blue-700 md:block">CivicVoice</p>
        {[["Dashboard", "#dashboard"], ["All Complaints", "#complaints"], ["Field Staff", "#staff"]].map(
          ([label, href]) => (
            <a key={href} href={href} className="whitespace-nowrap rounded-lg px-3 py-2 font-medium hover:bg-blue-50">
              {label}
            </a>
          )
        )}
      </aside>
      <div className="md:ml-52">
        <header className="flex items-center justify-end gap-3 border-b border-slate-200 bg-white p-3">
          <span className="truncate text-sm">Admin · {email}</span>
          <button onClick={logout} className="rounded-lg border border-slate-300 px-4 py-2 font-semibold">
            Logout
          </button>
        </header>
        {children}
      </div>
    </div>
  );
}
