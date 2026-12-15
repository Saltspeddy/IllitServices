"use client";

import { useState, useEffect } from "react";
import { supabase } from "@/lib/supabase";

type Notification = {
  id: string;
  message: string;
  created_at: string;
  read: boolean;
};

export default function NotificationBell() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [isOpen, setIsOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  // Load notifications
  useEffect(() => {
    async function loadNotifications() {
      try {
        // Get current user
        const { data: { user } } = await supabase.auth.getUser();
        if (!user) return;

        // Fetch notifications for this user, newest first
        const { data, error } = await supabase
          .from("notifications")
          .select("id, message, created_at, read")
          .eq("user_id", user.id)
          .order("created_at", { ascending: false })
          .limit(20);

        if (error) throw error;
        setNotifications(data ?? []);
        setUnreadCount((data ?? []).filter((n) => !n.read).length);

        // Subscribe to real-time inserts for this user
        const channel = supabase
          .channel("notifications")
          .on(
            "postgres_changes",
            {
              event: "INSERT",
              schema: "public",
              table: "notifications",
              filter: `user_id=eq.${user.id}`,
            },
            (payload) => {
              const newNotif = payload.new as Notification;
              setNotifications((prev) => [newNotif, ...prev]);
              if (!newNotif.read) {
                setUnreadCount((prev) => prev + 1);
              }
            }
          )
          .subscribe();

        return channel;
      } catch (err) {
        console.error("Failed to load notifications:", err);
      } finally {
        setLoading(false);
      }
    }

    const channelPromise = loadNotifications();

    return () => {
      channelPromise?.then((channel) => channel?.unsubscribe());
    };
  }, []);

  // Mark a notification as read
  async function markAsRead(notificationId: string) {
    try {
      const { error } = await supabase
        .from("notifications")
        .update({ read: true })
        .eq("id", notificationId);

      if (error) throw error;

      // Update local state
      setNotifications((prev) =>
        prev.map((n) => (n.id === notificationId ? { ...n, read: true } : n))
      );
      setUnreadCount((prev) => Math.max(0, prev - 1));
    } catch (err) {
      console.error("Failed to mark notification as read:", err);
    }
  }

  if (loading) {
    return (
      <div className="flex h-10 w-10 items-center justify-center rounded-lg">
        <div className="text-muted">...</div>
      </div>
    );
  }

  return (
    <div className="relative">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="relative flex h-10 w-10 items-center justify-center rounded-lg transition-colors hover:bg-accent-soft focus:outline-none focus:ring-2 focus:ring-accent"
        aria-label={`Notifications ${unreadCount > 0 ? `(${unreadCount} unread)` : ""}`}
      >
        {/* Bell icon */}
        <svg
          className="h-5 w-5 text-foreground"
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth={2}
            d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9"
          />
        </svg>

        {/* Unread badge */}
        {unreadCount > 0 && (
          <span className="absolute -right-1 -top-1 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-accent px-1 text-xs font-semibold text-on-accent">
            {unreadCount > 9 ? "9+" : unreadCount}
          </span>
        )}
      </button>

      {/* Dropdown */}
      {isOpen && (
        <>
          {/* Backdrop to close dropdown */}
          <div
            className="fixed inset-0 z-10"
            onClick={() => setIsOpen(false)}
            aria-hidden="true"
          />

            <div className="absolute left-0 top-12 z-20 w-80 max-w-[calc(100vw-2rem)] rounded-lg border border-border bg-surface shadow-lg">
            <div className="border-b border-border px-4 py-3">
              <h3 className="font-semibold">Notifications</h3>
            </div>

            <div className="max-h-96 overflow-y-auto">
              {notifications.length === 0 ? (
                <div className="px-4 py-8 text-center text-sm text-muted">
                  No notifications yet
                </div>
              ) : (
                <ul>
                  {notifications.map((notif) => (
                    <li
                      key={notif.id}
                      className={
                        "border-b border-border px-4 py-3 text-sm transition-colors hover:bg-accent-soft " +
                        (notif.read ? "opacity-60" : "font-medium")
                      }
                    >
                      <button
                        onClick={() => !notif.read && markAsRead(notif.id)}
                        className="w-full text-left"
                      >
                        <p className="text-foreground">{notif.message}</p>
                        <p className="mt-1 text-xs text-muted">
                          {new Date(notif.created_at).toLocaleString("en-US", {
                            month: "short",
                            day: "numeric",
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </p>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
