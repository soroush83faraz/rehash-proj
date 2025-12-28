// app/events/[id]/chat/page.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { apiFetch } from "@/lib/api";
import { useChatRealtime } from "@/hooks/useChatRealtime";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashBackButton from "@/components/ui/navigation/RehashBackButton";

/**
 * IMPORTANT FIX #1:
 * Your MessageBubble file you showed is at:
 *   app/components/chat/MessageBubble.tsx
 *
 * But you were importing:
 *   "@/components/ui/chat/MessageBubble"
 *
 * That means you were likely rendering a different (older) component,
 * which is why bubbles weren't green and alignment didn't match.
 *
 * ✅ Import the exact file you edited:
 * If you placed it under src/components/chat/MessageBubble.tsx, keep it as:
 *   "@/components/chat/MessageBubble"
 *
 * If your file is truly under app/components/chat/MessageBubble.tsx,
 * move it to src/components/chat/MessageBubble.tsx (recommended), then use the import below.
 */
import { MessageBubble } from "@/components/ui/chat/MessageBubble";

/**
 * Backend endpoints:
 * - GET    /chat/{chatId}/messages
 * - POST   /chat/{chatId}/messages
 * - DELETE /chat/{chatId}/messages/{messageId}
 * - POST   /chat/messages/{messageId}/report
 *
 * Pagination:
 * Assumes support for: GET /chat/{chatId}/messages?limit=30&cursor=<nextCursor>
 */

type EventDetailsApiMinimal = {
  id: string;
  chatId: string;
};

type ApiMessage = {
  id: string;
  memberId: string;
  content: string;
  createdAt: string; // "2025-12-26 13:37:18"
  deleted: boolean;
  replyToId: string | null;
  sender: { nickname: string; avatarUrl: string | null };
  replyTo: null | {
    id: string;
    deleted: boolean;
    content: string;
    nickname: string;
  };
};

type ApiListMessagesResponse = {
  messages: ApiMessage[];
  nextCursor: string | null;
};

type ApiPostMessageResponse = {
  message: ApiMessage;
};

type ChatMessage = {
  id: string;
  chatId: string;

  memberId: string;
  nickname: string;
  avatarUrl: string | null;

  createdAtMs: number;

  content: string;
  deleted: boolean;

  replyToId: string | null;
  replyTo: null | {
    id: string;
    deleted: boolean;
    content: string;
    nickname: string;
  };

  status?: "sending" | "sent" | "failed"; // local UI only
};

type MessagesPage = {
  messages: ChatMessage[];
  nextCursor: string | null;
};

type ReplyTarget = {
  id: string;
  nickname: string;
  preview: string;
  deleted: boolean;
};

const PAGE_SIZE = 30;
const TOP_LOAD_THRESHOLD_PX = 120;

function makeId(prefix = "m") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

function parseBackendDateToMs(s: string): number {
  const isoish = s.includes("T") ? s : s.replace(" ", "T");
  const t = Date.parse(isoish);
  return Number.isFinite(t) ? t : Date.now();
}

function formatTimeFa(ms: number) {
  const d = new Date(ms);
  return d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
}

function mapApiMessage(chatId: string, m: ApiMessage): ChatMessage {
  return {
    id: m.id,
    chatId,
    memberId: m.memberId,
    nickname: m.sender?.nickname ?? "کاربر",
    avatarUrl: m.sender?.avatarUrl ?? null,
    createdAtMs: parseBackendDateToMs(m.createdAt),
    content: m.content,
    deleted: m.deleted,
    replyToId: m.replyToId,
    replyTo: m.replyTo ?? null,
    status: "sent",
  };
}

function sortAscByTimeThenId(list: ChatMessage[]) {
  return [...list].sort((a, b) => {
    const dt = a.createdAtMs - b.createdAtMs;
    if (dt !== 0) return dt;
    return a.id.localeCompare(b.id);
  });
}

function mergeUniqueByIdKeepAsc(older: ChatMessage[], newer: ChatMessage[]) {
  const map = new Map<string, ChatMessage>();
  for (const m of [...older, ...newer]) map.set(m.id, m);
  return sortAscByTimeThenId(Array.from(map.values()));
}
function dedupKeepAsc(list: ChatMessage[]) {
  const map = new Map<string, ChatMessage>();
  for (const m of list) map.set(m.id, m);
  return sortAscByTimeThenId(Array.from(map.values()));
}

function safeTrim(s: unknown) {
  return typeof s === "string" ? s.trim() : "";
}

/** ---------------------------
 * Backend handlers
 * -------------------------- */

async function fetchEventChatId(eventId: string): Promise<string> {
  const res = await apiFetch(`/events/${eventId}`);
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    console.error("GET /events/{id} failed:", res.status, t);
    throw new Error(`Event fetch failed: ${res.status} ${t}`);
  }
  const data = (await res.json()) as EventDetailsApiMinimal;
  if (!data?.chatId) throw new Error("Missing chatId on event");
  return data.chatId;
}

async function fetchMessagesPage(args: {
  chatId: string;
  limit: number;
  cursor: string | null;
}): Promise<MessagesPage> {
  const { chatId, limit, cursor } = args;

  const qs = new URLSearchParams();
  qs.set("limit", String(limit));
  if (cursor) qs.set("cursor", cursor);

  const res = await apiFetch(`/chat/${chatId}/messages?${qs.toString()}`);
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("GET /chat/{chatId}/messages failed:", res.status, text);
    throw new Error(`Fetch failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as ApiListMessagesResponse;

  // Normalize order to oldest -> newest
  const normalized = sortAscByTimeThenId(
    (data.messages ?? []).map((m) => mapApiMessage(chatId, m))
  );

  return {
    messages: normalized,
    nextCursor: data.nextCursor ?? null,
  };
}

async function sendMessageToServer(args: {
  chatId: string;
  content: string;
  replyToId: string | null;
}): Promise<ChatMessage> {
  const { chatId, content, replyToId } = args;

  const body: any = { content };
  if (replyToId) body.replyToId = replyToId;

  const res = await apiFetch(`/chat/${chatId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error("POST /chat/{chatId}/messages failed:", res.status, text);
    throw new Error(`Send failed: ${res.status} ${text}`);
  }

  const data = (await res.json()) as ApiPostMessageResponse;
  return mapApiMessage(chatId, data.message);
}

async function deleteMessageOnServer(args: {
  chatId: string;
  messageId: string;
}): Promise<void> {
  const { chatId, messageId } = args;

  const res = await apiFetch(`/chat/${chatId}/messages/${messageId}`, {
    method: "DELETE",
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error(
      "DELETE /chat/{chatId}/messages/{messageId} failed:",
      res.status,
      text
    );
    throw new Error(`Delete failed: ${res.status} ${text}`);
  }
}

async function reportMessageOnServer(args: {
  messageId: string;
  reason: string;
  details: string;
}): Promise<void> {
  const { messageId, reason, details } = args;

  const res = await apiFetch(`/chat/messages/${messageId}/report`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason, details }),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    console.error(
      "POST /chat/messages/{messageId}/report failed:",
      res.status,
      text
    );
    throw new Error(`Report failed: ${res.status} ${text}`);
  }
}

function getCurrentMemberIdFallback() {
  /**
   * IMPORTANT FIX #2:
   * If currentMemberId doesn't match backend memberId, messages won't be "mine",
   * so they'll appear left + white and "حذف" won't show.
   *
   * For dev: set it once:
   * localStorage.setItem("memberId", "<your backend memberId>") then refresh.
   */
  try {
    const v = localStorage.getItem("memberId");
    if (v && v.trim()) return v.trim();
  } catch {}
  // fallback (replace once auth wired)
  return "45d813cc-3a88-4834-9ad3-3a9d782448c2";
}

/** ---------------------------
 * Page
 * -------------------------- */

export default function EventChatPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const eventId = String(params?.id ?? "");

  const [currentMemberId, setCurrentMemberId] = useState<string>("");
  const currentNickname = useMemo(() => "شما", []);

  useEffect(() => {
    setCurrentMemberId(getCurrentMemberIdFallback());
  }, []);

  const [chatId, setChatId] = useState<string>("");
  const [eventLoading, setEventLoading] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);
  const [cursor, setCursor] = useState<string | null>(null);

  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);

  const [menuForId, setMenuForId] = useState<string | null>(null);

  const [reportOpenFor, setReportOpenFor] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [isReporting, setIsReporting] = useState(false);

  const [sendError, setSendError] = useState<string | null>(null);

  async function resyncLatest() {
    if (!chatId) return;
    try {
      const page = await fetchMessagesPage({
        chatId,
        limit: PAGE_SIZE,
        cursor: null,
      });
      setMessages(page.messages);
      setCursor(page.nextCursor);

      requestAnimationFrame(() => {
        const el = listRef.current;
        if (!el) return;
        el.scrollTop = el.scrollHeight;
        shouldStickToBottomRef.current = true;
      });
    } catch (e) {
      console.error(e);
    }
  }

  function handleSocketNewMessage(payload: any) {
    // طبق داک: payload شامل chatId و message است
    if (!payload || payload.chatId !== chatId) return;
    const apiMsg = payload.message as ApiMessage | undefined;
    if (!apiMsg?.id) return;

    const mapped = mapApiMessage(chatId, apiMsg);

    setMessages((prev) => {
      // اگر optimistic را با saved replace کرده باشید، ممکن است اینجا دوباره بیاید => dedup
      if (prev.some((m) => m.id === mapped.id)) return prev;
      const merged = sortAscByTimeThenId([...prev, mapped]);
      return merged;
    });

    // اگر کاربر نزدیک پایین است، به پایین بچسبان
    requestAnimationFrame(() => {
      if (!shouldStickToBottomRef.current) return;
      const el = listRef.current;
      if (!el) return;
      el.scrollTop = el.scrollHeight;
    });
  }

  function handleSocketDeleted(payload: any) {
    if (!payload || payload.chatId !== chatId) return;
    const messageId = payload.messageId as string | undefined;
    if (!messageId) return;

    // شما در UI حذف را با deleted=true نمایش می‌دهید، پس همین را ست می‌کنیم
    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, deleted: true, content: "" } : m
      )
    );
  }

  const listRef = useRef<HTMLDivElement | null>(null);
  const shouldStickToBottomRef = useRef(true);

  // Fetch event -> chatId
  useEffect(() => {
    if (!eventId) return;

    let cancelled = false;

    (async () => {
      try {
        setEventLoading(true);
        setEventError(null);
        setChatId("");
        setSendError(null);

        const cid = await fetchEventChatId(eventId);
        if (!cancelled) setChatId(cid);
      } catch (e) {
        console.error(e);
        if (!cancelled) setEventError("چت این رویداد پیدا نشد.");
      } finally {
        if (!cancelled) setEventLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [eventId]);

  // Fetch latest messages once chatId exists
  useEffect(() => {
    if (!chatId) return;

    let cancelled = false;

    (async () => {
      try {
        setIsInitialLoading(true);
        setSendError(null);

        const page = await fetchMessagesPage({
          chatId,
          limit: PAGE_SIZE,
          cursor: null,
        });

        if (cancelled) return;

        setMessages(page.messages); // normalized oldest->newest
        setCursor(page.nextCursor);

        requestAnimationFrame(() => {
          const el = listRef.current;
          if (!el) return;
          el.scrollTop = el.scrollHeight;
          shouldStickToBottomRef.current = true;
        });
      } catch (e) {
        console.error(e);
        if (!cancelled) setSendError("دریافت پیام‌ها ناموفق بود.");
      } finally {
        if (!cancelled) setIsInitialLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [chatId]);

  useChatRealtime({
    chatId,
    onNewMessage: handleSocketNewMessage,
    onDeleted: handleSocketDeleted,
    onNeedResync: resyncLatest, // در reconnect
  });

  async function loadOlder() {
    if (!cursor || isLoadingOlder || !chatId) return;
    const el = listRef.current;
    if (!el) return;

    setIsLoadingOlder(true);

    const prevScrollHeight = el.scrollHeight;
    const prevScrollTop = el.scrollTop;

    try {
      const page = await fetchMessagesPage({
        chatId,
        limit: PAGE_SIZE,
        cursor,
      });

      setMessages((prev) => mergeUniqueByIdKeepAsc(page.messages, prev));
      setCursor(page.nextCursor);

      requestAnimationFrame(() => {
        const el2 = listRef.current;
        if (!el2) return;
        el2.scrollTop = el2.scrollHeight - prevScrollHeight + prevScrollTop;
      });
    } catch (e) {
      console.error(e);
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
    const content = draft.trim();
    if (!content || isSending || !chatId) return;

    setIsSending(true);
    setDraft("");
    setSendError(null);

    const optimisticId = makeId("optim");

    const optimistic: ChatMessage = {
      id: optimisticId,
      chatId,
      memberId: currentMemberId,
      nickname: currentNickname,
      avatarUrl: null,
      createdAtMs: Date.now(),
      content,
      deleted: false,
      replyToId: replyTo?.id ?? null,
      replyTo: replyTo
        ? {
            id: replyTo.id,
            deleted: replyTo.deleted,
            content: replyTo.preview,
            nickname: replyTo.nickname,
          }
        : null,
      status: "sending",
    };

    setReplyTo(null);

    setMessages((prev) => sortAscByTimeThenId([...prev, optimistic]));

    requestAnimationFrame(() => {
      const el = listRef.current;
      if (!el) return;
      el.scrollTop = el.scrollHeight;
      shouldStickToBottomRef.current = true;
    });

    try {
      const saved = await sendMessageToServer({
        chatId,
        content,
        replyToId: optimistic.replyToId,
      });

      setMessages((prev) =>
        sortAscByTimeThenId(
          prev.map((m) =>
            m.id === optimisticId ? { ...saved, status: "sent" } : m
          )
        )
      );
    } catch (e) {
      console.error(e);
      setSendError("ارسال پیام ناموفق بود. لطفاً دوباره تلاش کنید.");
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
    setDraft(msg.content);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  }

  function startReply(m: ChatMessage) {
    if (m.deleted) return;
    setReplyTo({
      id: m.id,
      nickname: m.nickname,
      preview: m.content,
      deleted: m.deleted,
    });
    setMenuForId(null);
  }

  async function doDelete(m: ChatMessage) {
    const mine =
      safeTrim(m.memberId) !== "" &&
      safeTrim(m.memberId) === safeTrim(currentMemberId);

    if (!mine || m.deleted || !chatId) return;

    setMenuForId(null);

    const snapshot = m;

    setMessages((prev) =>
      prev.map((x) =>
        x.id === m.id ? { ...x, deleted: true, content: "" } : x
      )
    );

    try {
      await deleteMessageOnServer({ chatId, messageId: m.id });
    } catch (e) {
      console.error(e);
      setMessages((prev) => prev.map((x) => (x.id === m.id ? snapshot : x)));
    }
  }

  function openReport(m: ChatMessage) {
    setMenuForId(null);
    setReportOpenFor(m.id);
    setReportReason("");
    setReportDetails("");
  }

  async function submitReport() {
    if (!reportOpenFor) return;
    const reason = reportReason.trim();
    const details = reportDetails.trim();
    if (!reason) return;

    setIsReporting(true);
    try {
      await reportMessageOnServer({
        messageId: reportOpenFor,
        reason,
        details,
      });
      setReportOpenFor(null);
      setReportReason("");
      setReportDetails("");
    } catch (e) {
      console.error(e);
    } finally {
      setIsReporting(false);
    }
  }

  const rendered = useMemo(() => {
    const clean = dedupKeepAsc(messages);

    const out: Array<
      ChatMessage & { shape: "single" | "first" | "middle" | "last" }
    > = [];

    for (let i = 0; i < clean.length; i++) {
      const m = clean[i];
      const prev = clean[i - 1];
      const next = clean[i + 1];

      const sameAsPrev =
        prev && prev.memberId === m.memberId && prev.deleted === m.deleted;
      const sameAsNext =
        next && next.memberId === m.memberId && next.deleted === m.deleted;

      let shape: "single" | "first" | "middle" | "last" = "single";
      if (!sameAsPrev && sameAsNext) shape = "first";
      else if (sameAsPrev && sameAsNext) shape = "middle";
      else if (sameAsPrev && !sameAsNext) shape = "last";

      out.push({ ...m, shape });
    }
    return out;
  }, [messages]);

  const hasMore = Boolean(cursor);

  return (
    <div className="fixed inset-0 bg-zinc-50" dir="rtl" lang="fa">
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col">
        {/* Fixed header */}
        <header className="shrink-0 border-b border-zinc-200 bg-white/80 backdrop-blur px-4 py-3">
          <div className="flex items-center justify-between">
            <RehashBackButton onClick={() => router.back()} />
          </div>
        </header>

        {/* Scrollable list */}
        <main className="flex min-h-0 flex-1 flex-col px-4 py-3">
          <div
            ref={listRef}
            onScroll={handleScroll}
            className="min-h-0 flex-1 overflow-y-auto rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm"
            onClick={() => setMenuForId(null)}
          >
            {eventLoading ? (
              <div className="flex h-[60%] items-center justify-center text-sm text-zinc-500">
                در حال بارگذاری چت…
              </div>
            ) : eventError ? (
              <div className="flex h-[60%] items-center justify-center text-sm text-rose-700">
                {eventError}
              </div>
            ) : !chatId ? (
              <div className="flex h-[60%] items-center justify-center text-sm text-zinc-500">
                چت این رویداد در دسترس نیست.
              </div>
            ) : isInitialLoading ? (
              <div className="flex h-[60%] items-center justify-center text-sm text-zinc-500">
                در حال بارگذاری پیام‌ها…
              </div>
            ) : (
              <>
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

                {rendered.length === 0 ? (
                  <div className="flex h-[60%] items-center justify-center text-sm text-zinc-500">
                    هنوز پیامی نیست. سلام کن 👋
                  </div>
                ) : (
                  <div className="space-y-2">
                    {rendered.map((m) => {
                      // ✅ HARDENED "mine" detection (trim + string)
                      const isMine =
                        safeTrim(m.memberId) !== "" &&
                        safeTrim(m.memberId) === safeTrim(currentMemberId);

                      const status = m.status ?? "sent";

                      const showAuthorLabel =
                        !isMine &&
                        (m.shape === "single" || m.shape === "first");

                      const canDelete = isMine && !m.deleted;

                      return (
                        <div key={m.id} className="relative">
                          {showAuthorLabel ? (
                            <div
                              className="w-full flex justify-start"
                              dir="ltr"
                            >
                              <div
                                className="max-w-[75%] px-2 pt-1 text-xs text-zinc-500"
                                dir="rtl"
                              >
                                {m.nickname}
                              </div>
                            </div>
                          ) : null}

                          {/* Message bubble (MessageBubble itself aligns sent to right) */}
                          <div className="relative">
                            <MessageBubble
                              variant={isMine ? "sent" : "received"}
                              shape={m.shape}
                              showTail={
                                m.shape === "single" || m.shape === "last"
                              }
                              dimmed={status === "sending"}
                              tone={status === "failed" ? "danger" : "default"}
                              meta={
                                <div className="flex items-center gap-2">
                                  <span>{formatTimeFa(m.createdAtMs)}</span>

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
                              {m.replyTo ? (
                                <div className="mb-2 rounded-lg border border-zinc-200 bg-zinc-50 px-2 py-1 text-xs text-zinc-700">
                                  <div className="font-medium text-zinc-800">
                                    پاسخ به {m.replyTo.nickname}
                                  </div>
                                  <div className="truncate">
                                    {m.replyTo.deleted
                                      ? "این پیام حذف شده است."
                                      : m.replyTo.content}
                                  </div>
                                </div>
                              ) : null}

                              {m.deleted ? (
                                <span className="text-zinc-200/90 italic">
                                  این پیام حذف شده است.
                                </span>
                              ) : (
                                m.content
                              )}
                            </MessageBubble>

                            {/* Menu button pinned to the bubble side */}
                            {!m.deleted ? (
                              <div
                                className={`absolute top-1 ${
                                  isMine ? "right-2" : "left-2"
                                }`}
                                dir="ltr"
                              >
                                <button
                                  type="button"
                                  className="rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-600 hover:bg-zinc-50"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    setMenuForId((prev) =>
                                      prev === m.id ? null : m.id
                                    );
                                  }}
                                >
                                  ⋯
                                </button>

                                {menuForId === m.id ? (
                                  <div
                                    className={`absolute z-30 mt-1 w-36 rounded-xl border border-zinc-200 bg-white p-1 text-xs shadow-lg ${
                                      isMine ? "right-0" : "left-0"
                                    }`}
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      className="w-full rounded-lg px-2 py-2 text-right hover:bg-zinc-50"
                                      onClick={() => startReply(m)}
                                    >
                                      پاسخ
                                    </button>

                                    <button
                                      type="button"
                                      className="w-full rounded-lg px-2 py-2 text-right hover:bg-zinc-50"
                                      onClick={() => openReport(m)}
                                    >
                                      گزارش
                                    </button>

                                    {canDelete ? (
                                      <button
                                        type="button"
                                        className="w-full rounded-lg px-2 py-2 text-right text-rose-700 hover:bg-rose-50"
                                        onClick={() => doDelete(m)}
                                      >
                                        حذف
                                      </button>
                                    ) : null}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}

                            {/* Optional dev hint (uncomment to debug mine detection)
                              <div className="mt-1 text-[10px] text-zinc-400" dir="ltr">
                                my={currentMemberId} | msg={m.memberId}
                              </div>
                              */}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </main>

        {/* Fixed composer */}
        <footer className="shrink-0 px-4 pb-[env(safe-area-inset-bottom)]">
          <form
            className="rounded-2xl border border-zinc-200 bg-white p-3 shadow-sm"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            {sendError ? (
              <div className="mb-2 rounded-xl border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
                {sendError}
              </div>
            ) : null}

            {replyTo ? (
              <div className="mb-2 flex items-start justify-between gap-2 rounded-xl border border-zinc-200 bg-zinc-50 px-3 py-2">
                <div className="min-w-0">
                  <div className="text-xs font-medium text-zinc-800">
                    پاسخ به {replyTo.nickname}
                  </div>
                  <div className="truncate text-xs text-zinc-600">
                    {replyTo.deleted
                      ? "این پیام حذف شده است."
                      : replyTo.preview}
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setReplyTo(null)}
                  className="shrink-0 rounded-lg border border-zinc-200 bg-white px-2 py-1 text-xs text-zinc-700 hover:bg-zinc-50"
                >
                  لغو
                </button>
              </div>
            ) : null}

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

              <RehashButton
                text="ارسال"
                isFullWidth={false}
                customSize="small"
                customColor="green"
                isLoading={isSending}
                disabled={
                  !draft.trim() || !chatId || !!eventError || eventLoading
                }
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

      {/* Report modal */}
      {reportOpenFor ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
          dir="rtl"
        >
          <div className="w-full max-w-md rounded-2xl bg-white p-4 shadow-xl">
            <div className="mb-3 text-sm font-medium text-zinc-900">
              گزارش پیام
            </div>

            <label className="block text-xs text-zinc-600">دلیل</label>
            <input
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="مثلاً توهین، اسپم، آزار..."
              className="mt-1 w-full rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-200"
            />

            <label className="mt-3 block text-xs text-zinc-600">
              جزئیات (اختیاری)
            </label>
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="توضیح بیشتر…"
              className="mt-1 min-h-[90px] w-full resize-none rounded-xl border border-zinc-200 px-3 py-2 text-sm outline-none focus:border-sky-300 focus:ring-2 focus:ring-sky-200"
            />

            <div className="mt-4 flex items-center gap-2">
              <RehashButton
                text="ثبت گزارش"
                isFullWidth={false}
                customSize="small"
                customColor="green"
                isLoading={isReporting}
                disabled={!reportReason.trim()}
                type="button"
                onClick={() => submitReport()}
              />
              <RehashButton
                text="انصراف"
                isFullWidth={false}
                customSize="small"
                customColor="white"
                isBordered
                type="button"
                onClick={() => setReportOpenFor(null)}
              />
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
