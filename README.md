# Chat App

A production-grade, real-time chat application built with the MERN stack + Socket.io.
Built in phases for personal learning — architecture, design decisions, and trade-offs are documented throughout.

---

## Screenshots

<table>
  <tr>
    <td><img src="/screenshots/login_ss.png" width="450"></td>
    <td><img src="/screenshots/signup_ss.png" width="450"></td>
  </tr>
  <tr>
    <td><img src="/screenshots/chat_ss.png" width="450"></td>
    <td><img src="/screenshots/settings_ss.png" width="450"></td>
  </tr>
</table>

---

## Features

**Messaging**
- One-to-one and group chats
- Real-time delivery via Socket.io
- Typing indicators, online/offline presence
- Read receipts and delivery acknowledgements
- Message reactions (emoji)
- Reply-to, forward, edit, pin, star messages
- Delete for me / delete for everyone
- Infinite scroll (cursor-based pagination)
- Full-text message search
- Media attachments (images, video, audio, documents, voice notes) via Cloudinary

**Auth**
- Register, login, logout
- JWT access tokens (15 min) + refresh tokens (7 days, httpOnly cookie)
- Refresh token rotation with multi-session support (up to 5 devices)
- Persistent login across page reloads without localStorage
- Change password (invalidates all existing sessions)

**Groups**
- Create group, add/remove members
- Admin permissions (promote/demote)
- Group avatar, name, description
- Invite link (with regeneration)
- Leave group

**User**
- Profile (name, bio, avatar)
- Block/unblock users
- Mute, archive, pin conversations
- Dark/light mode (follows OS preference, persisted to localStorage)

**Calls** (signaling ready, browser UI stubbed)
- WebRTC voice and video call signaling via Socket.io

---

## Architecture

```
Browser (React)
     │
     ├─── REST (Axios + JWT)    ──► Express  ──► MongoDB
     │                                │
     └─── WebSocket (Socket.io) ──────┘
```

### Backend (MVC)

```
backend/
├── config/
│   ├── db.js               # MongoDB Atlas connection
│   └── cloudinary.js       # Cloudinary SDK init
├── controllers/
│   ├── authController.js
│   ├── userController.js
│   ├── conversationController.js
│   ├── messageController.js
│   ├── groupController.js
│   └── notificationController.js
├── middleware/
│   ├── authMiddleware.js    # JWT protect + optionalAuth
│   ├── errorMiddleware.js   # notFound + centralized errorHandler
│   ├── validateMiddleware.js
│   ├── uploadMiddleware.js  # Multer (memory storage → Cloudinary)
│   └── rateLimitMiddleware.js
├── models/
│   ├── User.js
│   ├── Conversation.js     # handles both 1-to-1 and groups
│   ├── Message.js
│   └── Notification.js
├── routes/
│   ├── authRoutes.js
│   ├── userRoutes.js
│   ├── conversationRoutes.js
│   ├── messageRoutes.js
│   ├── groupRoutes.js
│   └── notificationRoutes.js
├── services/
│   └── cloudinaryService.js
├── sockets/
│   ├── index.js            # initSocket() + getIO() singleton
│   ├── socketAuth.js       # JWT auth on WS handshake
│   ├── chatSocket.js       # presence, rooms, typing, receipts
│   ├── callSocket.js       # WebRTC signaling relay
│   └── onlineUsers.js      # in-memory presence map
└── utils/
    ├── asyncHandler.js
    └── tokenUtils.js
```

### Frontend

```
frontend/src/
├── components/
│   ├── auth/
│   │   └── ProtectedRoute.jsx
│   ├── chat/
│   │   ├── Sidebar.jsx
│   │   ├── ChatHeader.jsx
│   │   ├── MessageBubble.jsx
│   │   ├── MessageInput.jsx
│   │   ├── TypingIndicator.jsx
│   │   ├── EmojiPicker.jsx
│   │   └── NewChatModal.jsx
│   └── common/
│       ├── Avatar.jsx
│       ├── Button.jsx
│       ├── Input.jsx
│       └── Skeletons.jsx
├── constants/config.js
├── hooks/useSocketListeners.js
├── layouts/ChatLayout.jsx
├── pages/
│   ├── LoginPage.jsx
│   ├── RegisterPage.jsx
│   ├── ChatWindow.jsx
│   ├── EmptyState.jsx
│   └── SettingsPage.jsx
├── services/
│   ├── api.js              # Axios + auto-refresh interceptor
│   ├── socket.js           # Socket.io client singleton
│   ├── authService.js
│   ├── userService.js
│   ├── conversationService.js
│   ├── messageService.js
│   ├── groupService.js
│   └── notificationService.js
├── store/
│   ├── authStore.js        # Zustand
│   ├── chatStore.js        # Zustand
│   └── themeStore.js       # Zustand
└── utils/
    ├── dateUtils.js
    └── avatarUtils.js
```

---

## Database Schema

### User
| Field | Type | Notes |
|---|---|---|
| fullName | String | 2–50 chars |
| username | String | unique, 3–30 chars |
| email | String | unique |
| password | String | bcrypt hashed, never returned |
| profilePic | String | Cloudinary URL |
| bio | String | max 160 chars |
| status | "online" \| "offline" | |
| lastSeen | Date | |
| refreshTokens | [String] | hashed, max 5 |
| blockedUsers | [ObjectId → User] | |

### Conversation
| Field | Type | Notes |
|---|---|---|
| isGroup | Boolean | false for 1-to-1 |
| participants | [ObjectId → User] | |
| groupName | String | group only |
| groupDescription | String | group only |
| groupAvatar | String | group only |
| admins | [ObjectId → User] | group only |
| createdBy | ObjectId → User | group only |
| inviteCode | String | group only, sparse unique |
| lastMessage | ObjectId → Message | |
| lastMessageAt | Date | indexed for sidebar sort |
| userSettings | [{user, mutedUntil, isArchived, isPinned}] | per-user settings embedded |

### Message
| Field | Type | Notes |
|---|---|---|
| conversation | ObjectId → Conversation | |
| sender | ObjectId → User | |
| text | String | max 5000 chars |
| media | [{url, publicId, type, fileName, fileSize, duration}] | |
| replyTo | ObjectId → Message | |
| forwardedFrom | {message, originalSender} | |
| reactions | [{user, emoji}] | |
| deliveredTo | [{user, at}] | per-recipient |
| readBy | [{user, at}] | per-recipient |
| isEdited | Boolean | |
| editHistory | [{text, editedAt}] | |
| deletedFor | [ObjectId → User] | delete-for-me |
| isDeletedForEveryone | Boolean | delete-for-everyone |
| isPinned | Boolean | |
| isStarredBy | [ObjectId → User] | |

### Notification
| Field | Type | Notes |
|---|---|---|
| recipient | ObjectId → User | |
| sender | ObjectId → User | |
| type | "message" \| "mention" \| "group_invite" \| "group_add" \| "call_missed" | |
| conversation | ObjectId → Conversation | |
| message | ObjectId → Message | |
| text | String | short preview |
| isRead | Boolean | |

---

## API Reference

All routes require `Authorization: Bearer <accessToken>` except auth endpoints.

### Auth `POST /api/auth/*`
| Method | Route | Auth | Description |
|---|---|---|---|
| POST | `/register` | No | Create account |
| POST | `/login` | No | Login |
| POST | `/refresh` | Cookie | Rotate refresh token |
| POST | `/logout` | Yes | Logout current session |
| GET | `/me` | Yes | Get current user |
| PUT | `/profile` | Yes | Update name/bio |
| PUT | `/profile-pic` | Yes | Update avatar URL |
| PUT | `/change-password` | Yes | Change password, invalidate all sessions |

### Users `GET|POST /api/users/*`
| Method | Route | Description |
|---|---|---|
| GET | `/search?q=` | Search users |
| GET | `/:id` | Get user profile |
| GET | `/blocked` | Get blocked users |
| POST | `/:id/block` | Block user |
| POST | `/:id/unblock` | Unblock user |

### Chats `* /api/chats/*`
| Method | Route | Description |
|---|---|---|
| POST | `/` | Create or get 1-to-1 conversation |
| GET | `/` | List my conversations |
| GET | `/:id` | Get conversation |
| PUT | `/:id/settings` | Mute / archive / pin |
| GET | `/:id/media` | Media gallery |

### Messages `* /api/messages/*`
| Method | Route | Description |
|---|---|---|
| POST | `/` | Send message (multipart) |
| POST | `/forward` | Forward message |
| GET | `/:conversationId?before=&limit=` | Paginated message history |
| GET | `/:conversationId/search?q=` | Full-text search |
| PUT | `/:conversationId/read` | Bulk mark-as-read |
| PUT | `/:id` | Edit message |
| DELETE | `/:id?mode=me\|everyone` | Delete message |
| POST | `/:id/react` | React with emoji |
| PUT | `/:id/pin` | Toggle pin |
| PUT | `/:id/star` | Toggle star |

### Groups `* /api/groups/*`
| Method | Route | Description |
|---|---|---|
| POST | `/` | Create group |
| GET | `/join/:inviteCode` | Join via invite link |
| PUT | `/:id` | Update group info (admin) |
| POST | `/:id/members` | Add members (admin) |
| DELETE | `/:id/members/:userId` | Remove member or self-leave |
| PUT | `/:id/admins/:userId` | Promote to admin |
| DELETE | `/:id/admins/:userId` | Demote admin |
| POST | `/:id/invite-link/regenerate` | Rotate invite code (admin) |

### Notifications `* /api/notifications/*`
| Method | Route | Description |
|---|---|---|
| GET | `/` | Get notifications + unread count |
| PUT | `/read-all` | Mark all read |
| PUT | `/:id/read` | Mark one read |

---

## Socket Events

### Client → Server (emitting)

| Event | Payload | Description |
|---|---|---|
| `typing:start` | `{ conversationId }` | Started typing |
| `typing:stop` | `{ conversationId }` | Stopped typing |
| `message:read` | `{ conversationId, messageId }` | Message became visible |
| `message:delivered` | `{ conversationId, messageId }` | Message received on device |
| `conversation:join` | `{ conversationId }` | Join a new room mid-session |
| `conversation:leave` | `{ conversationId }` | Leave a room mid-session |
| `call:initiate` | `{ toUserId, offer, callType, conversationId }` | Start a call |
| `call:answer` | `{ toUserId, answer }` | Accept a call |
| `call:reject` | `{ toUserId }` | Reject a call |
| `call:ice-candidate` | `{ toUserId, candidate }` | ICE candidate exchange |
| `call:end` | `{ toUserId }` | Hang up |

### Server → Client (listening)

| Event | Payload | Description |
|---|---|---|
| `message:new` | Full message object | New message in a conversation |
| `message:edited` | Full message object | Message was edited |
| `message:deleted` | `{ messageId, mode, deletedBy }` | Message was deleted |
| `message:reaction` | `{ messageId, reactions }` | Reaction added/removed/changed |
| `message:read` | `{ conversationId, messageId, userId, at }` | Recipient read a message |
| `message:delivered` | `{ conversationId, messageId, userId }` | Recipient received a message |
| `presence:online` | `{ userId }` | User came online |
| `presence:offline` | `{ userId, lastSeen }` | User went offline |
| `typing:start` | `{ conversationId, userId }` | Someone is typing |
| `typing:stop` | `{ conversationId, userId }` | Someone stopped typing |
| `group:added` | `{ conversation }` | You were added to a group |
| `group:removed` | `{ conversationId }` | You were removed from a group |
| `group:members-added` | `{ newIds, conversation }` | Members were added |
| `group:member-removed` | `{ userId, removedBy }` | A member was removed |
| `call:incoming` | `{ fromUserId, offer, callType, conversationId }` | Incoming call |
| `call:answered` | `{ fromUserId, answer }` | Call accepted |
| `call:rejected` | `{ fromUserId }` | Call rejected |
| `call:ice-candidate` | `{ fromUserId, candidate }` | ICE candidate |
| `call:ended` | `{ fromUserId }` | Call ended |
| `call:unavailable` | `{ toUserId }` | Target user offline |

---

## Local Setup

**Requirements:** Node.js 18+, MongoDB (local or Atlas), Cloudinary account

```bash
# 1. Clone
git clone https://github.com/neerajtirumalasetty/Chit-Chat
cd chat-app

# 2. Backend
cd backend
cp .env.example .env        # fill in real values
npm install
npm run dev                 # starts on :5000

# 3. Frontend (new terminal)
cd frontend
cp .env.example .env        # VITE_API_URL + VITE_SOCKET_URL
npm install
npm run dev                 # starts on :5173
```

See [DEPLOYMENT.md](./DEPLOYMENT.md) for Render + Vercel deployment.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 19 (Vite), React Router v7, Zustand, Tailwind CSS v4, Axios, Socket.io Client |
| Backend | Node.js, Express.js, Socket.io |
| Database | MongoDB, Mongoose |
| Auth | JWT (access + refresh), bcryptjs |
| Media | Cloudinary, Multer |
| Security | Helmet, express-rate-limit, express-mongo-sanitize, CORS |

---

## Design Decisions Worth Knowing

**Why one `Conversation` schema for both 1-to-1 and group chats?**
A group is a conversation with extra metadata. Splitting into two collections means every "get my chats" query hits two collections and merges results. One schema, one query, one index.

**Why cursor-based pagination for messages instead of skip/limit?**
`skip(N)` slows down linearly as N grows — MongoDB still walks past all skipped documents. Using `createdAt < cursor` with an index is equally fast at any scroll depth.

**Why hash refresh tokens before storing them?**
Same principle as password hashing. If the database leaks, the raw refresh tokens aren't directly usable. The client has the real token; the database has only its SHA-256 hash.

**Why is presence tracking process-local?**
The in-memory `onlineUsers` map is simple and fast for a single-instance deployment. To scale horizontally (multiple backend instances), you'd move this to Redis + the Socket.io Redis adapter so all instances share presence state.

**Why does Multer use memory storage instead of disk?**
Files are buffers in RAM just long enough to stream to Cloudinary — the server never writes user uploads to its own filesystem. Cleaner to scale (no local disk cleanup) and avoids a class of path-traversal/disk-filling attack vectors.

---

## Future Improvements

- Voice/video call browser UI (WebRTC peer connection + media streams)
- Forward picker modal (choose target conversations from a list)
- Group creation/management UI
- Conversation info panel (shared media, member list, leave group)
- Horizontal scaling (Redis adapter for Socket.io presence, Redis for rate limiting)
- Message pagination on the server (currently loading all messages at once)
- Push notifications (Web Push API / Firebase)
- End-to-end encryption
- Message delivery retry queue (for offline recipients)
- Admin dashboard for moderation

---

## Author

Neeraj Tirumalasetty

