"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { supabase } from "../lib/supabase";

type Issue = {
  id: number;
  title: string;
  category: string;
  location: string;
  status: string;
  created_at: string;
};

const STEP: Record<string, number> = {
  Reported: 1,
  "Under Review": 2,
  "In Progress": 2,
  Disputed: 2,
  "Awaiting Confirmation": 3,
  Resolved: 4,
};

export default function Home() {
  const router = useRouter();
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [unread, setUnread] = useState(0);
  const [stats, setStats] = useState<{ total: number; resolved: number } | null>(null);
  const [issues, setIssues] = useState<Issue[] | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    async function loadUnread(userId: string) {
      const { count, error } = await supabase
        .from("notifications")
        .select("*", { count: "exact", head: true })
        .eq("user_id", userId)
        .eq("is_read", false);
      if (!error) setUnread(count ?? 0);
    }

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);
      setAuthLoading(false);
      if (session?.user) {
        // run outside the auth callback so Supabase does not lock up
        setTimeout(() => void loadUnread(session.user.id), 0);
      } else {
        setUnread(0);
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  useEffect(() => {
    async function load() {
      const [all, done, recent] = await Promise.all([
        supabase.from("issues").select("*", { count: "exact", head: true }),
        supabase.from("issues").select("*", { count: "exact", head: true }).eq("status", "Resolved"),
        supabase
          .from("issues")
          .select("id, title, category, location, status, created_at")
          .order("created_at", { ascending: false })
          .limit(6),
      ]);
      if (!all.error && !done.error) {
        setStats({ total: all.count ?? 0, resolved: done.count ?? 0 });
      }
      if (recent.error) setLoadFailed(true);
      else setIssues(recent.data as Issue[]);
    }
    load();
  }, []);

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();
    if (error) {
      alert("Unable to log out: " + error.message);
      return;
    }
    router.refresh();
  }

  const name: string = user?.user_metadata?.full_name?.trim() || "";
  const link = "py-2 hover:underline";

  return (
    <main className="min-h-screen">
      <header className="bg-blue-800 text-white">
        <nav className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-x-6 gap-y-1 px-5 py-3">
          <Link href="/" className="text-xl font-bold">CivicVoice</Link>
          <div className="flex flex-wrap items-center gap-x-5 text-sm font-medium">
            <Link href="/issues" className={link}>Explore issues</Link>
            {!authLoading && user && (
              <>
                <Link href="/my-complaints" className={link}>My complaints</Link>
                <Link href="/notifications" className={link}>
                  Notifications
                  {unread > 0 && (
                    <span className="ml-1 rounded-full bg-red-600 px-2 py-0.5 text-xs">
                      {unread > 99 ? "99+" : unread}
                    </span>
                  )}
                </Link>
                <Link href="/profile" className={link}>Profile</Link>
                <button onClick={handleLogout} className={link}>Log out</button>
              </>
            )}
            {!authLoading && !user && (
              <>
                <Link href="/login" className={link}>Log in</Link>
                <Link href="/signup" className={link}>Sign up</Link>
              </>
            )}
          </div>
        </nav>

        <div className="mx-auto max-w-5xl px-5 pb-16 pt-8">
          {name && <p className="mb-1 text-blue-100">Hello, {name}</p>}
          <h1 className="max-w-lg text-3xl font-bold">Seen a problem in your area?</h1>
          <p className="mt-2 max-w-md text-blue-100">
            Take a photo, add the location and follow it until it is fixed.
          </p>
          <Link href="/report" className="mt-6 block rounded-xl bg-white px-6 py-4 text-center text-lg font-bold text-blue-800 sm:inline-block">
            Report a problem
          </Link>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-5">
        {stats && (
          <dl className="-mt-8 grid grid-cols-3 rounded-xl border border-slate-200 bg-white py-4 text-center">
            {[
              ["Reported", stats.total],
              ["Open", stats.total - stats.resolved],
              ["Resolved", stats.resolved],
            ].map(([label, value]) => (
              <div key={label}>
                <dd className="text-2xl font-bold">{value.toLocaleString("en-IN")}</dd>
                <dt className="text-sm text-slate-500">{label}</dt>
              </div>
            ))}
          </dl>
        )}

        <section className="py-10">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-bold">Recent complaints</h2>
            <Link href="/issues" className="text-sm font-semibold text-blue-700">See all</Link>
          </div>

          {loadFailed && <p className="mt-4 text-slate-600">Complaints could not load. Refresh the page to try again.</p>}
          {!loadFailed && !issues && <p className="mt-4 text-slate-500">Loading complaints...</p>}
          {issues?.length === 0 && <p className="mt-4 text-slate-600">No complaints yet. Yours can be the first.</p>}

          <div className="mt-4 grid gap-3 md:grid-cols-2">
            {issues?.map((issue) => {
              const step = STEP[issue.status] ?? 1;
              const colour =
                issue.status === "Resolved" ? "bg-green-600" : issue.status === "Disputed" ? "bg-red-600" : "bg-amber-500";
              return (
                <Link key={issue.id} href={`/issue/${issue.id}`} className="block rounded-xl border border-slate-200 bg-white p-4 hover:border-blue-500">
                  <p className="text-sm text-slate-500">
                    {issue.category}, {new Date(issue.created_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}
                  </p>
                  <h3 className="mt-1 font-semibold">{issue.title}</h3>
                  <p className="truncate text-sm text-slate-600">{issue.location}</p>
                  <div className="mt-3 flex gap-1" aria-hidden="true">
                    {[1, 2, 3, 4].map((n) => (
                      <span key={n} className={`h-1.5 flex-1 rounded-full ${n <= step ? colour : "bg-slate-200"}`} />
                    ))}
                  </div>
                  <p className="mt-1 text-sm font-medium">{issue.status}</p>
                </Link>
              );
            })}
          </div>
        </section>
      </div>

      <footer className="border-t border-slate-200 px-5 pb-24 pt-6 text-center text-sm text-slate-500">
        CivicVoice, for reporting and tracking local civic problems.
      </footer>
    </main>
  );
}
