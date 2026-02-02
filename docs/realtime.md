# Frontend Chat Integration Guide

This document describes **exactly how the frontend should interact with the chat system** using the **Hybrid approach**:

* **REST API** → source of truth (history, send, delete)
* **Socket.IO** → realtime updates only (no writes)

This is the **authoritative flow** frontend developers should follow.

---

## 1. Base URLs

* **Backend (REST + Socket.IO):** `http://localhost:3004`
* **Frontend (dev):** `http://localhost:3000`
* **Socket.IO path:** `/socket.io` (default)

Socket.IO and REST run on the **same backend origin and port**.

---

## 2. Authentication

### REST Authentication

All REST chat endpoints require an access token:

```
Authorization: Bearer <accessToken>
```

### Socket.IO Authentication

Socket connections must use the **same access token** as REST.

Recommended browser connection:

```js
import { io } from "socket.io-client";

const socket = io("http://localhost:3004", {
  transports: ["polling", "websocket"],
  auth: { token: accessToken },
});
```

If authentication fails, the socket will fail to connect.

---

## 3. Core Concept: Chat Rooms

* Each chat has **one Socket.IO room**
* Room name format:

```
chat:<chatId>
```

Clients **must join the room** to receive realtime updates.

Rooms are:

* created implicitly when a socket joins
* destroyed automatically when the last socket leaves

---

## 4. Initial Chat Load (REQUIRED)

When the user opens a chat screen:

### Step 1 — Load history via REST

```http
GET /chat/:chatId/messages?limit=30
```

Response:

* `messages` → newest-first array
* `nextCursor` → cursor for pagination (or `null`)

Render these messages immediately.

### Step 2 — Join realtime room

```js
socket.emit("chat:join", { chatId }, (ack) => {
  if (!ack.ok) {
    // user is not allowed to view this chat
  }
});
```

After this step, the chat is considered **live**.

---

## 5. Realtime Event Handling (NO REFETCHING)

After joining the room, the frontend listens for server broadcasts.

### `chat:new_message`

Emitted when **any user** sends a message via REST.

Payload:

```json
{
  "chatId": "<chatId>",
  "message": { ...ChatMessage }
}
```

Frontend behavior:

* If message ID does not already exist → prepend to message list
* Messages are **newest-first**

### `chat:message_deleted`

Emitted when a message is deleted.

Payload:

```json
{
  "chatId": "<chatId>",
  "messageId": "<messageId>"
}
```

Frontend behavior:

* Remove the message from local state
* Deleted messages are never shown

---

## 6. Sending Messages (REST ONLY)

When the user sends a message:

```http
POST /chat/:chatId/messages
```

Body:

```json
{
  "content": "Hello",
  "replyToId": "optional"
}
```

Server behavior:

1. Writes message to DB
2. Broadcasts `chat:new_message` to the room

### Frontend strategy (recommended)

* **Optimistic UI update**: show the message immediately
* When socket event arrives:

  * deduplicate by `message.id`

Do **not** refetch messages after sending.

---

## 7. Deleting Messages (REST ONLY)

```http
DELETE /chat/:chatId/messages/:messageId
```

Server behavior:

1. Soft-deletes message
2. Broadcasts `chat:message_deleted`

Frontend behavior:

* Remove message optimistically or wait for socket event
* No refetch required

---

## 8. Pagination (Older Messages)

When user scrolls up:

```http
GET /chat/:chatId/messages?limit=30&cursor=<nextCursor>
```

Rules:

* Cursor must point to a **non-deleted** message
* Append older messages to the bottom

Socket events continue to affect only the **newest messages**.

---

## 9. Leaving a Chat

When the user navigates away from the chat screen:

```js
socket.emit("chat:leave", { chatId });
```

This stops realtime updates for that chat.

If the app allows only one open chat at a time, always leave the previous room before joining a new one.

---

## 10. Reconnection & Recovery

If the socket reconnects (network drop, tab backgrounding):

1. Re-emit `chat:join`
2. Re-fetch newest messages:

```http
GET /chat/:chatId/messages?limit=30
```

This guarantees no missed events.

---

## 11. What NOT to Do

* ❌ Do NOT refetch the chat on every socket event
* ❌ Do NOT send messages via socket in this architecture
* ❌ Do NOT assume socket events are ordered with REST responses
* ❌ Do NOT keep listening to rooms after leaving a chat

---

## 12. Summary (One-Screen Version)

1. Fetch messages via REST
2. Join socket room
3. Listen for `chat:new_message` and `chat:message_deleted`
4. Update local state incrementally
5. Send/delete via REST only
6. Refetch only on reconnect or pagination

This guarantees:

* consistency with backend rules
* realtime updates
* minimal network usage
* predictable UI state
