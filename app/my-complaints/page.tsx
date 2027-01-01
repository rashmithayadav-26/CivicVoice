"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Issue = {
  id: number;
  title: string;
  category: string;
  location: string;
  description: string;
  photo_url: string | null;
  status: string;
  created_at: string;
  supporters: number;
  proof_path: string | null;
  proof_distance_m: number | null;
  dispute_reason: string | null;
};

export default function MyComplaintsPage() {
  const router = useRouter();

  const [issues, setIssues] = useState<Issue[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMessage, setErrorMessage] = useState("");
  const [authChecking, setAuthChecking] = useState(true);
  const [reasons, setReasons] = useState<Record<number, string>>({});

  useEffect(() => {
    let active = true;

    async function fetchMyComplaints() {
      const {
        data: { session },
        error: sessionError,
      } = await supabase.auth.getSession();

      if (!active) return;

      if (sessionError || !session) {
        router.replace("/login");
        return;
      }

      setAuthChecking(false);

      const { data, error } = await supabase
        .from("issues")
        .select("*")
        .eq("user_id", session.user.id)
        .order("created_at", { ascending: false });

      if (!active) return;

      if (error) {
        console.error("My complaints error:", error);
        setErrorMessage(error.message);
      } else {
        setIssues((data || []) as Issue[]);
      }

      setLoading(false);
    }

    fetchMyComplaints();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      if (!session) {
        router.replace("/login");
      }
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, [router]);

  async function respond(id: number, approve: boolean) {
    const reason = (reasons[id] || "").trim();

    if (!approve && !reason) {
      alert("Please type why you are disputing.");
      return;
    }

    const { error } = approve
      ? await supabase.rpc("respond_resolution", { p_id: id, p_approve: true })
      : await supabase.rpc("dispute_resolution", { p_id: id, p_reason: reason });

    if (error) {
      alert(error.message);
      return;
    }

    setIssues((list) =>
      list.map((i) =>
        i.id === id
          ? { ...i, status: approve ? "Resolved" : "Disputed", dispute_reason: reason }
          : i
      )
    );
  }

  async function reopen(id: number) {
    const reason = (reasons[id] || "").trim();

    if (!reason) {
      alert("Please type what is still wrong.");
      return;
    }

    const { error } = await supabase.rpc("reopen_complaint", {
      p_id: id,
      p_reason: reason,
    });

    if (error) {
      alert(error.message);
      return;
    }

    setReasons((r) => ({ ...r, [id]: "" }));
    setIssues((list) =>
      list.map((i) =>
        i.id === id ? { ...i, status: "Disputed", dispute_reason: reason } : i
      )
    );
  }

  if (authChecking) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-700">
          Checking your login...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12">
      <div className="mx-auto max-w-6xl">
        <a href="/" className="font-semibold text-blue-700">
          ← Back to Home
        </a>

        <div className="mt-8">
          <p className="font-semibold text-blue-700">
            PERSONAL DASHBOARD
          </p>

          <h1 className="mt-2 text-4xl font-bold text-slate-900">
            My Complaints
          </h1>

          <p className="mt-3 text-slate-500">
            Track and manage the civic issues you have reported.
          </p>
        </div>

        {!loading && !errorMessage && (
          <div className="mt-8 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-white p-6 shadow-sm">
              <p className="text-slate-500">Total Complaints</p>
              <p className="mt-2 text-3xl font-bold text-blue-700">
                {issues.length}
              </p>
            </div>

            <div className="rounded-xl bg-white p-6 shadow-sm">
              <p className="text-slate-500">Resolved Complaints</p>
              <p className="mt-2 text-3xl font-bold text-green-600">
                {issues.filter(
                  (issue) => issue.status === "Resolved"
                ).length}
              </p>
            </div>
          </div>
        )}

        {loading ? (
          <div className="mt-10 rounded-xl bg-white p-12 text-center">
            Loading your complaints...
          </div>
        ) : errorMessage ? (
          <div className="mt-10 rounded-xl bg-white p-10 text-center">
            <p className="font-semibold text-red-600">
              Unable to load your complaints
            </p>
            <p className="mt-2 text-slate-600">
              {errorMessage}
            </p>
          </div>
        ) : issues.length === 0 ? (
          <div className="mt-10 rounded-xl bg-white p-12 text-center shadow-sm">
            <div className="text-5xl">📋</div>

            <h2 className="mt-5 text-xl font-bold text-slate-900">
              No complaints yet
            </h2>

            <p className="mt-2 text-slate-500">
              You haven't reported any civic issues yet.
            </p>

            <a
              href="/report"
              className="mt-6 inline-block rounded-lg bg-blue-700 px-6 py-3 font-semibold text-white"
            >
              Report an Issue
            </a>
          </div>
        ) : (
          <>
            <h2 className="mt-10 text-2xl font-bold text-slate-900">
              Your Reported Issues
            </h2>

            <div className="mt-6 grid gap-6 md:grid-cols-2 lg:grid-cols-3">
              {issues.map((issue) => (
                <article
                  key={issue.id}
                  className="rounded-xl border border-slate-200 bg-white p-6 shadow-sm"
                >
                  <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
                    {issue.category}
                  </span>

                  <h3 className="mt-5 text-xl font-bold text-slate-900">
                    {issue.title}
                  </h3>

                  <p className="mt-3 text-sm text-slate-500">
                    📍 {issue.location}
                  </p>

                  <p className="mt-4 text-slate-600">
                    {issue.description}
                  </p>

                  {issue.proof_path ? (
                    <div className="mt-4 grid grid-cols-2 gap-2">
                      <div>
                        <p className="text-sm font-semibold text-slate-700">Before</p>
                        {issue.photo_url ? (
                          <img src={issue.photo_url} alt="Before" className="mt-1 h-36 w-full rounded-lg object-cover" />
                        ) : (
                          <p className="mt-1 text-sm text-slate-500">No photo</p>
                        )}
                      </div>
                      <div>
                        <p className="text-sm font-semibold text-slate-700">After</p>
                        <img
                          src={supabase.storage.from("issue-photos").getPublicUrl(issue.proof_path).data.publicUrl}
                          alt="After"
                          className="mt-1 h-36 w-full rounded-lg object-cover"
                        />
                      </div>
                      {issue.proof_distance_m !== null && (
                        <p className="col-span-2 rounded-lg bg-green-50 p-2 text-sm font-semibold text-green-700">
                          ✓ Verified {Math.round(issue.proof_distance_m)} m from pin
                        </p>
                      )}
                    </div>
                  ) : (
                    issue.photo_url && (
                      <img src={issue.photo_url} alt={issue.title} className="mt-4 h-48 w-full rounded-lg object-cover" />
                    )
                  )}

                  {issue.status === "Disputed" && issue.dispute_reason && (
                    <p className="mt-3 text-sm text-red-700">Your reason: {issue.dispute_reason}</p>
                  )}

                  {issue.status === "Resolved" && (
                    <div className="mt-4">
                      <input
                        value={reasons[issue.id] || ""}
                        onChange={(e) => setReasons({ ...reasons, [issue.id]: e.target.value })}
                        maxLength={500}
                        placeholder="Still not fixed? Say what is wrong"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-black"
                      />
                      <button
                        onClick={() => reopen(issue.id)}
                        className="mt-2 rounded-lg bg-orange-100 px-4 py-2 font-semibold text-orange-800"
                      >
                        Reopen complaint
                      </button>
                    </div>
                  )}

                  {issue.status === "Awaiting Confirmation" && (
                    <div className="mt-4 flex flex-wrap gap-3">
                      <input
                        value={reasons[issue.id] || ""}
                        onChange={(e) => setReasons({ ...reasons, [issue.id]: e.target.value })}
                        maxLength={500}
                        placeholder="Reason (only if disputing)"
                        className="w-full rounded-lg border border-slate-300 px-3 py-2 text-black"
                      />
                      <button
                        onClick={() => respond(issue.id, true)}
                        className="rounded-lg bg-green-700 px-4 py-2 font-semibold text-white"
                      >
                        Confirm fixed
                      </button>
                      <button
                        onClick={() => respond(issue.id, false)}
                        className="rounded-lg bg-red-50 px-4 py-2 font-semibold text-red-700"
                      >
                        Dispute
                      </button>
                    </div>
                  )}

                  <div className="mt-5 flex items-center justify-between border-t pt-4">
                    <span className="rounded-full bg-green-50 px-3 py-1 text-sm text-green-700">
                      {issue.status}
                    </span>

                    <span className="text-xs text-slate-400">
                      {new Date(issue.created_at).toLocaleDateString()}
                    </span>
                  </div>

                  <p className="mt-3 text-sm text-slate-500">
                    ❤️ {issue.supporters || 0} supporters
                  </p>

                  <a
                    href={`/issue/${issue.id}`}
                    className="mt-5 inline-block font-semibold text-blue-700 hover:underline"
                  >
                    View Complaint Details →
                  </a>
                </article>
              ))}
            </div>
          </>
        )}
      </div>
    </main>
  );
}
