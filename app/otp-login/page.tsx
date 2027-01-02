"use client";

import { useState } from "react";
import { supabase } from "../../lib/supabase";

export default function OtpAuthForm() {
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  async function sendCode() {
    setBusy(true);
    const { error } = await supabase.auth.signInWithOtp({ email });
    setBusy(false);
    setMessage(error ? error.message : "Code sent. Check your email.");
    if (!error) setSent(true);
  }

  async function verify() {
    setBusy(true);
    const { data, error } = await supabase.auth.verifyOtp({ email, token: code, type: "email" });
    if (error || !data.user) {
      setBusy(false);
      setMessage(error?.message || "Invalid code");
      return;
    }
    const has = async (table: string) =>
      !!(await supabase.from(table).select("user_id").eq("user_id", data.user!.id).maybeSingle()).data;
    const path = (await has("admin_users")) ? "/admin" : (await has("staff")) ? "/staff" : "/";
    window.location.href = path;
  }

  const input = "mt-4 w-full rounded-lg border border-slate-300 p-3 text-black";
  const button = "mt-4 w-full rounded-lg bg-blue-700 p-3 font-semibold text-white disabled:opacity-50";

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 p-5">
      <div className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-6 text-black">
        <h1 className="text-2xl font-bold">Sign in to CivicVoice</h1>
        {!sent ? (
          <>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Email address" className={input} />
            <button onClick={sendCode} disabled={busy || !email.includes("@")} className={button}>Send code</button>
          </>
        ) : (
          <>
            <input inputMode="numeric" autoComplete="one-time-code" maxLength={6} value={code}
              onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="6-digit code" className={input} />
            <button onClick={verify} disabled={busy || code.length !== 6} className={button}>Verify</button>
            <div className="mt-4 flex justify-between text-sm text-blue-700">
              <button onClick={sendCode} disabled={busy}>Resend code</button>
              <button onClick={() => { setSent(false); setCode(""); setMessage(""); }}>Change email</button>
            </div>
          </>
        )}
        {message && <p className="mt-4 text-sm">{message}</p>}
      </div>
    </main>
  );
}
