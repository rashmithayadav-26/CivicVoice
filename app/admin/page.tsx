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
  const [view, setView] = useState("#dashboard");
  const [auto, setAuto] = useState<Record<number, boolean>>({});

  // The sidebar links change the #hash, which picks the view
  useEffect(() => {
    const update = () => setView(window.location.hash || "#dashboard");
    update();
    window.addEventListener("hashchange", update);
    return () => window.removeEventListener("hashchange", update);
  }, []);
  const [photos, setPhotos] = useState<Record<number, string>>({});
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
        supabase.from("issues").select("id, assigned_to, photo_url, is_auto_assigned"),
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
      setPhotos(
        Object.fromEntries(
          (links.data ?? []).map((i) => [i.id, i.photo_url || ""])
        )
      );
      setAuto(
        Object.fromEntries(
          (links.data ?? []).map((i) => [i.id, i.is_auto_assigned])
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
      setAuto((previous) => ({ ...previous, [id]: false }));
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

  const box = "rounded-lg border border-slate-300 bg-white px-3 py-2";
  const card = "mt-6 rounded-xl border border-slate-200 bg-white";

  return (
    <main className="p-4 pb-20 sm:p-6 sm:pb-20">
      <h1 className="text-2xl font-bold">
        {view === "#complaints" ? "All Complaints" : view === "#staff" ? "Field Staff" : "Operations Dashboard"}
      </h1>

      {view === "#dashboard" && (
      <div className="mt-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {cards.map((item) => (
          <div key={item.label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{item.label}</p>
            <p className="mt-1 text-3xl font-bold text-blue-700">{item.value}</p>
          </div>
        ))}
      </div>

      )}

      {message && <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm">{message}</p>}

      {view === "#complaints" && (
      <section className={card}>
        <div className="flex flex-wrap gap-3 p-4">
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
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                {["Photo", "Title and location", "Reported", "Status", "Assign to staff"].map((h) => (
                  <th key={h} className="px-4 py-2">{h}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {filteredIssues.map((issue) => (
                <tr key={issue.id} className="border-t border-slate-200">
                  <td className="px-4 py-2">
                    {photos[issue.id] ? (
                      <img src={photos[issue.id]} alt="" className="h-12 w-12 rounded object-cover" />
                    ) : (
                      <div className="h-12 w-12 rounded bg-slate-100" />
                    )}
                  </td>
                  <td className="max-w-xs px-4 py-2">
                    <Link href={`/issue/${issue.id}`} className="font-semibold text-blue-700">
                      #{issue.id} {issue.title}
                    </Link>
                    <p className="truncate text-slate-500">{issue.location}</p>
                  </td>
                  <td className="px-4 py-2">{new Date(issue.created_at).toLocaleDateString()}</td>
                  <td className="px-4 py-2"><StatusBadge status={issue.status} /></td>
                  <td className="px-4 py-2">
                    <select
                      value={assigned[issue.id] || ""}
                      disabled={LOCKED.includes(issue.status) || updatingId === issue.id}
                      onChange={(e) => assign(issue.id, e.target.value)}
                      className={box}
                    >
                      <option value="" disabled>Choose staff</option>
                      {staff.map((p) => (
                        <option key={p.id} value={p.id}>{p.email}</option>
                      ))}
                    </select>
                    {assigned[issue.id] && (
                      <p
                        className={`mt-1 w-fit rounded-full px-2 py-0.5 text-xs font-semibold ${
                          auto[issue.id] ? "bg-teal-100 text-teal-800" : "bg-slate-200 text-slate-800"
                        }`}
                      >
                        {auto[issue.id] ? "⚡ Auto-routed" : "👤 Admin assigned"}
                      </p>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredIssues.length === 0 && <p className="p-6 text-center">No complaints found.</p>}
      </section>

      )}

      {view === "#staff" && (
      <section className={card + " p-4"}>
        {staff.map((p) => (
          <p key={p.id} className="mt-2 break-all text-sm">
            {p.email}: {issues.filter((i) => assigned[i.id] === p.id && i.status !== "Resolved").length} open tickets
          </p>
        ))}
      </section>
      )}
    </main>
  );
}
