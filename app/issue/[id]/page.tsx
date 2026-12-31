"use client";

import { Suspense, useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { supabase } from "../../../lib/supabase";

type Issue = {
  id: number;
  title: string;
  category: string;
  location: string;
  description: string;
  photo_name: string | null;
  photo_url: string | null;
  latitude: number | null;
  longitude: number | null;
  status: string;
  created_at: string;
  supporters: number;
  user_id: string | null;
  proof_path: string | null;
};

const statuses = [
  "Reported",
  "Under Review",
  "In Progress",
  "Awaiting Confirmation",
  "Resolved",
];

function IssueDetailsContent() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);

  const [issue, setIssue] = useState<Issue | null>(null);
  const [supported, setSupported] = useState(false);
  const [loading, setLoading] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [adminMode, setAdminMode] = useState(false);
  const [message, setMessage] = useState("");
  const [updating, setUpdating] = useState(false);

  useEffect(() => {
    async function fetchIssue() {
      if (!Number.isInteger(id) || id <= 0) {
        setIssue(null);
        setLoading(false);
        return;
      }

      setLoading(true);

      const { data, error } = await supabase
        .from("issues")
        .select("*")
        .eq("id", id)
        .single();

      if (error || !data) {
        console.error("Fetch issue error:", error);
        setIssue(null);
        setLoading(false);
        return;
      }

      setIssue(data as Issue);

      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: adminData, error: adminError } = await supabase
          .from("admin_users")
          .select("user_id")
          .eq("user_id", user.id)
          .maybeSingle();

        if (adminError) {
          console.error("Admin check error:", adminError);
          setIsAdmin(false);
        } else {
          setIsAdmin(!!adminData);
        }

        const { data: supportData, error: supportError } =
          await supabase
            .from("issue_supports")
            .select("id")
            .eq("issue_id", id)
            .eq("user_id", user.id)
            .maybeSingle();

        if (supportError) {
          console.error("Support check error:", supportError);
        }

        setSupported(!!supportData);
      } else {
        setSupported(false);
        setIsAdmin(false);
      }

      setLoading(false);
    }

    fetchIssue();
  }, [id]);

  async function handleSupport() {
    if (!issue || supported || updating) return;

    setMessage("");
    setUpdating(true);

    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      setMessage("Please log in to support this issue.");
      setUpdating(false);
      return;
    }

    const { error } = await supabase
      .from("issue_supports")
      .insert({
        issue_id: id,
        user_id: user.id,
      });

    if (error) {
      if (error.code === "23505") {
        setSupported(true);
        setMessage("You have already supported this issue.");
      } else {
        console.error("Support error:", error);
        setMessage(error.message);
      }

      setUpdating(false);
      return;
    }

    setSupported(true);

    const { data, error: refreshError } = await supabase
      .from("issues")
      .select("*")
      .eq("id", id)
      .single();

    if (!refreshError && data) {
      setIssue(data as Issue);
    }

    setMessage("Thank you for supporting your community!");
    setUpdating(false);
  }

  async function updateStatus(newStatus: string) {
    if (!issue || !isAdmin || updating) return;

    setUpdating(true);
    setMessage("");

    const { data, error } = await supabase
      .from("issues")
      .update({ status: newStatus })
      .eq("id", id)
      .select()
      .single();

    if (error) {
      console.error("Update status error:", error);
      setMessage(error.message);
      setUpdating(false);
      return;
    }

    setIssue(data as Issue);
    setMessage("Complaint status updated successfully.");
    setUpdating(false);
  }

  if (loading) {
    return (
      <main className="min-h-screen bg-slate-50 p-10 text-center text-black">
        Loading issue...
      </main>
    );
  }

  if (!issue) {
    return (
      <main className="min-h-screen bg-slate-50 p-10 text-center text-black">
        <h1 className="text-2xl font-bold">Issue not found</h1>
        <a href="/issues" className="mt-4 inline-block text-blue-700">
          Back to Explore Issues
        </a>
      </main>
    );
  }

  // A disputed complaint goes back to "In Progress" on the timeline
  const currentStatusIndex = statuses.indexOf(
    issue.status === "Disputed" ? "In Progress" : issue.status
  );
  const locked = ["Awaiting Confirmation", "Resolved"].includes(issue.status);

  return (
    <main className="min-h-screen bg-slate-50 px-6 py-12 text-black">
      <div className="mx-auto max-w-3xl">
        <a href="/issues" className="font-semibold text-blue-700">
          ← Back to Issues
        </a>

        <article className="mt-8 rounded-2xl bg-white p-8 shadow-sm">
          <span className="rounded-full bg-blue-50 px-3 py-1 text-sm font-semibold text-blue-700">
            {issue.category}
          </span>

          <h1 className="mt-6 text-3xl font-bold text-slate-900">
            {issue.title}
          </h1>

          <p className="mt-4 text-slate-700">
            📍 {issue.location}
          </p>

          <div className="mt-6 rounded-lg bg-slate-50 p-5">
            <h2 className="font-bold text-black">Problem Description</h2>
            <p className="mt-2 text-slate-800">
              {issue.description}
            </p>
          </div>

          {issue.photo_url && (
            <div className="mt-6">
              <h2 className="mb-3 font-bold text-slate-900">
                Complaint Photo
              </h2>

              <img
                src={issue.photo_url}
                alt={issue.title}
                className="max-h-[450px] w-full rounded-xl bg-slate-100 object-contain"
              />

              {issue.photo_name && (
                <p className="mt-2 text-sm text-slate-700">
                  📷 {issue.photo_name}
                </p>
              )}
            </div>
          )}

          {issue.proof_path && (
            <div className="mt-6">
              <h2 className="mb-3 font-bold text-slate-900">
                Resolution Photo (field staff)
              </h2>
              <img
                src={supabase.storage.from("issue-photos").getPublicUrl(issue.proof_path).data.publicUrl}
                alt="Resolution proof"
                className="max-h-[450px] w-full rounded-xl bg-slate-100 object-contain"
              />
            </div>
          )}

          <div className="mt-6 border-t pt-5">
            <h2 className="text-xl font-bold text-slate-900">
              Complaint Status Tracking
            </h2>

            <p className="mt-2 font-semibold text-blue-700">
              Current Status: {issue.status}
            </p>

            <div className="mt-6 space-y-4">
              {statuses.map((status, index) => (
                <div key={status} className="flex items-center gap-3">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full font-bold ${
                      index <= currentStatusIndex
                        ? "bg-green-600 text-white"
                        : "bg-slate-200 text-slate-700"
                    }`}
                  >
                    {index <= currentStatusIndex ? "✓" : index + 1}
                  </div>

                  <span
                    className={
                      index <= currentStatusIndex
                        ? "font-semibold text-black"
                        : "font-medium text-slate-700"
                    }
                  >
                    {status}
                  </span>
                </div>
              ))}
            </div>

            {isAdmin && !locked && (
              <>
                <button
                  onClick={() => setAdminMode(!adminMode)}
                  className="mt-7 rounded-lg border border-slate-800 bg-white px-5 py-2 font-semibold text-black hover:bg-slate-100"
                >
                  {adminMode
                    ? "Close Admin Controls"
                    : "Open Admin Controls"}
                </button>

                {adminMode && (
                  <div className="mt-4 rounded-lg bg-blue-50 p-5">
                    <h3 className="font-bold text-black">
                      Admin: Update Complaint Status
                    </h3>

                    <select
                      value={issue.status}
                      disabled={updating}
                      onChange={(e) => updateStatus(e.target.value)}
                      className="mt-4 w-full rounded-lg border border-slate-400 bg-white p-3 text-black"
                    >
                      {issue.status === "Disputed" && (
                        <option value="Disputed">Disputed</option>
                      )}
                      {statuses.slice(0, 3).map((status) => (
                        <option
                          key={status}
                          value={status}
                          className="bg-white text-black"
                        >
                          {status}
                        </option>
                      ))}
                    </select>

                    <p className="mt-3 text-sm text-slate-800">
                      Only registered CivicVoice administrators can
                      update complaint statuses.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          <div className="mt-8 flex justify-between border-t pt-5 text-sm text-slate-700">
            <span>
              Reported: {new Date(issue.created_at).toLocaleDateString()}
            </span>
            <span>{issue.supporters || 0} supporters</span>
          </div>

          <div className="mt-8 rounded-xl bg-blue-50 p-6 text-center">
            <h2 className="text-xl font-bold text-slate-900">
              Support this issue
            </h2>

            <p className="mt-2 text-slate-700">
              Are you experiencing the same problem?
            </p>

            <p className="my-4 text-3xl font-bold text-blue-700">
              {issue.supporters || 0}
            </p>

            <p className="mb-5 text-sm text-slate-700">
              Community supporters
            </p>

            <button
              onClick={handleSupport}
              disabled={supported || updating}
              className="rounded-lg bg-blue-700 px-8 py-3 font-semibold text-white hover:bg-blue-800 disabled:cursor-not-allowed disabled:bg-slate-400"
            >
              {supported
                ? "✓ You Supported This"
                : updating
                  ? "Please wait..."
                  : "I Have This Problem Too"}
            </button>

            {message && (
              <p className="mt-4 text-sm font-semibold text-slate-800">
                {message}
              </p>
            )}
          </div>
        </article>
      </div>
    </main>
  );
}

export default function IssueDetailsPage() {
  return (
    <Suspense
      fallback={
        <main className="min-h-screen bg-slate-50 p-10 text-center text-black">
          Loading complaint details...
        </main>
      }
    >
      <IssueDetailsContent />
    </Suspense>
  );
}
