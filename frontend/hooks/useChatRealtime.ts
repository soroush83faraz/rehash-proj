"use client";

import { useEffect } from "react";
import { ensureSocketConnected } from "@/lib/socket";
import { useAuthStore } from "@/store/auth";

type JoinAck = { ok: boolean; error?: string };

export function useChatRealtime(args: {
  chatId: string;
  onNewMessage: (payload: any) => void;
  onDeleted: (payload: any) => void;
  onNeedResync: () => void;
}) {
  const { chatId, onNewMessage, onDeleted, onNeedResync } = args;
  const accessToken = useAuthStore((s) => s.accessToken);

  useEffect(() => {
    if (!chatId) return;
    if (!accessToken) return;

    const socket = ensureSocketConnected();

    // ✅ force single-listener per event
    socket.removeAllListeners("chat:new_message");
    socket.removeAllListeners("chat:message_deleted");

    socket.on("chat:new_message", onNewMessage);
    socket.on("chat:message_deleted", onDeleted);

    socket.emit("chat:join", { chatId }, (_ack: JoinAck) => {});

    const handleReconnect = () => {
      socket.emit("chat:join", { chatId }, () => {});
      onNeedResync();
    };
    socket.on("reconnect", handleReconnect);

    return () => {
      socket.off("reconnect", handleReconnect);

      // ✅ ensure cleanup even under StrictMode
      socket.removeAllListeners("chat:new_message");
      socket.removeAllListeners("chat:message_deleted");

      if (socket.connected) socket.emit("chat:leave", { chatId });
    };
  }, [chatId, accessToken, onNewMessage, onDeleted, onNeedResync]);
}
