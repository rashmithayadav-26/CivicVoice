
"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../lib/supabase";

const issues = [
  {
    category: "Roads",
    title: "Large pothole near main road",
    location: "Hyderabad, Telangana",
    status: "Under Review",
    icon: "🛣️",
  },
  {
    category: "Water Supply",
    title: "Irregular water supply",
    location: "Community area",
    status: "Reported",
    icon: "💧",
  },
  {
    category: "Sanitation",
    title: "Garbage not collected",
    location: "Residential area",
    status: "In Progress",
    icon: "🗑️",
  },
];

export default function Home() {
  const router = useRouter();

  const [user, setUser] = useState<any>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [loggingOut, setLoggingOut] = useState(false);

  const [unreadCount, setUnreadCount] = useState(0);

  const [totalIssues, setTotalIssues] = useState(0);
  const [resolvedIssues, setResolvedIssues] = useState(0);
  const [activeIssues, setActiveIssues] = useState(0);
  const [statsLoading, setStatsLoading] = useState(true);

  async function loadUnreadCount(userId: string) {
    const { count, error } = await supabase
      .from("notifications")
      .select("*", { count: "exact", head: true })
      .eq("user_id", userId)
      .eq("is_read", false);

    if (error) {
      console.error("Unable to load unread notifications:", error.message);
      return;
    }

    setUnreadCount(count ?? 0);
  }

  useEffect(() => {
    async function checkUser() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      setUser(session?.user ?? null);

      if (session?.user) {
        await loadUnreadCount(session.user.id);
      } else {
        setUnreadCount(0);
      }

      setAuthLoading(false);
    }

    checkUser();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null);

      if (session?.user) {
        void loadUnreadCount(session.user.id);
      } else {
        setUnreadCount(0);
      }

      setAuthLoading(false);
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    async function loadStatistics() {
      const { count: total, error: totalError } = await supabase
        .from("issues")
        .select("*", { count: "exact", head: true });

      const { count: resolved, error: resolvedError } = await supabase
        .from("issues")
        .select("*", { count: "exact", head: true })
        .eq("status", "Resolved");

      if (totalError || resolvedError) {
        console.error(
          "Unable to load homepage statistics:",
          totalError || resolvedError
        );
        setStatsLoading(false);
        return;
      }

      const totalCount = total ?? 0;
      const resolvedCount = resolved ?? 0;

      setTotalIssues(totalCount);
      setResolvedIssues(resolvedCount);
      setActiveIssues(totalCount - resolvedCount);
      setStatsLoading(false);
    }

    loadStatistics();
  }, []);

  const fullName = user?.user_metadata?.full_name?.trim() || "User";

  const initials = fullName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part: string) => part.charAt(0).toUpperCase())
    .join("");

  async function handleLogout() {
    setLoggingOut(true);

    const { error } = await supabase.auth.signOut();

    if (error) {
      alert("Unable to log out: " + error.message);
      setLoggingOut(false);
      return;
    }

    setUser(null);
    setUnreadCount(0);
    setLoggingOut(false);
    router.push("/");
    router.refresh();
  }

  const statistics = [
    [totalIssues, "Issues Reported"],
    [activeIssues, "Active Issues"],
    [resolvedIssues, "Issues Resolved"],
  ];

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <nav className="flex flex-wrap items-center justify-between gap-4 bg-white px-8 py-5 shadow-sm">
        <h1 className="text-2xl font-bold text-blue-700">
          CivicVoice<span className="text-slate-900">.</span>
        </h1>

        <div className="hidden gap-8 md:flex">
          <a href="/" className="text-slate-600 hover:text-blue-700">
            Home
          </a>
          <a href="/issues" className="text-slate-600 hover:text-blue-700">
            Explore Issues
          </a>
          <a href="#about" className="text-slate-600 hover:text-blue-700">
            About
          </a>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {!authLoading && (
            <>
              {user ? (
                <>
                  <a
                    href="/notifications"
                    aria-label={`Notifications, ${unreadCount} unread`}
                    className="relative flex h-11 w-11 items-center justify-center rounded-full border border-blue-200 text-xl text-slate-700 hover:bg-blue-50"
                  >
                    🔔

                    {unreadCount > 0 && (
                      <span className="absolute -right-1 -top-1 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-bold text-white">
                        {unreadCount > 99 ? "99+" : unreadCount}
                      </span>
                    )}
                  </a>

                  <a
                    href="/profile"
                    className="flex items-center gap-2 rounded-lg border border-blue-200 px-3 py-2 hover:bg-blue-50"
                  >
                    <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-700 text-sm font-bold text-white">
                      {initials || "U"}
                    </span>

                    <span className="text-left">
                      <span className="block text-xs text-slate-500">
                        Welcome
                      </span>
                      <span className="block max-w-32 truncate font-semibold text-slate-800">
                        {fullName}
                      </span>
                    </span>
                  </a>

                  <a
                    href="/my-complaints"
                    className="rounded-lg border border-blue-700 px-4 py-2.5 font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    My Complaints
                  </a>

                  <button
                    onClick={handleLogout}
                    disabled={loggingOut}
                    className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800 disabled:opacity-50"
                  >
                    {loggingOut ? "Logging out..." : "Logout"}
                  </button>
                </>
              ) : (
                <>
                  <a
                    href="/login"
                    className="rounded-lg border border-blue-700 px-5 py-2.5 font-semibold text-blue-700 hover:bg-blue-50"
                  >
                    Sign In
                  </a>

                  <a
                    href="/signup"
                    className="rounded-lg bg-blue-700 px-5 py-2.5 font-semibold text-white hover:bg-blue-800"
                  >
                    Sign Up
                  </a>
                </>
              )}
            </>
          )}
        </div>
      </nav>

      <section className="mx-auto max-w-7xl px-8 py-24 text-center">
        <p className="mb-5 font-semibold text-blue-700">
          YOUR CITY. YOUR VOICE. YOUR IMPACT.
        </p>

        <h2 className="mx-auto max-w-4xl text-4xl font-extrabold leading-tight md:text-6xl">
          Together, let's make our
          <span className="text-blue-700"> communities better.</span>
        </h2>

        <p className="mx-auto mt-6 max-w-2xl text-lg text-slate-600">
          Report local problems, support your community, and track civic
          complaints — all in one place.
        </p>

        <div className="mt-9 flex flex-col justify-center gap-4 sm:flex-row">
          <a
            href="/report"
            className="rounded-lg bg-blue-700 px-8 py-4 font-semibold text-white hover:bg-blue-800"
          >
            + Report an Issue
          </a>

          <a
            href="/issues"
            className="rounded-lg border border-slate-300 bg-white px-8 py-4 font-semibold text-slate-700 hover:bg-slate-100"
          >
            Explore Issues
          </a>
        </div>
      </section>

      <section className="mx-auto grid max-w-5xl grid-cols-1 gap-5 px-8 pb-20 sm:grid-cols-3">
        {statistics.map(([number, label]) => (
          <div
            key={label}
            className="rounded-xl bg-white p-7 text-center shadow-sm"
          >
            <h3 className="text-3xl font-bold text-blue-700">
              {statsLoading ? "..." : number.toLocaleString("en-IN")}
            </h3>
            <p className="mt-2 text-slate-500">{label}</p>
          </div>
        ))}
      </section>

      <section id="issues" className="bg-white px-8 py-20">
        <div className="mx-auto max-w-7xl">
          <div className="mb-10">
            <p className="font-semibold text-blue-700">COMMUNITY VOICES</p>
            <h2 className="mt-2 text-3xl font-bold">Recent Issues</h2>
            <p className="mt-2 text-slate-500">
              See what people in the community are reporting.
            </p>
          </div>

          <div className="grid gap-6 md:grid-cols-3">
            {issues.map((issue) => (
              <article
                key={issue.title}
                className="rounded-xl border border-slate-200 p-6 transition hover:shadow-lg"
              >
                <div className="text-3xl">{issue.icon}</div>

                <p className="mt-5 text-sm font-semibold text-blue-700">
                  {issue.category}
                </p>

                <h3 className="mt-2 text-xl font-bold">{issue.title}</h3>

                <p className="mt-3 text-sm text-slate-500">
                  📍 {issue.location}
                </p>

                <span className="mt-5 inline-block rounded-full bg-blue-50 px-3 py-1 text-sm text-blue-700">
                  {issue.status}
                </span>
              </article>
            ))}
          </div>
        </div>
      </section>

      <footer
        id="about"
        className="bg-slate-900 px-8 py-8 text-center text-white"
      >
        <h2 className="text-xl font-bold">CivicVoice</h2>
        <p className="mt-2 text-sm text-slate-400">
          Your voice can make a difference.
        </p>
      </footer>
    </main>
  );
}
