import { create } from "zustand";
import { conversationService } from "../services/conversationService";
import { messageService } from "../services/messageService";

export const useChatStore = create((set) => ({
  conversations: [],
  activeConversationId: null,
  // messages keyed by conversationId so switching chats doesn't lose scroll/history
  messagesByConversation: {},
  hasMoreByConversation: {},
  onlineUserIds: new Set(),
  typingByConversation: {}, // { [conversationId]: Set<userId> }
  isLoadingConversations: false,
  isLoadingMessages: false,

  // ---------- Conversations ----------
  loadConversations: async () => {
    set({ isLoadingConversations: true });
    try {
      const { conversations } = await conversationService.getMyConversations();
      set({ conversations, isLoadingConversations: false });
    } catch {
      set({ isLoadingConversations: false });
    }
  },

  setActiveConversation: (id) => set({ activeConversationId: id }),

  upsertConversation: (conversation) =>
    set((state) => {
      const exists = state.conversations.some(
        (c) => c._id === conversation._id,
      );
      const next = exists
        ? state.conversations.map((c) =>
            c._id === conversation._id ? conversation : c,
          )
        : [conversation, ...state.conversations];
      // keep most-recently-active conversation at the top
      next.sort(
        (a, b) => new Date(b.lastMessageAt) - new Date(a.lastMessageAt),
      );
      return { conversations: next };
    }),

  // ---------- Messages ----------
  loadMessages: async (conversationId, { before } = {}) => {
    set({ isLoadingMessages: true });
    try {
      const { messages, hasMore } = await messageService.getMessages(
        conversationId,
        { before },
      );
      set((state) => {
        const existing = state.messagesByConversation[conversationId] || [];
        const combined = before ? [...messages, ...existing] : messages;
        return {
          messagesByConversation: {
            ...state.messagesByConversation,
            [conversationId]: combined,
          },
          hasMoreByConversation: {
            ...state.hasMoreByConversation,
            [conversationId]: hasMore,
          },
          isLoadingMessages: false,
        };
      });
    } catch {
      set({ isLoadingMessages: false });
    }
  },

  // Called by the socket listener when a "message:new" event arrives (from
  // anyone, including our own other-tab sends) — appends if not already present.
  addIncomingMessage: (message) =>
  set((state) => {
    const convId = message.conversation;
    const existing = state.messagesByConversation[convId] || [];

    if (existing.some((m) => m._id === message._id)) {
      return {};
    }

    // Replace matching optimistic message
    const optimistic = existing.find(
      (m) =>
        m.isOptimistic &&
        m.clientId &&
        m.clientId === message.clientId
    );

    if (optimistic) {
      return {
        messagesByConversation: {
          ...state.messagesByConversation,
          [convId]: existing.map((m) =>
            m._id === optimistic._id ? message : m
          ),
        },
      };
    }

    return {
      messagesByConversation: {
        ...state.messagesByConversation,
        [convId]: [...existing, message],
      },
    };
  }),

  // Optimistic UI: add a locally-constructed message immediately, before the
  // server confirms it, so the UI never feels like it's waiting on the network.
  addOptimisticMessage: (conversationId, optimisticMessage) =>
    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: [
          ...(state.messagesByConversation[conversationId] || []),
          optimisticMessage,
        ],
      },
    })),


  reconcileOptimisticMessage: (conversationId, tempId, realMessage) =>
  set((state) => {
    const existing = state.messagesByConversation[conversationId] || [];
    console.log("RECONCILE:", tempId, realMessage._id, realMessage.clientId);

    if (existing.some((m) => m._id === realMessage._id)) {
      return {};
    }

    return {
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: existing.map((m) =>
          m._id === tempId ? realMessage : m
        ),
      },
    };
  }),

  removeOptimisticMessage: (conversationId, tempId) =>
    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: (
          state.messagesByConversation[conversationId] || []
        ).filter((m) => m._id !== tempId),
      },
    })),

  updateMessageInPlace: (conversationId, messageId, updates) =>
    set((state) => ({
      messagesByConversation: {
        ...state.messagesByConversation,
        [conversationId]: (
          state.messagesByConversation[conversationId] || []
        ).map((m) => (m._id === messageId ? { ...m, ...updates } : m)),
      },
    })),

  setUserOnline: (userId) =>
    set((state) => ({
      onlineUserIds: new Set(state.onlineUserIds).add(userId),
    })),

  setUserOffline: (userId) =>
    set((state) => {
      const next = new Set(state.onlineUserIds);
      next.delete(userId);
      return { onlineUserIds: next };
    }),

  setUserTyping: (conversationId, userId, isTyping) =>
    set((state) => {
      const current = new Set(state.typingByConversation[conversationId] || []);
      if (isTyping) {
        current.add(userId);
      } else {
        current.delete(userId);
      }
      return {
        typingByConversation: {
          ...state.typingByConversation,
          [conversationId]: current,
        },
      };
    }),
}));
