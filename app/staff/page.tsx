"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";

type Issue = { id: number; title: string; location: string; status: string; description: string; photo_url: string | null; category: string; subcategory: string | null; supporters: number | null; created_at: string; dispute_reason: string | null; latitude: number | null; longitude: number | null; assigned_to: string | null };

const DANGER = /live electrical|manholes|deep pits|fallen trees|sewage|burst/i;
const LABELS = ["🔴 Emergency", "🟠 High", "🟢 Normal"];

// 0 = most urgent
function priority(i: Issue) {
  if (i.category === "Public Safety" || DANGER.test(i.subcategory || "")) return 0;
  if (
    i.status === "Disputed" ||
    (i.supporters || 0) >= 5 ||
    ["Water Supply", "Drainage and Waterlogging", "Streetlights"].includes(i.category)
  ) return 1;
  return 2;
}

// Urgency first, then most supported, then oldest
function byPriority(a: Issue, b: Issue) {
  return (
    priority(a) - priority(b) ||
    (b.supporters || 0) - (a.supporters || 0) ||
    a.created_at.localeCompare(b.created_at)
  );
}

export default function StaffPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null);
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("All");
  const [me, setMe] = useState("");

  async function load() {
    const { data, error } = await supabase
      .from("issues")
      .select("id, title, location, status, description, photo_url, category, subcategory, supporters, created_at, dispute_reason, latitude, longitude, assigned_to")
      .not("status", "in", '("Resolved","Awaiting Confirmation")');
    if (error) setMessage(error.message);
    else {
      // Show tickets assigned to me, plus those not yet assigned
      const { data: auth } = await supabase.auth.getUser();
      setMe(auth.user?.id || "");
      setIssues(
        (data as Issue[])
          .filter((i) => !i.assigned_to || i.assigned_to === auth.user?.id)
          // Disputed complaints need action first
          .sort(
            (a, b) =>
              Number(b.status === "Disputed") - Number(a.status === "Disputed") ||
              byPriority(a, b)
          )
      );
    }
  }

  function stopCamera() {
    const stream = video.current?.srcObject as MediaStream | null;
    stream?.getTracks().forEach((t) => t.stop());
  }

  useEffect(() => {
    load();
    return stopCamera;
  }, []);

  async function openCamera(id: number) {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      stopCamera();
      setSelected(id);
      video.current!.srcObject = stream;
      window.scrollTo({ top: 0, behavior: "smooth" });
      setMessage("");
    } catch {
      setMessage("Allow camera access and try again.");
    }
  }

  async function submit() {
    const v = video.current;
    if (!v || !v.videoWidth || selected === null) return;
    setBusy(true);
    setMessage("Checking location...");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = v.videoWidth;
      canvas.height = v.videoHeight;
      canvas.getContext("2d")!.drawImage(v, 0, 0);
      const photo = await new Promise<Blob>((ok, fail) =>
        canvas.toBlob((b) => (b ? ok(b) : fail(new Error("Capture failed"))), "image/jpeg", 0.85)
      );
      const { coords } = await new Promise<GeolocationPosition>((ok, fail) =>
        navigator.geolocation.getCurrentPosition(ok, fail, {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        })
      );
      const { data: auth } = await supabase.auth.getUser();
      if (!auth.user) throw new Error("Please log in first");
      const path = `${auth.user.id}/${crypto.randomUUID()}.jpg`;
      const bucket = supabase.storage.from("issue-photos");
      const upload = await bucket.upload(path, photo, { contentType: "image/jpeg" });
      if (upload.error) throw upload.error;
      const { error } = await supabase.rpc("submit_resolution", {
        p_id: selected,
        p_lat: coords.latitude,
        p_lng: coords.longitude,
        p_accuracy: coords.accuracy,
        p_photo: path,
      });
      if (error) {
        await bucket.remove([path]);
        throw error;
      }
      stopCamera();
      setSelected(null);
      setMessage("Proof sent. Waiting for the citizen to confirm.");
      load();
    } catch (e) {
      setMessage((e as { message?: string }).message || "Something went wrong");
    } finally {
      setBusy(false);
    }
  }

  const tabs: Record<string, (i: Issue) => boolean> = {
    All: () => true,
    Mine: (i) => i.assigned_to === me,
    Disputed: (i) => i.status === "Disputed",
    Emergency: (i) => priority(i) === 0,
  };
  const q = search.toLowerCase();
  const shown = issues.filter(
    (i) => tabs[tab](i) && `${i.id} ${i.title} ${i.location}`.toLowerCase().includes(q)
  );

  return (
    <main className="mx-auto max-w-xl p-6">
      <div className="flex justify-end">
        <button
          onClick={async () => {
            await supabase.auth.signOut();
            window.location.href = "/login";
          }}
          className="rounded-lg border px-4 py-2 font-semibold"
        >
          Logout
        </button>
      </div>
      <h1 className="text-2xl font-bold">Field Staff: Open Issues</h1>
      {message && <p className="mt-3 rounded-lg bg-blue-50 p-3 text-blue-800">{message}</p>}
      <video ref={video} autoPlay playsInline muted className={selected === null ? "hidden" : "mt-4 w-full rounded-lg"} />
      {selected !== null && (
        <button onClick={submit} disabled={busy} className="mt-3 w-full rounded-lg bg-blue-700 p-3 font-semibold text-white disabled:opacity-50">
          Capture and submit
        </button>
      )}
      <input
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Search number, title or area"
        className="mt-4 w-full rounded-lg border p-3"
      />
      <div className="mt-3 flex flex-wrap gap-2">
        {Object.keys(tabs).map((name) => (
          <button
            key={name}
            onClick={() => setTab(name)}
            className={`rounded-full border px-4 py-2 text-sm font-semibold ${tab === name ? "bg-blue-700 text-white" : ""}`}
          >
            {name} ({issues.filter(tabs[name]).length})
          </button>
        ))}
      </div>
      {shown.length === 0 && <p className="mt-4">No complaints found.</p>}
      {shown.map((i) => (
        <div key={i.id} className="mt-3 rounded-xl border p-3">
          <div className="flex gap-3">
            {i.photo_url ? (
              <img src={i.photo_url} alt="" className="h-16 w-16 shrink-0 rounded-lg object-cover" />
            ) : (
              <div className="h-16 w-16 shrink-0 rounded-lg bg-slate-100" />
            )}
            <div className="min-w-0">
              <p className="text-xs font-semibold">
                {LABELS[priority(i)]} · {i.status}
              </p>
              <p className="truncate font-semibold">#{i.id} {i.title}</p>
              <p className="truncate text-sm text-slate-500">{i.location}</p>
            </div>
          </div>
          {i.status === "Disputed" && i.dispute_reason && (
            <p className="mt-2 text-sm font-semibold text-red-700">Citizen disputed: {i.dispute_reason}</p>
          )}
          <div className="mt-2 flex gap-5 font-semibold text-blue-700">
            <a href={`/issue/${i.id}`}>Details</a>
            {i.latitude !== null && (
              <a
                href={`https://www.google.com/maps/dir/?api=1&destination=${i.latitude},${i.longitude}`}
                target="_blank"
                rel="noreferrer"
              >
                Navigate
              </a>
            )}
            <button onClick={() => openCamera(i.id)} disabled={busy}>
              Add proof
            </button>
          </div>
        </div>
      ))}
    </main>
  );
}
