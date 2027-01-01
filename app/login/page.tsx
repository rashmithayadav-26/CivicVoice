"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function LoginPage() {
  const router = useRouter();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleLogin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");
    setLoading(true);

    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    });

    if (error) {
      setLoading(false);
      setMessage(error.message);
      return;
    }

    // Field staff go to their own page
    const { data: staff } = await supabase
      .from("staff")
      .select("user_id")
      .eq("user_id", data.user.id)
      .maybeSingle();

    setLoading(false);
    router.push(staff ? "/staff" : "/");
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-slate-50 px-5 py-12">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <Link href="/" className="font-semibold text-blue-700">
          ← CivicVoice
        </Link>

        <h1 className="mt-8 text-center text-3xl font-bold text-black">
          Welcome Back!
        </h1>

        <p className="mt-2 text-center text-slate-600">
          Login to your CivicVoice account.
        </p>

        <form onSubmit={handleLogin} className="mt-8 space-y-5">
          <div>
            <label className="mb-2 block font-extrabold text-black">
              Email Address
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Enter your email"
              className="w-full rounded-lg border border-slate-400 px-4 py-3 text-black"
            />
          </div>

          <div>
            <label className="mb-2 block font-extrabold text-black">
              Password
            </label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full rounded-lg border border-slate-400 px-4 py-3 text-black"
            />
          </div>

          {message && (
            <p className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
              {message}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-lg bg-blue-700 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
          >
            {loading ? "Logging in..." : "Login"}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-700">
          Don&apos;t have an account?{" "}
          <Link href="/signup" className="font-bold text-blue-700 hover:underline">
            Sign Up
          </Link>
        </p>
      </div>
    </main>
  );
}
