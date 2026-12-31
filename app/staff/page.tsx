"use client";

import { useEffect, useRef, useState } from "react";
import { supabase } from "../../lib/supabase";

type Issue = { id: number; title: string; location: string; status: string };

export default function StaffPage() {
  const [issues, setIssues] = useState<Issue[]>([]);
  const [selected, setSelected] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const video = useRef<HTMLVideoElement>(null);

  async function load() {
    const { data, error } = await supabase
      .from("issues")
      .select("id, title, location, status")
      .not("status", "in", '("Resolved","Awaiting Confirmation")');
    if (error) setMessage(error.message);
    else setIssues(data as Issue[]);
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

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-bold">Field Staff: Open Issues</h1>
      {message && <p className="mt-3 rounded-lg bg-blue-50 p-3 text-blue-800">{message}</p>}
      <video ref={video} autoPlay playsInline muted className={selected === null ? "hidden" : "mt-4 w-full rounded-lg"} />
      {selected !== null && (
        <button onClick={submit} disabled={busy} className="mt-3 w-full rounded-lg bg-blue-700 p-3 font-semibold text-white disabled:opacity-50">
          Capture and submit
        </button>
      )}
      {issues.map((i) => (
        <div key={i.id} className="mt-4 rounded-xl border p-4">
          <p className="font-semibold">{i.title}</p>
          <p className="text-sm text-slate-500">{i.location} · {i.status}</p>
          <button onClick={() => openCamera(i.id)} disabled={busy} className="mt-2 font-semibold text-blue-700">
            Add proof
          </button>
        </div>
      ))}
    </main>
  );
}
