"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";
import { StatusBadge } from "../../components/shared";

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

type Staff = { id: string; email: string };

const LOCKED = ["Awaiting Confirmation", "Resolved"];

export default function AdminPage() {
  const router = useRouter();

  const [issues, setIssues] = useState<AdminIssue[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [assigned, setAssigned] = useState<Record<number, string>>({});
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");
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

      const [list, team, links] = await Promise.all([
        supabase.rpc("get_admin_issues"),
        supabase.rpc("list_staff"),
        supabase.from("issues").select("id, assigned_to"),
      ]);

      setMessage(
        list.error?.message || team.error?.message || links.error?.message || ""
      );
      setIssues((list.data ?? []) as AdminIssue[]);
      setStaff((team.data ?? []) as Staff[]);
      setAssigned(
        Object.fromEntries(
          (links.data ?? []).map((i) => [i.id, i.assigned_to || ""])
        )
      );
      setLoading(false);
    }

    loadDashboard();
  }, [router]);

  function setStatus(id: number, status: string) {
    setIssues((previous) =>
      previous.map((issue) =>
        issue.id === id ? { ...issue, status } : issue
      )
    );
  }

  async function updateStatus(id: number, status: string) {
    setUpdatingId(id);

    const { error } = await supabase
      .from("issues")
      .update({ status })
      .eq("id", id);

    if (error) {
      setMessage(error.message);
    } else {
      setStatus(id, status);
      setMessage("Complaint status updated successfully.");
    }

    setUpdatingId(null);
  }

  async function assign(id: number, person: string) {
    setUpdatingId(id);

    const { error } = await supabase.rpc("assign_issue", {
      p_id: id,
      p_staff: person,
    });

    if (error) {
      setMessage(error.message);
    } else {
      setAssigned((previous) => ({ ...previous, [id]: person }));
      setStatus(id, "In Progress");
      setMessage("Complaint assigned successfully.");
    }

    setUpdatingId(null);
  }

  const q = search.toLowerCase();
  const filteredIssues = issues.filter(
    (i) =>
      (filter === "All" || i.status === filter) &&
      `${i.id} ${i.title}`.toLowerCase().includes(q)
  );

  const cards = [
    { label: "Total Reports", value: issues.length },
    {
      label: "Unassigned / Open",
      value: issues.filter((i) => !assigned[i.id] && !LOCKED.includes(i.status)).length,
    },
    {
      label: "Awaiting Citizen",
      value: issues.filter((i) => i.status === "Awaiting Confirmation").length,
    },
    {
      label: "Verified Closed",
      value: issues.filter((i) => i.status === "Resolved").length,
    },
  ];

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-700">
          Loading admin dashboard...
        </p>
      </main>
    );
  }

  const box = "rounded-lg border border-slate-300 bg-white px-3 py-2 text-slate-800";

  return (
    <main className="min-h-screen bg-slate-100 px-4 py-8 sm:px-8">
      <div className="mx-auto max-w-6xl">
        <Link href="/" className="font-semibold text-blue-700">
          ← CivicVoice Home
        </Link>

        <h1 className="mt-6 text-3xl font-bold text-slate-900">
          Admin Dashboard
        </h1>
        <p className="mt-2 text-slate-600">
          Manage community complaints and track their progress.
        </p>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {cards.map((item) => (
            <div key={item.label} className="rounded-xl bg-white p-5 shadow-sm">
              <p className="text-sm font-medium text-slate-600">{item.label}</p>
              <p className="mt-2 text-3xl font-bold text-slate-900">{item.value}</p>
            </div>
          ))}
        </div>

        <div className="mt-8 rounded-xl bg-white p-5 shadow-sm sm:p-7">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <h2 className="text-xl font-bold text-slate-900">All Complaints</h2>
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID or title"
              className={box}
            />
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className={box}>
              <option value="All">All Statuses</option>
              {["Reported", "Under Review", "In Progress", "Disputed", ...LOCKED].map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
          </div>

          {message && (
            <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </p>
          )}

          <div className="mt-6 space-y-5">
            {filteredIssues.length === 0 ? (
              <p className="py-10 text-center text-slate-600">No complaints found.</p>
            ) : (
              filteredIssues.map((issue) => {
                const locked = LOCKED.includes(issue.status);

                return (
                  <div key={issue.id} className="rounded-xl border border-slate-200 p-5">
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
                      <StatusBadge status={issue.status} />
                    </div>

                    <p className="mt-4 text-slate-700">{issue.description}</p>

                    <div className="mt-4 rounded-lg bg-blue-50 p-4 text-sm text-slate-800">
                      <p className="font-semibold text-slate-900">Reporter Details</p>
                      <p className="mt-2">Name: {issue.reporter_name}</p>
                      <p className="mt-1 break-all">Email: {issue.reporter_email}</p>
                    </div>

                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-sm text-slate-600">
                        ❤️ {issue.supporters} supporters
                        <p className="mt-1">{new Date(issue.created_at).toLocaleString()}</p>
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <select
                          value={assigned[issue.id] || ""}
                          disabled={locked || updatingId === issue.id}
                          onChange={(e) => assign(issue.id, e.target.value)}
                          className={box}
                        >
                          <option value="" disabled>Assign to staff</option>
                          {staff.map((s) => (
                            <option key={s.id} value={s.id}>{s.email}</option>
                          ))}
                        </select>

                        {!locked && (
                          <select
                            value={issue.status}
                            disabled={updatingId === issue.id}
                            onChange={(e) => updateStatus(issue.id, e.target.value)}
                            className={box}
                          >
                            {issue.status === "Disputed" && (
                              <option value="Disputed">Disputed</option>
                            )}
                            <option value="Reported">Reported</option>
                            <option value="Under Review">Under Review</option>
                            <option value="In Progress">In Progress</option>
                          </select>
                        )}

                        <Link
                          href={`/issue/${issue.id}`}
                          className="font-semibold text-blue-700 hover:underline"
                        >
                          View Complaint
                        </Link>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
