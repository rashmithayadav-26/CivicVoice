"use client";

import { useEffect, useState } from "react";
import { supabase } from "../lib/supabase";
import { StatusBadge } from "./shared";

type Issue = { id: number; title: string; location: string; status: string; assigned_to: string | null };
type Staff = { id: string; email: string };

export default function AdminPortal() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [staff, setStaff] = useState<Staff[]>([]);
  const [search, setSearch] = useState("");
  const [message, setMessage] = useState("Loading...");

  async function load() {
    const { data: auth } = await supabase.auth.getUser();
    const admin = auth.user
      ? (await supabase.from("admin_users").select("user_id").eq("user_id", auth.user.id).maybeSingle()).data
      : null;
    if (!admin) return setMessage("Admins only. Please log in with an admin account.");
    const [list, team] = await Promise.all([
      supabase.from("issues").select("id, title, location, status, assigned_to").order("created_at", { ascending: false }),
      supabase.rpc("list_staff"),
    ]);
    setMessage(list.error?.message || team.error?.message || "");
    setIssues((list.data || []) as Issue[]);
    setStaff((team.data || []) as Staff[]);
  }

  useEffect(() => { load(); }, []);

  async function assign(id: number, person: string) {
    const { error } = await supabase.rpc("assign_issue", { p_id: id, p_staff: person });
    if (error) setMessage(error.message);
    else load();
  }

  const count = (test: (i: Issue) => boolean) => issues.filter(test).length;
  const cards: [string, number][] = [
    ["Total reports", issues.length],
    ["Open, unassigned", count((i) => !i.assigned_to && !["Resolved", "Awaiting Confirmation"].includes(i.status))],
    ["Awaiting citizen", count((i) => i.status === "Awaiting Confirmation")],
    ["Verified closed", count((i) => i.status === "Resolved")],
  ];
  const q = search.toLowerCase();
  const shown = issues.filter((i) => `${i.id} ${i.title} ${i.location}`.toLowerCase().includes(q));

  return (
    <main className="min-h-screen bg-slate-50 p-5 text-black">
      <h1 className="text-2xl font-bold">Admin Dashboard</h1>
      {message && <p className="mt-3">{message}</p>}
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {cards.map(([label, value]) => (
          <div key={label} className="rounded-xl border border-slate-200 bg-white p-4">
            <p className="text-sm text-slate-500">{label}</p>
            <p className="text-3xl font-bold text-blue-700">{value}</p>
          </div>
        ))}
      </div>
      <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search ID, title or area"
        className="mt-5 w-full rounded-lg border border-slate-300 bg-white p-3" />
      <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead><tr>{["ID", "Issue", "Status", "Assign to"].map((h) => <th key={h} className="p-3">{h}</th>)}</tr></thead>
          <tbody>
            {shown.map((i) => (
              <tr key={i.id} className="border-t border-slate-200">
                <td className="p-3">{i.id}</td>
                <td className="p-3">
                  <a href={`/issue/${i.id}`} className="font-semibold text-blue-700">{i.title}</a>
                  <p className="text-slate-500">{i.location}</p>
                </td>
                <td className="p-3"><StatusBadge status={i.status} /></td>
                <td className="p-3">
                  <select value={i.assigned_to || ""} onChange={(e) => assign(i.id, e.target.value)}
                    disabled={["Resolved", "Awaiting Confirmation"].includes(i.status)} className="rounded border p-2">
                    <option value="" disabled>Choose staff</option>
                    {staff.map((s) => <option key={s.id} value={s.id}>{s.email}</option>)}
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </main>
  );
}
