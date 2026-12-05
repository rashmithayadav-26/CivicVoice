
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type AdminIssue = {
  id: number;
  title: string;
  category: string;
  location: string;
  description: string;
  status: string;
  supporters: number;
  created_at: string;
  user_id: string | null;
  reporter_name: string;
  reporter_email: string;
};

export default function AdminPage() {
  const router = useRouter();

  const [issues, setIssues] = useState<AdminIssue[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("All");
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  useEffect(() => {
    async function loadDashboard() {
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (!user) {
        router.replace("/login");
        return;
      }

      const { data: admin, error: adminError } = await supabase
        .from("admin_users")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

      if (adminError || !admin) {
        router.replace("/");
        return;
      }

      const { data, error } = await supabase.rpc("get_admin_issues");

      if (error) {
        setMessage(error.message);
      } else {
        setIssues((data ?? []) as AdminIssue[]);
      }

      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  async function updateStatus(id: number, status: string) {
    setUpdatingId(id);
    setMessage("");

    const { error } = await supabase
      .from("issues")
      .update({ status })
      .eq("id", id);

    if (error) {
      setMessage(error.message);
    } else {
      setIssues((previous) =>
        previous.map((issue) =>
          issue.id === id ? { ...issue, status } : issue
        )
      );
      setMessage("Complaint status updated successfully.");
    }

    setUpdatingId(null);
  }

  const filteredIssues =
    filter === "All"
      ? issues
      : issues.filter((issue) => issue.status === filter);

  const total = issues.length;
  const resolved = issues.filter((i) => i.status === "Resolved").length;
  const active = total - resolved;
  const reported = issues.filter((i) => i.status === "Reported").length;

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-700">
          Loading admin dashboard...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="font-semibold text-blue-700">
          ← CivicVoice Home
        </Link>

        <div className="mt-6">
          <h1 className="text-3xl font-bold text-slate-900">
            Admin Dashboard
          </h1>
          <p className="mt-2 text-slate-600">
            Manage community complaints and track their progress.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { label: "Total Complaints", value: total },
            { label: "Active Complaints", value: active },
            { label: "Reported", value: reported },
            { label: "Resolved", value: resolved },
          ].map((item) => (
            <div key={item.label} className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-600">
                {item.label}
              </p>
              <p className="mt-2 text-3xl font-bold text-slate-900">
                {item.value}
              </p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-xl bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-slate-900">
              All Complaints
            </h2>

            <select
              value={filter}
              onChange={(e) => setFilter(e.target.value)}
              className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800"
            >
              <option value="All">All Statuses</option>
              <option value="Reported">Reported</option>
              <option value="In Progress">In Progress</option>
              <option value="Resolved">Resolved</option>
            </select>
          </div>

          {message && (
            <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </p>
          )}

          <div className="mt-6 space-y-5">
            {filteredIssues.length === 0 ? (
              <p className="py-10 text-center text-slate-600">
                No complaints found.
              </p>
            ) : (
              filteredIssues.map((issue) => (
                <div
                  key={issue.id}
                  className="rounded-xl border border-slate-200 p-5"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold text-blue-700">
                        Complaint #{issue.id}
                      </p>
                      <h3 className="mt-1 text-lg font-bold text-slate-900">
                        {issue.title}
                      </h3>
                      <p className="mt-1 text-sm text-slate-600">
                        {issue.category} · {issue.location}
                      </p>
                    </div>

                    <span className="rounded-full bg-slate-100 px-3 py-1 text-sm font-semibold text-slate-800">
                      {issue.status}
                    </span>
                  </div>

                  <p className="mt-4 text-slate-700">
                    {issue.description}
                  </p>

                  <div className="mt-4 rounded-lg bg-blue-50 p-4">
                    <p className="font-semibold text-slate-900">
                      Reporter Details
                    </p>
                    <p className="mt-2 text-sm text-slate-800">
                      Name: {issue.reporter_name}
                    </p>
                    <p className="mt-1 break-all text-sm text-slate-800">
                      Email: {issue.reporter_email}
                    </p>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                    <div className="text-sm text-slate-600">
                      ❤️ {issue.supporters} supporters
                      <p className="mt-1">
                        {new Date(issue.created_at).toLocaleString()}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3">
                      <select
                        value={issue.status}
                        disabled={updatingId === issue.id}
                        onChange={(e) =>
                          updateStatus(issue.id, e.target.value)
                        }
                        className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800"
                      >
                        <option value="Reported">Reported</option>
                        <option value="In Progress">In Progress</option>
                        <option value="Resolved">Resolved</option>
                      </select>

                      <Link
                        href={`/issue/${issue.id}`}
                        className="font-semibold text-blue-700 hover:underline"
                      >
                        View Complaint
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
