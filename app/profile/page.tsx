
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

export default function ProfilePage() {
  const router = useRouter();

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [city, setCity] = useState("");
  const [bio, setBio] = useState("");
  const [email, setEmail] = useState("");
  const [complaintCount, setComplaintCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadProfile() {
      const { data, error } = await supabase.auth.getUser();

      if (error || !data.user) {
        router.replace("/login");
        return;
      }

      const user = data.user;
      const profile = user.user_metadata ?? {};

      setEmail(user.email ?? "");
      setFullName(profile.full_name ?? "");
      setPhone(profile.phone ?? "");
      setCity(profile.city ?? "");
      setBio(profile.bio ?? "");

      const { count, error: countError } = await supabase
        .from("issues")
        .select("*", { count: "exact", head: true })
        .eq("user_id", user.id);

      if (!countError) {
        setComplaintCount(count ?? 0);
      }

      setLoading(false);
    }

    loadProfile();
  }, [router]);

  async function handleSave(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setMessage("");

    if (!fullName.trim()) {
      setMessage("Please enter your full name.");
      return;
    }

    setSaving(true);

    const { error } = await supabase.auth.updateUser({
      data: {
        full_name: fullName.trim(),
        phone: phone.trim(),
        city: city.trim(),
        bio: bio.trim(),
      },
    });

    setSaving(false);

    if (error) {
      setMessage(error.message);
      return;
    }

    setMessage("Your profile has been updated successfully!");
  }

  async function handleLogout() {
    const { error } = await supabase.auth.signOut();

    if (error) {
      setMessage(error.message);
      return;
    }

    router.push("/login");
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="text-lg font-semibold text-slate-700">
          Loading your profile...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12">
      <div className="mx-auto max-w-2xl">
        <Link href="/" className="font-semibold text-blue-700">
          ← CivicVoice Home
        </Link>

        <div className="mt-8 rounded-2xl bg-white p-8 shadow-lg">
          <h1 className="text-3xl font-bold text-slate-900">
            My Profile
          </h1>

          <p className="mt-2 text-slate-600">
            Manage your CivicVoice account.
          </p>

          <div className="mt-8 rounded-xl bg-blue-50 p-5">
            <p className="text-sm font-semibold text-slate-600">
              Registered Email
            </p>
            <p className="mt-1 break-all font-semibold text-slate-900">
              {email}
            </p>
          </div>

          <form onSubmit={handleSave} className="mt-8 space-y-5">
            <div>
              <label className="mb-2 block font-bold text-slate-800">
                Full Name
              </label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Enter your full name"
                className="w-full rounded-lg border border-slate-400 px-4 py-3 text-black"
              />
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                Phone Number
              </label>
              <input
                type="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Enter your phone number"
                className="w-full rounded-lg border border-slate-400 px-4 py-3 text-black"
              />
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                City
              </label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Enter your city"
                className="w-full rounded-lg border border-slate-400 px-4 py-3 text-black"
              />
            </div>

            <div>
              <label className="mb-2 block font-bold text-slate-800">
                Short Bio
              </label>
              <textarea
                value={bio}
                onChange={(e) => setBio(e.target.value)}
                placeholder="Tell your community a little about yourself"
                rows={4}
                maxLength={250}
                className="w-full rounded-lg border border-slate-400 px-4 py-3 text-black"
              />
              <p className="mt-1 text-right text-sm text-slate-500">
                {bio.length}/250 characters
              </p>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="w-full rounded-lg bg-blue-700 py-3 font-semibold text-white hover:bg-blue-800 disabled:opacity-60"
            >
              {saving ? "Saving..." : "Save Profile"}
            </button>
          </form>

          {message && (
            <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </p>
          )}

          <div className="mt-8 rounded-xl border border-slate-200 p-5">
            <p className="text-sm font-semibold text-slate-600">
              Total Complaints Submitted
            </p>
            <p className="mt-2 text-3xl font-bold text-blue-700">
              {complaintCount}
            </p>
          </div>

          <Link
            href="/my-complaints"
            className="mt-6 block rounded-lg border border-blue-700 py-3 text-center font-semibold text-blue-700 hover:bg-blue-50"
          >
            View My Complaints
          </Link>

          <button
            onClick={handleLogout}
            className="mt-4 w-full rounded-lg bg-red-600 py-3 font-semibold text-white hover:bg-red-700"
          >
            Logout
          </button>
        </div>
      </div>
    </main>
  );
}
