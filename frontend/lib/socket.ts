"use client";

import { io, Socket } from "socket.io-client";
import { useAuthStore } from "@/store/auth";

let socket: Socket | null = null;

const BASE_URL =
  process.env.NEXT_PUBLIC_API_BASE_URL || "http://localhost:3004";

export function getSocket(): Socket {
  if (socket) return socket;

  socket = io(BASE_URL, {
    transports: ["websocket", "polling"],
    withCredentials: true,
    auth: {
      token: useAuthStore.getState().accessToken ?? "",
    },
    autoConnect: false,
    reconnection: true,
  });

  // وقتی توکن تغییر کرد، auth را آپدیت کن (برای reconnect های بعدی)
  useAuthStore.subscribe((s) => {
    if (!socket) return;
    socket.auth = { token: s.accessToken ?? "" };
  });

  return socket;
}

export function ensureSocketConnected() {
  const s = getSocket();
  if (!s.connected) s.connect();
  return s;
}

export function disconnectSocket() {
  if (!socket) return;
  socket.removeAllListeners();
  socket.disconnect();
  socket = null;
}
