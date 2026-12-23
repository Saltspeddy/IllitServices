"use client";

import { useEffect, useRef, useState, type KeyboardEvent, type SubmitEvent } from "react";
import {
  chatDeletionDate,
  getMessages,
  getMyUserId,
  sendMessage,
  subscribeToMessages,
  type Message,
} from "@/lib/chat";
import { formatDate, formatDateTime } from "@/lib/format";
import { errorMessage } from "@/lib/errors";

// The box grows with the text up to this height, then it scrolls.
const MAX_INPUT_HEIGHT = 140; // px, about 6 lines

// "Today", "Yesterday" or "Mon 14 Dec": the label above each day's messages.
function dayLabel(iso: string) {
  const day = new Date(iso);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (day.toDateString() === today.toDateString()) return "Today";
  if (day.toDateString() === yesterday.toDateString()) return "Yesterday";
  return day.toLocaleDateString("en-GB", { weekday: "short", day: "numeric", month: "short" });
}

// "10:30"
function timeOf(iso: string) {
  return new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

// closedAt: when the repair was completed (devices.closed_at), or null while it is still going on.
// Once it is set, the chat is read-only: there is no box to write in, only a notice.
export default function ChatPanel({
  deviceId,
  otherName,
  closedAt = null,
}: {
  deviceId: string;
  otherName: string;
  closedAt?: string | null;
}) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [myId, setMyId] = useState<string | null>(null);
  const [text, setText] = useState("");
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Adds a message to the list, unless we already have it.
  // (When I send a message, it arrives twice: once from sendMessage, once from realtime.)
  function addMessage(message: Message) {
    setMessages((prev) => (prev.some((m) => m.id === message.id) ? prev : [...prev, message]));
  }

  useEffect(() => {
    async function load() {
      try {
        setMyId(await getMyUserId());
        const old = await getMessages(deviceId);
        setMessages(old);
      } catch (err) {
        setError(errorMessage(err, "Could not load the messages."));
      } finally {
        setLoading(false);
      }
    }
    load();

    const stopListening = subscribeToMessages(deviceId, addMessage);
    return stopListening;
  }, [deviceId]);

  // Every time a message is added, scroll the message box (only the box, not the page) to the bottom.
  useEffect(() => {
    const box = scrollRef.current;
    if (box) box.scrollTop = box.scrollHeight;
  }, [messages.length]);

  // Make the box as tall as its text, up to MAX_INPUT_HEIGHT.
  function resizeInput() {
    const input = inputRef.current;
    if (!input) return;
    input.style.height = "auto";
    input.style.height = `${Math.min(input.scrollHeight, MAX_INPUT_HEIGHT)}px`;
  }

  // Enter sends, Shift+Enter starts a new line.
  function handleKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      e.currentTarget.form?.requestSubmit();
    }
  }

  async function handleSend(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault(); // stop the browser from reloading the page
    if (!text.trim() || sending) return;

    setSending(true);
    setError("");
    try {
      const saved = await sendMessage(deviceId, text);
      addMessage(saved);
      setText(""); // empty the box only if the message was really saved
      requestAnimationFrame(resizeInput); // shrink the box back after React empties it
    } catch (err) {
      setError(errorMessage(err, "Could not send the message."));
    }
    setSending(false);
    inputRef.current?.focus();
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col rounded-2xl border border-border bg-surface">
      {/* The messages: the only part of the chat that scrolls */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4" aria-live="polite">
        {loading && <p className="text-sm text-muted">Loading messages...</p>}

        {!loading && messages.length === 0 && (
          <p className="text-sm text-muted">
            {closedAt ? "There are no messages in this chat." : `No messages yet. Say hello to ${otherName}.`}
          </p>
        )}

        <ul className="flex flex-col">
          {messages.map((m, i) => {
            const mine = m.sender_id === myId;
            const prev = messages[i - 1];
            const newDay = !prev || dayLabel(prev.created_at) !== dayLabel(m.created_at);
            // Messages sent by the same person within 5 minutes stick together, without repeating the name.
            const sameGroup =
              !newDay &&
              prev.sender_id === m.sender_id &&
              new Date(m.created_at).getTime() - new Date(prev.created_at).getTime() < 5 * 60 * 1000;
            const next = messages[i + 1];
            const lastOfGroup =
              !next ||
              next.sender_id !== m.sender_id ||
              dayLabel(next.created_at) !== dayLabel(m.created_at) ||
              new Date(next.created_at).getTime() - new Date(m.created_at).getTime() >= 5 * 60 * 1000;

            return (
              <li key={m.id} className="flex flex-col">
                {newDay && (
                  <div className="my-3 flex items-center gap-3 text-xs font-semibold text-muted">
                    <span className="h-px flex-1 bg-border" />
                    {dayLabel(m.created_at)}
                    <span className="h-px flex-1 bg-border" />
                  </div>
                )}
                <div
                  className={
                    (mine ? "self-end text-right" : "self-start") + (sameGroup ? " mt-1" : " mt-3")
                  }
                >
                  <div
                    className={
                      "max-w-xs rounded-2xl px-3 py-2 text-left text-sm whitespace-pre-wrap break-words sm:max-w-md " +
                      (mine ? "bg-accent text-on-accent" : "bg-grey-tint text-foreground")
                    }
                  >
                    {m.body}
                  </div>
                  {lastOfGroup && (
                    <div className="mt-1 text-xs text-muted" title={formatDateTime(m.created_at)}>
                      {mine ? "You" : otherName} · {timeOf(m.created_at)}
                    </div>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      {error && (
        <p className="px-4 pb-2 text-sm text-red-600" role="alert">
          {error}
        </p>
      )}

      {/* A completed repair: no box to write in, only this notice. (The database refuses new messages too.) */}
      {closedAt && (
        <p role="status" className="shrink-0 border-t border-border p-4 text-sm text-muted">
          This repair is completed. You can no longer send messages. This chat will be deleted on{" "}
          <span className="font-semibold text-foreground">{formatDate(chatDeletionDate(closedAt))}</span>.
        </p>
      )}

      {/* The box to write a new message */}
      {!closedAt && (
      <form onSubmit={handleSend} className="flex shrink-0 items-end gap-2 border-t border-border p-3">
        <label htmlFor="message" className="sr-only">
          Message (Enter to send, Shift+Enter for a new line)
        </label>
        <textarea
          id="message"
          ref={inputRef}
          rows={1}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            resizeInput();
          }}
          onKeyDown={handleKeyDown}
          placeholder={`Write to ${otherName}...`}
          maxLength={2000}
          autoComplete="off"
          className="min-h-11 flex-1 resize-none rounded-lg border border-border bg-surface px-3 py-2.5 text-sm leading-5 text-foreground focus:border-accent focus:outline-none focus:ring-2 focus:ring-accent/30"
        />
        <button
          type="submit"
          disabled={!text.trim() || sending}
          className="h-11 rounded-lg bg-accent px-5 text-sm font-semibold text-on-accent transition-colors hover:bg-accent-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent focus-visible:ring-offset-2 disabled:opacity-60"
        >
          {sending ? "Sending..." : "Send"}
        </button>
      </form>
      )}
    </div>
  );
}
