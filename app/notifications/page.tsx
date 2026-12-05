
"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { supabase } from "../../lib/supabase";

type Notification = {
  id: number;
  issue_id: number | null;
  type: "status_update" | "support" | "resolved";
  message: string;
  is_read: boolean;
  created_at: string;
};

export default function NotificationsPage() {
  const router = useRouter();

  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    async function loadNotifications() {
      const { data: { user }, error: userError } =
        await supabase.auth.getUser();

      if (userError || !user) {
        router.replace("/login");
        return;
      }

      const { data, error } = await supabase
        .from("notifications")
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false });

      if (error) {
        setMessage(error.message);
      } else {
        setNotifications(data ?? []);
      }

      setLoading(false);
    }

    loadNotifications();
  }, [router]);

  async function markAsRead(id: number) {
    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .eq("id", id);

    if (error) {
      setMessage(error.message);
      return;
    }

    setNotifications((previous) =>
      previous.map((notification) =>
        notification.id === id
          ? { ...notification, is_read: true }
          : notification
      )
    );
  }

  async function markAllAsRead() {
    const unreadIds = notifications
      .filter((notification) => !notification.is_read)
      .map((notification) => notification.id);

    if (unreadIds.length === 0) return;

    const { error } = await supabase
      .from("notifications")
      .update({ is_read: true })
      .in("id", unreadIds);

    if (error) {
      setMessage(error.message);
      return;
    }

    setNotifications((previous) =>
      previous.map((notification) => ({
        ...notification,
        is_read: true,
      }))
    );

    setMessage("All notifications marked as read.");
  }

  const unreadCount = notifications.filter(
    (notification) => !notification.is_read
  ).length;

  function getIcon(type: Notification["type"]) {
    if (type === "support") return "❤️";
    if (type === "resolved") return "✅";
    return "🔔";
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-slate-50">
        <p className="font-semibold text-slate-700">
          Loading notifications...
        </p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-slate-50 px-5 py-12">
      <div className="mx-auto max-w-3xl">
        <Link href="/" className="font-semibold text-blue-700">
          ← CivicVoice Home
        </Link>

        <div className="mt-8 rounded-2xl bg-white p-7 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h1 className="text-3xl font-bold text-slate-900">
                Notifications 🔔
              </h1>
              <p className="mt-2 text-slate-600">
                Stay updated on your community complaints.
              </p>
            </div>

            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                className="rounded-lg bg-blue-700 px-4 py-2 font-semibold text-white hover:bg-blue-800"
              >
                Mark all as read
              </button>
            )}
          </div>

          <div className="mt-6 rounded-lg bg-blue-50 p-4">
            <p className="font-semibold text-blue-800">
              {unreadCount} unread notification{unreadCount !== 1 ? "s" : ""}
            </p>
          </div>

          {message && (
            <p className="mt-4 rounded-lg bg-blue-50 p-3 text-sm text-blue-800">
              {message}
            </p>
          )}

          <div className="mt-6 space-y-4">
            {notifications.length === 0 ? (
              <div className="py-12 text-center">
                <p className="text-4xl">🔔</p>
                <h2 className="mt-4 text-xl font-bold text-slate-800">
                  No notifications yet
                </h2>
                <p className="mt-2 text-slate-500">
                  Updates about your complaints will appear here.
                </p>
              </div>
            ) : (
              notifications.map((notification) => (
                <div
                  key={notification.id}
                  className={`rounded-xl border p-5 ${
                    notification.is_read
                      ? "border-slate-200 bg-white"
                      : "border-blue-200 bg-blue-50"
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span className="text-2xl">
                      {getIcon(notification.type)}
                    </span>

                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-slate-900">
                        {notification.message}
                      </p>

                      <p className="mt-2 text-sm text-slate-500">
                        {new Date(notification.created_at).toLocaleString()}
                      </p>

                      <div className="mt-3 flex flex-wrap gap-4">
                        {notification.issue_id && (
                          <Link
                            href={`/issue/${notification.issue_id}`}
                            className="font-semibold text-blue-700 hover:underline"
                          >
                            View Complaint
                          </Link>
                        )}

                        {!notification.is_read && (
                          <button
                            onClick={() => markAsRead(notification.id)}
                            className="font-semibold text-slate-700 hover:text-blue-700"
                          >
                            Mark as read
                          </button>
                        )}
                      </div>
                    </div>

                    {!notification.is_read && (
                      <span className="h-3 w-3 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </main>
  );
}
