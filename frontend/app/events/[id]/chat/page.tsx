// app/events/[id]/chat/page.tsx
"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { Spinner } from "@heroui/react";
import {
  MessageCircle,
  MoreHorizontal,
  Send,
  X,
  Info,
  Clock,
  CheckCheck,
  AlertCircle,
  CalendarOff,
} from "lucide-react";
import { apiFetch } from "@/lib/api";
import { useChatRealtime } from "@/hooks/useChatRealtime";
import RehashButton from "@/components/ui/buttons/RehashButton";
import RehashAppBar from "@/components/ui/navigation/RehashAppBar";
import EmptyState from "@/components/ui/feedback/EmptyState";

// ✅ make sure this is the SAME MessageBubble you edited (green + alignment rules)
import { MessageBubble } from "@/components/ui/chat/MessageBubble";

/**
 * Backend endpoints:
 * - GET    /chat/{chatId}/messages
 * - POST   /chat/{chatId}/messages
 * - DELETE /chat/{chatId}/messages/{messageId}
 * - POST   /chat/messages/{messageId}/report
 *
 * Pagination:
 * GET /chat/{chatId}/messages?limit=30&cursor=<nextCursor>
 */

type EventDetailsApiMinimal = {
  id: string;
  chatId: string;
  isHost?: boolean;
  name?: string;
  /** computed lifecycle: NOT_STARTED | TAKING_PLACE | ENDED */
  state?: "NOT_STARTED" | "TAKING_PLACE" | "ENDED";
  hasEnded?: boolean;
};

type ApiSender = {
  profileId: string;
  nickname: string;
  avatarUrl: string | null;
};

type ApiMessage = {
  id: string;
  memberId: string;
  isMine: boolean;
  content: string;
  createdAt: string; // "YYYY-MM-DD HH:mm:ss"
  replyToId: string | null;
  deleted: boolean;

  sender?: ApiSender;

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

type ChatSender = {
  profileId: string;
  nickname: string;
  avatarUrl: string | null;
};

type ChatMessage = {
  id: string;
  chatId: string;

  memberId: string;
  isMine: boolean;

  content: string;
  deleted: boolean;

  createdAt: string; // backend string
  createdAtMs: number; // deterministic parse
  optimisticCreatedAtMs?: number; // for optimistic only

  replyToId: string | null;
  replyTo: null | {
    id: string;
    deleted: boolean;
    content: string;
    nickname: string;
  };

  sender: ChatSender;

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

// dropdown sizing
const MENU_HEIGHT_PX = 120;
const MENU_MARGIN_PX = 8;

// avatar sizing/spacing
const AVATAR_SIZE = 32; // px
const AVATAR_GUTTER = 10; // px outside bubble
const SIDE_PADDING = AVATAR_SIZE + AVATAR_GUTTER + 8;

const FALLBACK_AVATAR = "https://i.ibb.co/pSJGX2H/person.png";

// ✅ used for DOM ids
function domIdForMessage(messageId: string) {
  return `msg_${messageId}`;
}

function makeId(prefix = "m") {
  return `${prefix}_${Math.random().toString(16).slice(2)}_${Date.now()}`;
}

/**
 * Deterministic parsing for "YYYY-MM-DD HH:mm:ss"
 * Treat backend time as UTC (no timezone in string) to avoid browser drift.
 * If your backend is NOT UTC, adjust accordingly.
 */
function parseBackendDateToUtcMs(s: string): number {
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2}):(\d{2})$/.exec(
    (s || "").trim()
  );
  if (!m) return NaN;

  const year = Number(m[1]);
  const month = Number(m[2]) - 1;
  const day = Number(m[3]);
  const hour = Number(m[4]);
  const minute = Number(m[5]);
  const second = Number(m[6]);

  const ms = Date.UTC(year, month, day, hour, minute, second);
  return Number.isFinite(ms) ? ms : NaN;
}

function formatTimeFaFromMs(ms: number) {
  const d = new Date(ms);
  return d.toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" });
}

function sortAscByTimeThenId(list: ChatMessage[]) {
  return [...list].sort((a, b) => {
    const aMs = Number.isFinite(a.createdAtMs)
      ? a.createdAtMs
      : a.optimisticCreatedAtMs ?? 0;
    const bMs = Number.isFinite(b.createdAtMs)
      ? b.createdAtMs
      : b.optimisticCreatedAtMs ?? 0;

    const dt = aMs - bMs;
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

function normalizeSender(sender?: ApiSender): ChatSender {
  return {
    profileId: sender?.profileId ?? "",
    nickname: sender?.nickname ?? "کاربر",
    avatarUrl: sender?.avatarUrl ?? null,
  };
}

function mapApiMessage(chatId: string, m: ApiMessage): ChatMessage {
  const ms = parseBackendDateToUtcMs(m.createdAt);
  return {
    id: m.id,
    chatId,

    memberId: m.memberId,
    isMine: Boolean(m.isMine),

    content: m.content,
    deleted: m.deleted,

    createdAt: m.createdAt,
    createdAtMs: Number.isFinite(ms) ? ms : Date.now(),

    replyToId: m.replyToId,
    replyTo: m.replyTo ?? null,

    sender: normalizeSender(m.sender),

    status: "sent",
  };
}

/** ---------------------------
 * Backend handlers
 * -------------------------- */

async function fetchEventDetails(
  eventId: string
): Promise<EventDetailsApiMinimal> {
  const res = await apiFetch(`/events/${eventId}`);
  if (!res.ok) {
    const t = await res.text().catch(() => "");
    console.error("GET /events/{id} failed:", res.status, t);
    throw new Error(`Event fetch failed: ${res.status} ${t}`);
  }
  const data = (await res.json()) as EventDetailsApiMinimal;
  if (!data?.chatId) throw new Error("Missing chatId on event");
  return data;
}

async function fetchMessagesPage(args: {
  chatId: string;
  limit: number; // must be 30
  cursor: string | null; // nextCursor from previous page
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

  const normalized = sortAscByTimeThenId(
    (data.messages ?? []).map((m) => mapApiMessage(chatId, m))
  );

  return { messages: normalized, nextCursor: data.nextCursor ?? null };
}

async function sendMessageToServer(args: {
  chatId: string;
  content: string;
  replyToId: string | null;
}): Promise<ChatMessage> {
  const { chatId, content, replyToId } = args;

  const body: any = { content, isMine: true };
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
  return { ...mapApiMessage(chatId, data.message), isMine: true };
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

/** ---------------------------
 * Page
 * -------------------------- */

export default function EventChatPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();

  const myMessageIdsRef = useRef<Set<string>>(new Set());

  const eventId = String(params?.id ?? "");
  const [currentMemberId] = useState<string>(""); // kept only for potential future use

  const [chatId, setChatId] = useState<string>("");
  const [isHost, setIsHost] = useState<boolean>(false);
  const [eventName, setEventName] = useState<string>("");
  // once the event has ended, sending is locked but history stays readable
  const [isEnded, setIsEnded] = useState<boolean>(false);
  const [eventLoading, setEventLoading] = useState(true);
  const [eventError, setEventError] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const messagesRef = useRef<ChatMessage[]>([]);
  useEffect(() => {
    messagesRef.current = messages;
  }, [messages]);

  const [draft, setDraft] = useState("");
  const [isSending, setIsSending] = useState(false);

  const [isInitialLoading, setIsInitialLoading] = useState(false);
  const [isLoadingOlder, setIsLoadingOlder] = useState(false);

  // ✅ IMPORTANT: store backend nextCursor here
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const nextCursorRef = useRef<string | null>(null);
  useEffect(() => {
    nextCursorRef.current = nextCursor;
  }, [nextCursor]);

  const [replyTo, setReplyTo] = useState<ReplyTarget | null>(null);
  const [menuForId, setMenuForId] = useState<string | null>(null);
  const [menuOpenUpForId, setMenuOpenUpForId] = useState<string | null>(null);

  const [reportOpenFor, setReportOpenFor] = useState<string | null>(null);
  const [reportReason, setReportReason] = useState("");
  const [reportDetails, setReportDetails] = useState("");
  const [isReporting, setIsReporting] = useState(false);

  const [sendError, setSendError] = useState<string | null>(null);

  const listRef = useRef<HTMLDivElement | null>(null);
  const shouldStickToBottomRef = useRef(true);

  // ✅ highlight flashed message (Telegram-ish)
  const [flashMessageId, setFlashMessageId] = useState<string | null>(null);
  const flashTimerRef = useRef<number | null>(null);

  function flashMessage(messageId: string) {
    setFlashMessageId(messageId);
    if (flashTimerRef.current) window.clearTimeout(flashTimerRef.current);
    flashTimerRef.current = window.setTimeout(() => {
      setFlashMessageId(null);
      flashTimerRef.current = null;
    }, 1800);
  }

  function tryScrollToMessage(messageId: string): boolean {
    const el = document.getElementById(domIdForMessage(messageId));
    if (!el) return false;
    el.scrollIntoView({ behavior: "smooth", block: "center" });
    flashMessage(messageId);
    return true;
  }

  // ✅ If reply target isn't loaded, keep fetching older pages until found (or exhausted)
  async function jumpToMessage(messageId: string) {
    // Close any menu for cleanliness
    setMenuForId(null);
    setMenuOpenUpForId(null);

    // 1) If already in DOM, done.
    if (tryScrollToMessage(messageId)) return;

    // 2) If not in current data, fetch older pages progressively.
    if (!chatId) return;

    // prevent double fetch loop
    if (isLoadingOlder) return;

    let cursor = nextCursorRef.current;

    // If we already loaded everything, can't find it.
    if (!cursor) return;

    setIsLoadingOlder(true);

    try {
      // safety cap (avoid infinite loops)
      for (let i = 0; i < 25; i++) {
        const page = await fetchMessagesPage({
          chatId,
          limit: PAGE_SIZE,
          cursor,
        });

        // prepend older
        setMessages((prev) => mergeUniqueByIdKeepAsc(page.messages, prev));
        cursor = page.nextCursor ?? null;
        setNextCursor(cursor);

        // Wait a tick for React to paint, then try scrolling
        await new Promise((r) => requestAnimationFrame(() => r(null)));

        if (tryScrollToMessage(messageId)) return;

        if (!cursor) break;
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoadingOlder(false);
    }
  }

  async function resyncLatest() {
    if (!chatId) return;
    try {
      const page = await fetchMessagesPage({
        chatId,
        limit: PAGE_SIZE,
        cursor: null,
      });
      setMessages(page.messages);
      setNextCursor(page.nextCursor);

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
    if (!payload || payload.chatId !== chatId) return;

    const apiMsg = payload.message as ApiMessage | undefined;
    if (!apiMsg?.id) return;

    const mapped0 = mapApiMessage(chatId, apiMsg);

    const mapped: ChatMessage = myMessageIdsRef.current.has(mapped0.id)
      ? { ...mapped0, isMine: true }
      : mapped0;

    setMessages((prev) => {
      const existing = prev.find((m) => m.id === mapped.id);

      if (existing) {
        return sortAscByTimeThenId(
          prev.map((m) =>
            m.id === mapped.id
              ? {
                  ...existing,
                  ...mapped,
                  sender: normalizeSender(mapped.sender),
                  isMine: existing.isMine || mapped.isMine,
                  status:
                    existing.status === "sending" ? "sent" : existing.status,
                }
              : m
          )
        );
      }

      return sortAscByTimeThenId([...prev, mapped]);
    });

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

    setMessages((prev) =>
      prev.map((m) =>
        m.id === messageId ? { ...m, deleted: true, content: "" } : m
      )
    );
  }

  // Fetch event -> chatId (+ isHost)
  useEffect(() => {
    if (!eventId) return;

    let cancelled = false;

    (async () => {
      try {
        setEventLoading(true);
        setEventError(null);
        setChatId("");
        setSendError(null);

        const ev = await fetchEventDetails(eventId);
        if (cancelled) return;

        setChatId(ev.chatId);
        setIsHost(Boolean(ev.isHost));
        setEventName(ev.name ?? "");
        setIsEnded(ev.state === "ENDED" || Boolean(ev.hasEnded));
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

        setMessages(page.messages);
        setNextCursor(page.nextCursor);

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
    onNeedResync: resyncLatest,
  });

  // Fetch older messages using nextCursor
  async function loadOlder() {
    if (!nextCursor || isLoadingOlder || !chatId) return;

    const el = listRef.current;
    if (!el) return;

    setIsLoadingOlder(true);

    const prevScrollHeight = el.scrollHeight;
    const prevScrollTop = el.scrollTop;

    try {
      const page = await fetchMessagesPage({
        chatId,
        limit: PAGE_SIZE,
        cursor: nextCursor,
      });

      setMessages((prev) => mergeUniqueByIdKeepAsc(page.messages, prev));
      setNextCursor(page.nextCursor);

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

  function toggleMenu(e: React.MouseEvent, messageId: string) {
    e.stopPropagation();

    const next = menuForId === messageId ? null : messageId;
    setMenuForId(next);

    if (!next) {
      setMenuOpenUpForId(null);
      return;
    }

    const btn = e.currentTarget as HTMLElement;
    const list = listRef.current;
    if (!list) {
      setMenuOpenUpForId(messageId);
      return;
    }

    const btnRect = btn.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();

    const spaceBelow = listRect.bottom - btnRect.bottom;
    const shouldOpenUp = spaceBelow < MENU_HEIGHT_PX + MENU_MARGIN_PX;

    setMenuOpenUpForId(shouldOpenUp ? messageId : null);
  }

  async function sendMessage() {
    const content = draft.trim();
    if (!content || isSending || !chatId || isEnded) return;

    setIsSending(true);
    setDraft("");
    setSendError(null);

    const optimisticId = makeId("optim");
    const nowMs = Date.now();

    const optimistic: ChatMessage = {
      id: optimisticId,
      chatId,
      memberId: currentMemberId,
      isMine: true,

      content,
      deleted: false,

      createdAt: "",
      createdAtMs: NaN,
      optimisticCreatedAtMs: nowMs,

      replyToId: replyTo?.id ?? null,
      replyTo: replyTo
        ? {
            id: replyTo.id,
            deleted: replyTo.deleted,
            content: replyTo.preview,
            nickname: replyTo.nickname,
          }
        : null,

      sender: { profileId: "", nickname: "شما", avatarUrl: null },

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

      myMessageIdsRef.current.add(saved.id);

      setMessages((prev) =>
        sortAscByTimeThenId(
          prev.map((m) =>
            m.id === optimisticId
              ? { ...saved, isMine: true, status: "sent" }
              : m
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
      nickname: m.sender.nickname,
      preview: m.content,
      deleted: m.deleted,
    });
    setMenuForId(null);
    setMenuOpenUpForId(null);
  }

  async function doDelete(m: ChatMessage) {
    const canDelete = (m.isMine || isHost) && !m.deleted;
    if (!canDelete || !chatId) return;

    setMenuForId(null);
    setMenuOpenUpForId(null);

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
    setMenuOpenUpForId(null);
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
        prev &&
        prev.memberId === m.memberId &&
        prev.deleted === m.deleted &&
        prev.isMine === m.isMine;

      const sameAsNext =
        next &&
        next.memberId === m.memberId &&
        next.deleted === m.deleted &&
        next.isMine === m.isMine;

      let shape: "single" | "first" | "middle" | "last" = "single";
      if (!sameAsPrev && sameAsNext) shape = "first";
      else if (sameAsPrev && sameAsNext) shape = "middle";
      else if (sameAsPrev && !sameAsNext) shape = "last";

      out.push({ ...m, shape });
    }

    return out;
  }, [messages]);

  const hasMore = Boolean(nextCursor);

  return (
    <div
      className="fixed inset-x-0 top-0 bg-canvas md:pr-60"
      style={{ bottom: "var(--nav-h)" }}
      dir="rtl"
      lang="fa"
    >
      <div className="mx-auto flex h-full w-full max-w-3xl flex-col">
        {/* Fixed header */}
        <RehashAppBar
          variant="surface"
          className="shrink-0"
          onBack={() => router.back()}
          title={eventName || "گفتگو"}
          subtitle="گفتگوی رویداد"
          right={
            <Link
              href={`/events/${eventId}`}
              aria-label="جزئیات رویداد"
              className="inline-flex h-11 w-11 items-center justify-center rounded-full border border-line bg-surface text-content shadow-elev-1 transition hover:bg-content/5"
            >
              <Info className="h-5 w-5" />
            </Link>
          }
        />

        {/* Scrollable list */}
        <main className="flex min-h-0 flex-1 flex-col px-4 py-3">
          <div
            ref={listRef}
            onScroll={handleScroll}
            className="min-h-0 flex-1 overflow-y-auto"
            style={{
              paddingTop: 12,
              paddingBottom: 12,
              paddingLeft: SIDE_PADDING,
              paddingRight: SIDE_PADDING,
            }}
            onClick={() => {
              setMenuForId(null);
              setMenuOpenUpForId(null);
            }}
          >
            {eventLoading ? (
              <div className="flex h-[60%] flex-col items-center justify-center gap-3 text-sm text-content-muted">
                <Spinner className="text-gold-500" size="lg" />
                در حال بارگذاری چت…
              </div>
            ) : eventError ? (
              <div className="flex h-[60%] items-center justify-center text-sm text-danger">
                {eventError}
              </div>
            ) : !chatId ? (
              <div className="flex h-[60%] items-center justify-center text-sm text-content-muted">
                چت این رویداد در دسترس نیست.
              </div>
            ) : isInitialLoading ? (
              <div className="flex h-[60%] flex-col items-center justify-center gap-3 text-sm text-content-muted">
                <Spinner className="text-gold-500" size="lg" />
                در حال بارگذاری پیام‌ها…
              </div>
            ) : (
              <>
                {hasMore ? (
                  <div className="flex items-center justify-center py-2 text-xs text-content-muted">
                    {isLoadingOlder
                      ? "در حال بارگذاری پیام‌های قبلی…"
                      : "برای بارگذاری بیشتر به بالا بروید"}
                  </div>
                ) : (
                  <div className="flex items-center justify-center py-2 text-xs text-content-muted">
                    ابتدای گفتگو
                  </div>
                )}

                {rendered.length === 0 ? (
                  <div className="flex h-[60%] items-center justify-center">
                    <EmptyState
                      icon={<MessageCircle className="h-7 w-7" />}
                      title="هنوز پیامی نیست"
                      description="اولین نفری باش که پیام می‌فرستد."
                    />
                  </div>
                ) : (
                  <div className="space-y-2 px-3">
                    {rendered.map((m) => {
                      const isMine = Boolean(m.isMine);
                      const status = m.status ?? "sent";

                      const timeMs = Number.isFinite(m.createdAtMs)
                        ? m.createdAtMs
                        : m.optimisticCreatedAtMs ?? Date.now();

                      const canDelete = (isMine || isHost) && !m.deleted;
                      const openUp = menuOpenUpForId === m.id;

                      const sender = m.sender ?? normalizeSender(undefined);
                      // Public profile route is keyed by EventMember id, not the
                      // sender's Profile id — the message already carries memberId.
                      const profileHref = m.memberId
                        ? `/profile/${m.memberId}`
                        : "#";

                      const isFlashed = flashMessageId === m.id;

                      return (
                        <div
                          key={m.id}
                          className="relative"
                          id={domIdForMessage(m.id)} // ✅ anchor id
                        >
                          {/* Avatar + nickname */}
                          {!m.deleted ? (
                            <div
                              className={`absolute bottom-1 ${
                                isMine ? "-right-[48px]" : "-left-[48px]"
                              }`}
                              style={{ width: 46 }}
                              dir="ltr"
                            >
                              <div className="flex flex-col items-center gap-1">
                                <Link
                                  href={profileHref}
                                  className="block"
                                  aria-label={`Open ${sender.nickname} profile`}
                                >
                                  {/* eslint-disable-next-line @next/next/no-img-element */}
                                  <img
                                    src={sender.avatarUrl || FALLBACK_AVATAR}
                                    alt={sender.nickname}
                                    width={AVATAR_SIZE}
                                    height={AVATAR_SIZE}
                                    className="h-8 w-8 rounded-full border border-line object-cover"
                                  />
                                </Link>

                                <div
                                  className="max-w-[70px] truncate text-[10px] text-content-muted"
                                  dir="rtl"
                                  title={sender.nickname}
                                >
                                  {sender.nickname}
                                </div>
                              </div>
                            </div>
                          ) : null}

                          <div className="relative">
                            {!m.deleted && (
                              <MessageBubble
                                variant={isMine ? "sent" : "received"}
                                shape={m.shape}
                                showTail={
                                  m.shape === "single" || m.shape === "last"
                                }
                                dimmed={status === "sending"}
                                tone={
                                  status === "failed" ? "danger" : "default"
                                }
                                className={
                                  "pb-9 " +
                                  (isFlashed
                                    ? "ring-2 ring-gold-400/60 shadow-[0_0_0_6px_rgba(212,175,55,0.12)]"
                                    : "")
                                }
                                meta={
                                  <div className="flex items-center gap-1.5">
                                    <span>{formatTimeFaFromMs(timeMs)}</span>

                                    {isMine ? (
                                      status === "sending" ? (
                                        <Clock
                                          className="h-3 w-3 opacity-60"
                                          aria-label="در حال ارسال"
                                        />
                                      ) : status === "failed" ? (
                                        <AlertCircle
                                          className="h-3 w-3 text-danger"
                                          aria-label="ناموفق"
                                        />
                                      ) : (
                                        <CheckCheck
                                          className="h-3.5 w-3.5 opacity-70"
                                          aria-label="ارسال شد"
                                        />
                                      )
                                    ) : null}

                                    {isMine && status === "failed" ? (
                                      <button
                                        type="button"
                                        onClick={() => retryFailed(m.id)}
                                        className="rounded-md border border-danger/30 bg-danger/10 px-2 py-0.5 text-[11px] font-semibold text-danger hover:bg-danger/20"
                                      >
                                        تلاش دوباره
                                      </button>
                                    ) : null}
                                  </div>
                                }
                              >
                                {/* ✅ clickable reply preview -> jump */}
                                {m.replyTo ? (
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      jumpToMessage(m.replyTo!.id);
                                    }}
                                    className="mb-2 block w-full rounded-lg border border-current/20 bg-current/5 px-2 py-1 text-start text-xs hover:bg-current/10"
                                  >
                                    <div className="font-semibold opacity-90">
                                      پاسخ به {m.replyTo.nickname}
                                    </div>
                                    <div className="truncate opacity-80">
                                      {m.replyTo.deleted
                                        ? "این پیام حذف شده است."
                                        : m.replyTo.content}
                                    </div>
                                  </button>
                                ) : null}

                                {m.deleted ? (
                                  <span className="italic opacity-70">
                                    این پیام حذف شده است.
                                  </span>
                                ) : (
                                  m.content
                                )}
                              </MessageBubble>
                            )}

                            {/* ⋯ button + dropdown */}
                            {!m.deleted ? (
                              <div
                                className={`absolute bottom-2 ${
                                  isMine ? "right-3" : "left-3"
                                }`}
                                dir="ltr"
                              >
                                <button
                                  type="button"
                                  aria-label="گزینه‌های پیام"
                                  className={
                                    "flex h-7 w-7 items-center justify-center rounded-lg text-xs shadow-sm " +
                                    (isMine
                                      ? "border border-current/25 bg-current/10 text-on-accent hover:bg-current/20"
                                      : "border border-line bg-surface text-content-muted hover:bg-content/5")
                                  }
                                  onClick={(e) => toggleMenu(e, m.id)}
                                >
                                  <MoreHorizontal className="h-4 w-4" />
                                </button>

                                {menuForId === m.id ? (
                                  <div
                                    className={
                                      "absolute z-30 w-36 rounded-xl border border-line bg-elevated p-1 text-xs text-content shadow-lg " +
                                      (isMine ? "right-0 " : "left-0 ") +
                                      (openUp
                                        ? "bottom-full mb-1"
                                        : "top-full mt-1")
                                    }
                                    onClick={(e) => e.stopPropagation()}
                                  >
                                    <button
                                      type="button"
                                      className="w-full rounded-lg px-2 py-2 text-right hover:bg-content/5"
                                      onClick={() => startReply(m)}
                                    >
                                      پاسخ
                                    </button>

                                    <button
                                      type="button"
                                      className="w-full rounded-lg px-2 py-2 text-right hover:bg-content/5"
                                      onClick={() => openReport(m)}
                                    >
                                      گزارش
                                    </button>

                                    {canDelete ? (
                                      <button
                                        type="button"
                                        className="w-full rounded-lg px-2 py-2 text-right font-semibold text-danger hover:bg-danger/10"
                                        onClick={() => doDelete(m)}
                                      >
                                        حذف
                                      </button>
                                    ) : null}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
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
        <footer className="shrink-0 px-3 pb-[calc(env(safe-area-inset-bottom)+10px)] pt-1">
          {isEnded ? (
            <div className="flex items-center justify-center gap-2 rounded-[var(--radius-xl)] border border-line bg-elevated/95 px-4 py-3.5 text-caption font-medium text-content-muted shadow-elev-3 backdrop-blur">
              <CalendarOff className="h-4 w-4 shrink-0" />
              این رویداد پایان یافته و امکان ارسال پیام نیست. گفتگو فقط قابل مشاهده است.
            </div>
          ) : (
          <form
            className="rounded-[var(--radius-xl)] border border-line bg-elevated/95 p-2.5 shadow-elev-3 backdrop-blur"
            onSubmit={(e) => {
              e.preventDefault();
              sendMessage();
            }}
          >
            {sendError ? (
              <div className="mb-2 rounded-xl border border-danger/30 bg-danger/10 px-3 py-2 text-xs text-danger">
                {sendError}
              </div>
            ) : null}

            {replyTo ? (
              <div className="mb-2 flex items-start justify-between gap-2 rounded-[var(--radius-md)] border-r-2 border-accent bg-haze px-3 py-2">
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-content">
                    پاسخ به {replyTo.nickname}
                  </div>
                  <div className="truncate text-xs text-content-muted">
                    {replyTo.deleted
                      ? "این پیام حذف شده است."
                      : replyTo.preview}
                  </div>
                </div>

                <button
                  type="button"
                  aria-label="لغو پاسخ"
                  onClick={() => setReplyTo(null)}
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-content-muted hover:bg-content/5"
                >
                  <X className="h-4 w-4" />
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
                className="min-h-11 w-full resize-none rounded-[var(--radius-lg)] border border-transparent bg-haze px-4 py-2.5 text-body text-content placeholder:text-content-muted outline-none transition-colors focus:border-accent text-right"
              />

              <button
                type="button"
                aria-label="ارسال پیام"
                onClick={() => sendMessage()}
                disabled={
                  !draft.trim() || !chatId || !!eventError || eventLoading
                }
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent text-on-accent shadow-[0_4px_14px_rgba(255,195,0,0.45)] transition hover:brightness-105 active:scale-95 disabled:opacity-50 disabled:shadow-none"
              >
                {isSending ? (
                  <Spinner size="sm" classNames={{ circle1: "border-b-on-accent", circle2: "border-b-on-accent" }} />
                ) : (
                  <Send className="h-5 w-5 -scale-x-100" />
                )}
              </button>
            </div>

            <div className="mt-2 flex items-center justify-between text-xs text-content-muted">
              <span>{draft.length.toLocaleString("fa-IR")}/۲۰۰۰</span>
            </div>
          </form>
          )}
        </footer>
      </div>

      {/* Report modal */}
      {reportOpenFor ? (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/50 p-4"
          dir="rtl"
        >
          <div className="w-full max-w-md rounded-[var(--radius-xl)] border border-line bg-elevated p-4 shadow-elev-3">
            <div className="mb-3 text-subhead font-bold text-content">
              گزارش پیام
            </div>

            <label className="block text-label font-semibold text-content">دلیل</label>
            <input
              value={reportReason}
              onChange={(e) => setReportReason(e.target.value)}
              placeholder="مثلاً توهین، اسپم، آزار..."
              className="mt-1.5 w-full rounded-[var(--radius-md)] border border-transparent bg-haze px-4 py-2.5 text-body text-content placeholder:text-content-muted outline-none transition-colors focus:border-accent"
            />

            <label className="mt-3 block text-label font-semibold text-content">
              جزئیات (اختیاری)
            </label>
            <textarea
              value={reportDetails}
              onChange={(e) => setReportDetails(e.target.value)}
              placeholder="توضیح بیشتر…"
              className="mt-1.5 min-h-[90px] w-full resize-none rounded-[var(--radius-md)] border border-transparent bg-haze px-4 py-2.5 text-body text-content placeholder:text-content-muted outline-none transition-colors focus:border-accent"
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
