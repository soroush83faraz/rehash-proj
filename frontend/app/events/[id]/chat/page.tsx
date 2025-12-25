// app/events/[id]/chat/page.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import RehashButton from "@/components/ui/buttons/RehashButton";
import { MessageBubble } from "@/components/ui/chat/MessageBubble";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";

type ChatMessage = {
  id: string;
  eventId: string;
  authorId: string;
  authorName: string;
  createdAt: number; // epoch ms
  text: string;
  kind?: "user" | "system";
  status?: "sending" | "sent" | "failed";
};

type MessagesPage = {
  messages: ChatMessage[]; // oldest -> newest
  hasMore: boolean;
  nextCursor: string | null;
};

const PAGE_SIZE = 30;
const TOP_LOAD_THRESHOLD_PX = 120;

function formatTimeFa(ts: number) {
  const d = new Date(ts);
  return d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
}

function makeId(prefix = "m") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

/**
 * --------------------------------------------
 * BACKEND HANDLERS (STUBS)
 * --------------------------------------------
 * Replace the TODO sections once endpoints exist.
 */

async function fetchMessagesPage(args: {
  eventId: string;
  limit: number;
  cursor: string | null;
}): Promise<MessagesPage> {
  const { eventId, limit, cursor } = args;

  // TODO (backend):
  // const url = cursor
  //   ? `/api/events/${eventId}/chat?limit=${limit}&cursor=${encodeURIComponent(cursor)}`
  //   : `/api/events/${eventId}/chat?limit=${limit}`;
  // const res = await fetch(url);
  // if (!res.ok) throw new Error("Failed to fetch messages");
  // const data = await res.json();
  // return { messages: data.messages, hasMore: data.hasMore, nextCursor: data.nextCursor };

  // ---- TEMP MOCK (delete when backend is ready) ----
  await new Promise((r) => setTimeout(r, 250));

  const now = Date.now();
  const baseTime =
    cursor === null ? now : Number(cursor) || now - 1000 * 60 * 30;

  const mock: ChatMessage[] = Array.from({ length: limit }).map((_, i) => {
    const t = baseTime - (limit - i) * 1000 * 30;
    const mine = (i + (cursor ? 1 : 0)) % 3 === 0;
    return {
      id: makeId("srv"),
      eventId,
      authorId: mine ? "me" : "u1",
      authorName: mine ? "شما" : "آمینـا",
      createdAt: t,
      text: mine ? "پیام نمونه از طرف شما" : "پیام نمونه از طرف کاربر دیگر",
      kind: "user",
      status: "sent",
    };
  });

  const nextCursorMock = String(baseTime - limit * 1000 * 30);
  const hasMoreMock = baseTime > now - 1000 * 60 * 60 * 6;

  return {
    messages: mock,
    hasMore: hasMoreMock,
    nextCursor: hasMoreMock ? nextCursorMock : null,
  };
}

async function sendMessageToServer(args: {
  eventId: string;
  text: string;
}): Promise<ChatMessage> {
  const { eventId, text } = args;

  // TODO (backend):
  // const res = await fetch(`/api/events/${eventId}/chat`, {
  //   method: "POST",
  //   headers: { "Content-Type": "application/json" },
  //   body: JSON.stringify({ text }),
  // });
  // if (!res.ok) throw new Error("Failed to send message");
  // const saved = await res.json();
  // return saved.message;

  // ---- TEMP MOCK (delete when backend is ready) ----
  await new Promise((r) => setTimeout(r, 300));
  return {
    id: makeId("saved"),
    eventId,
    authorId: "me",
    authorName: "شما",
    createdAt: Date.now(),
    text,
    kind: "user",
    status: "sent",
  };
}

function mergeUniqueById(older: ChatMessage[], newer: ChatMessage[]) {
  const seen = new Set(newer.map((m) => m.id));
  const merged = [...older];
  for (const m of newer) {
    if (!seen.has(m.id)) merged.push(m);
  }
  return merged;
}

export default function EventChatPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const eventId = params?.id;

  const currentUser = useMemo(() => ({ id: "me", name: "شما" }), []);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [hasMore, setHasMore] = useState(true);
  const [cursor, setCursor] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const shouldStickToBottomRef = useRef(true);

  useEffect(() => {
    if (!eventId) return;

    let cancelled = false;

    (async () => {
      try {
        setIsInitialLoading(true);
        const page = await fetchMessagesPage({
          eventId: String(eventId),
          limit: PAGE_SIZE,
          cursor: null,
        });
        if (cancelled) return;

        setMessages(page.messages);
        setHasMore(page.hasMore);
        setCursor(page.nextCursor);

        // scroll to bottom
        requestAnimationFrame(() => {
          const el = listRef.current;
          if (!el) return;
          el.scrollTop = el.scrollHeight;
          shouldStickToBottomRef.current = true;
        });
      } finally {
        if (!cancelled) setIsInitialLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [eventId]);

  if (!eventId) {
    return (
      <div className="p-6" dir="rtl" lang="fa">
        <div className="text-sm text-zinc-600">شناسهٔ رویداد نامعتبر است.</div>
      </div>
    );
  }

  async function loadOlder() {
    if (!hasMore || isLoadingOlder || !cursor) return;
    const el = listRef.current;
    if (!el) return;

    setIsLoadingOlder(true);

    // preserve scroll position
    const prevScrollHeight = el.scrollHeight;
    const prevScrollTop = el.scrollTop;

    try {
      const page = await fetchMessagesPage({
        eventId: String(eventId),
        limit: PAGE_SIZE,
        cursor,
      });

      setMessages((prev) => mergeUniqueById(page.messages, prev));
      setHasMore(page.hasMore);
      setCursor(page.nextCursor);

      requestAnimationFrame(() => {
        const el2 = listRef.current;
        if (!el2) return;
        el2.scrollTop = el2.scrollHeight - prevScrollHeight + prevScrollTop;
      });
    } finally {
      setIsLoadingOlder(false);
    }
  }

  function handleScroll() {
    const el = listRef.current;
    if (!el) return;

    const distanceFromBottom = el.scrollHeight - el.scrollTop - el.clientHeight;
    shouldStickToBottomRef.current = distanceFromBottom < 80;

    if (el.scrollTop < TOP_LOAD_THRESHOLD_PX) {
      loadOlder();
    }
  }

  async function sendMessage() {
    const text = draft.trim();
    if (!text || isSending) return;

    setIsSending(true);
    setDraft("");

    const optimisticId = makeId("optim");
    const optimistic: ChatMessage = {
      id: optimisticId,
      eventId: String(eventId),
      authorId: currentUser.id,
      authorName: currentUser.name,
      createdAt: Date.now(),
      text,
      kind: "user",
      status: "sending",
    };

    setMessages((prev) => [...prev, optimistic]);

    // keep view at bottom when sending
    requestAnimationFrame(() => {
      const el = listRef.current;
      if (!el) return;
      el.scrollTop = el.scrollHeight;
      shouldStickToBottomRef.current = true;
    });

    try {
      const saved = await sendMessageToServer({
        eventId: String(eventId),
        text,
      });
      setMessages((prev) =>
        prev.map((m) =>
          m.id === optimisticId ? { ...saved, status: "sent" } : m
        )
      );
      requestAnimationFrame(() => {
        const el = listRef.current;
        if (!el) return;
        if (shouldStickToBottomRef.current) el.scrollTop = el.scrollHeight;
      });
    } catch {
      setMessages((prev) =>
        prev.map((m) =>
          m.id === optimisticId ? { ...m, status: "failed" } : m
        )
      );
    } finally {
      setIsSending(false);
    }
  }

  function retryFailed(id: string) {
    const msg = messages.find((m) => m.id === id);
    if (!msg) return;
    setDraft(msg.text);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }

  const rendered = useMemo(() => {
    const out: Array<
      ChatMessage & { shape: "single" | "first" | "middle" | "last" }
    > = [];
    for (let i = 0; i < messages.length; i++) {
      const m = messages[i];
      const prev = messages[i - 1];
      const next = messages[i + 1];

      if (m.kind === "system") {
        out.push({ ...m, shape: "single" });
        continue;
      }

      const sameAsPrev =
        prev && prev.kind !== "system" && prev.authorId === m.authorId;
      const sameAsNext =
        next && next.kind !== "system" && next.authorId === m.authorId;

      let shape: "single" | "first" | "middle" | "last" = "single";
      if (!sameAsPrev && sameAsNext) shape = "first";
      else if (sameAsPrev && sameAsNext) shape = "middle";
      else if (sameAsPrev && !sameAsNext) shape = "last";

      out.push({ ...m, shape });
    }
    return out;
  }, [messages]);

  return (
    // ✅ Take over the viewport so BODY never scrolls.
    <div className="fixed inset-0 bg-zinc-50" dir="rtl" lang="fa">
      {/* ✅ This container never scrolls */}
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col">
        {/* ✅ Fixed header (non-scrollable) */}
        <header className="shrink-0 border-b border-zinc-200 bg-white/80 backdrop-blur px-4 py-3">
          <div className="flex items-center justify-between">
            <RehashBackButton onClick={() => router.back()} />
          </div>
        </header>

        {/* ✅ Middle area: prevent it from creating page scroll */}
        <main className="flex min-h-0 flex-1 flex-col px-4 py-3">
          {/* ✅ Only THIS div scrolls */}
          <div
            ref={listRef}
            onScroll={handleScroll}
            className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm"
          >
            {/* Top loader */}
            {hasMore ? (
              <div className="flex items-center justify-center py-2 text-xs text-zinc-500">
                {isLoadingOlder
                  ? "در حال بارگذاری پیام‌های قبلی…"
                  : "برای بارگذاری بیشتر به بالا بروید"}
              </div>
            ) : (
              <div className="flex items-center justify-center py-2 text-xs text-zinc-400">
                ابتدای گفتگو
              </div>
            )}

            {isInitialLoading ? (
              <div className="flex h-[60%] items-center justify-center text-sm text-zinc-500">
                در حال بارگذاری…
              </div>
            ) : rendered.length === 0 ? (
              <div className="flex h-[60%] items-center justify-center text-sm text-zinc-500">
                هنوز پیامی نیست. سلام کن 👋
              </div>
            ) : (
              <div className="space-y-1">
                {rendered.map((m) => {
                  if (m.kind === "system") {
                    return (
                      <MessageBubble key={m.id} variant="system">
                        {m.text}
                      </MessageBubble>
                    );
                  }

                  const isMine = m.authorId === currentUser.id;
                  const status = m.status ?? "sent";

                  return (
                    <div key={m.id} className="group">
                      {/* Author label for received messages */}
                      {!isMine &&
                      (m.shape === "single" || m.shape === "first") ? (
                        <div className="w-full flex justify-start" dir="ltr">
                          <div
                            className="max-w-[75%] px-2 pt-2 text-xs text-zinc-500"
                            dir="rtl"
                          >
                            {m.authorName}
                          </div>
                        </div>
                      ) : null}

                      <MessageBubble
                        variant={isMine ? "sent" : "received"}
                        shape={m.shape}
                        showTail={m.shape === "single" || m.shape === "last"}
                        dimmed={status === "sending"}
                        tone={status === "failed" ? "danger" : "default"}
                        meta={
                          <div className="flex items-center gap-2">
                            <span>{formatTimeFa(m.createdAt)}</span>

                            {isMine ? (
                              <span className="text-[11px]">
                                {status === "sending"
                                  ? "در حال ارسال…"
                                  : status === "failed"
                                  ? "ناموفق"
                                  : "ارسال شد"}
                              </span>
                            ) : null}

                            {isMine && status === "failed" ? (
                              <button
                                type="button"
                                onClick={() => retryFailed(m.id)}
                                className="rounded-md border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] text-rose-700 hover:bg-rose-100"
                              >
                                تلاش دوباره
                              </button>
                            ) : null}
                          </div>
                        }
                      >
                        {m.text}
                      </MessageBubble>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </main>

        {/* ✅ Fixed composer (non-scrollable) */}
        <footer className="shrink-0 px-4 pb-[env(safe-area-inset-bottom)]">
          <form
            className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            <div className="flex items-end gap-2">
              <textarea
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" && !e.shiftKey) {
                    e.preventDefault();
                    sendMessage();
                  }
                }}
                placeholder="پیام خود را بنویسید…"
                className="min-h-[44px] w-full resize-none rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-200 text-right"
              />

              {/* Explicit click => no dependency on submit semantics */}
              <RehashButton
                text="ارسال"
                isFullWidth={false}
                customSize="small"
                customColor="green"
                isLoading={isSending}
                disabled={!draft.trim()}
                cooldownMs={350}
                type="button"
                onClick={() => sendMessage()}
              />
            </div>

            <div className="mt-2 flex items-center justify-between text-xs text-zinc-500">
              <span>{draft.length.toLocaleString("fa-IR")}/۲۰۰۰</span>
            </div>
          </form>
        </footer>
      </div>
    </div>
  );
}
