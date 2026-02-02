// scripts/socket-listener.js
const { io } = require("socket.io-client");

const BACKEND_URL = "http://localhost:3004";
const TOKEN = "***REMOVED-JWT***";      // your access token
const CHAT_ID = "513a87d9-6749-4466-b877-162cc5ea7278";  // chat id

if (!TOKEN || !CHAT_ID) {
  console.error("Usage: TOKEN=... CHAT_ID=... node scripts/socket-listener.js");
  process.exit(1);
}

const socket = io(BACKEND_URL, {
  transports: ["websocket"],
  auth: { token: TOKEN }, // your socket auth middleware reads this
  withCredentials: true,
});

socket.on("connect", () => {
  console.log("✅ connected:", socket.id);

  socket.emit("chat:join", { chatId: CHAT_ID }, (ack) => {
    console.log("join ack:", ack);
  });
});

socket.on("connect_error", (err) => {
  console.log("❌ connect_error:", err.message);
});

socket.on("chat:new_message", (payload) => {
  console.log("📩 chat:new_message:", JSON.stringify(payload, null, 2));
});

socket.on("chat:message_deleted", (payload) => {
  console.log("🗑️ chat:message_deleted:", JSON.stringify(payload, null, 2));
});

socket.on("chat:error", (payload) => {
  console.log("⚠️ chat:error:", payload);
});
