import { useEffect, useRef, useState, useCallback } from "react";
import { useParams } from "react-router-dom";
import toast from "react-hot-toast";
import { useChatStore } from "../store/chatStore";
import { useAuthStore } from "../store/authStore";
import { messageService } from "../services/messageService";
import ChatHeader from "../components/chat/ChatHeader";
import MessageBubble from "../components/chat/MessageBubble";
import MessageInput from "../components/chat/MessageInput";
import TypingIndicator from "../components/chat/TypingIndicator";
import { MessageSkeleton } from "../components/common/Skeletons";

export default function ChatWindow() {
  const { conversationId } = useParams();
  const currentUser = useAuthStore((s) => s.user);

  const conversations = useChatStore((s) => s.conversations);
  const messagesByConversation = useChatStore((s) => s.messagesByConversation);
  const hasMoreByConversation = useChatStore((s) => s.hasMoreByConversation);
  const isLoadingMessages = useChatStore((s) => s.isLoadingMessages);
  const typingByConversation = useChatStore((s) => s.typingByConversation);
  const onlineUserIds = useChatStore((s) => s.onlineUserIds);
  const loadMessages = useChatStore((s) => s.loadMessages);
  const addOptimisticMessage = useChatStore((s) => s.addOptimisticMessage);
  const reconcileOptimisticMessage = useChatStore(
    (s) => s.reconcileOptimisticMessage,
  );
  const removeOptimisticMessage = useChatStore(
    (s) => s.removeOptimisticMessage,
  );
  const updateMessageInPlace = useChatStore((s) => s.updateMessageInPlace);

  const [replyingTo, setReplyingTo] = useState(null);
  const scrollContainerRef = useRef(null);
  const bottomRef = useRef(null);
  const hasScrolledToBottomRef = useRef(false);

  const conversation = conversations.find((c) => c._id === conversationId);
  const messages = messagesByConversation[conversationId] || [];
  const hasMore = hasMoreByConversation[conversationId];
  const typingUserIds = Array.from(
    typingByConversation[conversationId] || [],
  ).filter((id) => id !== currentUser?._id);

  // Initial load when switching conversations
  useEffect(() => {
    hasScrolledToBottomRef.current = false;
    loadMessages(conversationId);
    messageService.markRead(conversationId).catch(() => {});
  }, [conversationId, loadMessages]);

  // Scroll to bottom once messages first load for this conversation
  useEffect(() => {
    if (!hasScrolledToBottomRef.current && messages.length > 0) {
      bottomRef.current?.scrollIntoView({ behavior: "instant" });
      hasScrolledToBottomRef.current = true;
    }
  }, [messages.length]);

  // Auto-scroll on new incoming messages, but only if already near the bottom
  // (so reading old history isn't yanked away by a new message arriving)
  const prevLastIdRef = useRef(null);
  useEffect(() => {
    const lastMessage = messages[messages.length - 1];
    if (!lastMessage || lastMessage._id === prevLastIdRef.current) return;
    prevLastIdRef.current = lastMessage._id;

    const container = scrollContainerRef.current;
    if (!container) return;
    const nearBottom =
      container.scrollHeight - container.scrollTop - container.clientHeight <
      200;
    if (nearBottom) {
      bottomRef.current?.scrollIntoView({ behavior: "smooth" });
    }
  }, [messages]);

  const handleScroll = useCallback(() => {
    const container = scrollContainerRef.current;
    if (!container || isLoadingMessages || !hasMore) return;
    if (container.scrollTop < 100) {
      const oldestId = messages[0]?._id;
      if (oldestId) loadMessages(conversationId, { before: oldestId });
    }
  }, [conversationId, hasMore, isLoadingMessages, messages, loadMessages]);

  const handleSend = async ({ text, files, replyTo }) => {
    const tempId = `temp-${Date.now()}`;
    const clientId = crypto.randomUUID();

    const optimisticMessage = {
      _id: tempId,
      clientId,
      conversation: conversationId,
      sender: {
        _id: currentUser._id,
        fullName: currentUser.fullName,
        profilePic: currentUser.profilePic,
      },
      text,
      media: files.map((f) => ({
        type: "image",
        url: URL.createObjectURL(f),
        fileName: f.name,
      })),
      createdAt: new Date().toISOString(),
      reactions: [],
      isOptimistic: true,
    };
    addOptimisticMessage(conversationId, optimisticMessage);
    setReplyingTo(null);

    try {
      const { message } = await messageService.send({
        conversationId,
        text,
        files,
        replyTo,
      });

      console.log("REST RESPONSE:", message._id, message.clientId);

      reconcileOptimisticMessage(conversationId, tempId, message);
    } catch (err) {
      removeOptimisticMessage(conversationId, tempId);
      toast.error(err.response?.data?.message || "Failed to send message");
    }
  };

  const handleReact = async (messageId, emoji) => {
    try {
      const { reactions } = await messageService.react(messageId, emoji);
      updateMessageInPlace(conversationId, messageId, { reactions });
    } catch {
      toast.error("Failed to react");
    }
  };

  const handleEdit = async (message) => {
    const newText = window.prompt("Edit message", message.text);
    if (newText === null || newText === message.text) return;
    try {
      const { message: updated } = await messageService.edit(
        message._id,
        newText,
      );
      updateMessageInPlace(conversationId, message._id, updated);
    } catch {
      toast.error("Failed to edit message");
    }
  };

  const handleDelete = async (messageId, mode) => {
    try {
      await messageService.delete(messageId, mode);
      if (mode === "everyone") {
        updateMessageInPlace(conversationId, messageId, {
          isDeletedForEveryone: true,
          text: "",
          media: [],
        });
      } else {
        // delete-for-me hides it from this user's own view only
        useChatStore
          .getState()
          .removeOptimisticMessage(conversationId, messageId);
      }
    } catch {
      toast.error("Failed to delete message");
    }
  };

  const handleTogglePin = async (messageId) => {
    try {
      const { isPinned } = await messageService.togglePin(messageId);
      updateMessageInPlace(conversationId, messageId, { isPinned });
    } catch {
      toast.error("Failed to update pin");
    }
  };

  const handleToggleStar = async (messageId) => {
    try {
      await messageService.toggleStar(messageId);
      const current = messages.find((m) => m._id === messageId);
      const isStarredNow = !current?.isStarredBy?.includes(currentUser._id);
      const nextStarredBy = isStarredNow
        ? [...(current?.isStarredBy || []), currentUser._id]
        : (current?.isStarredBy || []).filter((id) => id !== currentUser._id);
      updateMessageInPlace(conversationId, messageId, {
        isStarredBy: nextStarredBy,
      });
    } catch {
      toast.error("Failed to update star");
    }
  };

  const handleForward = (message) => {
    toast(
      "Forwarding UI not built yet — backend endpoint is ready at POST /messages/forward",
    );
  };

  if (!conversation) {
    return (
      <div className="flex-1 flex items-center justify-center text-gray-400 dark:text-gray-500 text-sm">
        Loading conversation...
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col h-full bg-gray-50 dark:bg-gray-950 transition-theme">
      <ChatHeader
        conversation={conversation}
        currentUserId={currentUser._id}
        onlineUserIds={onlineUserIds}
        onStartCall={(type) =>
          toast(
            `${type === "video" ? "Video" : "Voice"} call UI lands with WebRTC integration — signaling is ready in Phase 5`,
          )
        }
        onOpenInfo={() =>
          toast("Conversation info panel — coming in a future pass")
        }
      />

      <div
        ref={scrollContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto py-2"
      >
        {isLoadingMessages && messages.length === 0 && (
          <>
            <MessageSkeleton align="left" />
            <MessageSkeleton align="right" />
            <MessageSkeleton align="left" />
          </>
        )}

        {messages.map((message) => (
          <MessageBubble
            key={message._id}
            message={message}
            isOwn={message.sender._id === currentUser._id}
            currentUserId={currentUser._id}
            onReact={handleReact}
            onEdit={handleEdit}
            onDelete={handleDelete}
            onReply={setReplyingTo}
            onForward={handleForward}
            onTogglePin={handleTogglePin}
            onToggleStar={handleToggleStar}
          />
        ))}

        {typingUserIds.length > 0 && <TypingIndicator />}
        <div ref={bottomRef} />
      </div>

      <MessageInput
        conversationId={conversationId}
        onSend={handleSend}
        replyingTo={replyingTo}
        onCancelReply={() => setReplyingTo(null)}
      />
    </div>
  );
}
