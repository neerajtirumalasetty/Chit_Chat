import { useEffect } from "react";
import { getSocket } from "../services/socket";
import { useChatStore } from "../store/chatStore";

export const useSocketListeners = () => {
  const addIncomingMessage = useChatStore((s) => s.addIncomingMessage);
  const updateMessageInPlace = useChatStore((s) => s.updateMessageInPlace);
  const setUserOnline = useChatStore((s) => s.setUserOnline);
  const setUserOffline = useChatStore((s) => s.setUserOffline);
  const setUserTyping = useChatStore((s) => s.setUserTyping);

  // console.log("SOCKET EVENT:", message._id, message.clientId);

  useEffect(() => {
    const socket = getSocket();
    if (!socket) return;

    const onNewMessage = (message) => {
      console.log("NEW MESSAGE EVENT:", message._id);
      addIncomingMessage(message);
    };

    const onEditedMessage = (message) =>
      updateMessageInPlace(message.conversation, message._id, message);

    const onDeletedMessage = ({ messageId, mode, conversationId }) => {
      if (mode === "everyone") {
        updateMessageInPlace(conversationId, messageId, {
          isDeletedForEveryone: true,
          text: "",
          media: [],
        });
      }
    };

    const onReaction = ({ messageId, reactions, conversationId }) =>
      updateMessageInPlace(conversationId, messageId, { reactions });

    const onPresenceOnline = ({ userId }) => setUserOnline(userId);
    const onPresenceOffline = ({ userId }) => setUserOffline(userId);

    const onTypingStart = ({ conversationId, userId }) =>
      setUserTyping(conversationId, userId, true);
    const onTypingStop = ({ conversationId, userId }) =>
      setUserTyping(conversationId, userId, false);

    socket.on("message:new", onNewMessage);
    socket.on("message:edited", onEditedMessage);
    socket.on("message:deleted", onDeletedMessage);
    socket.on("message:reaction", onReaction);
    socket.on("presence:online", onPresenceOnline);
    socket.on("presence:offline", onPresenceOffline);
    socket.on("typing:start", onTypingStart);
    socket.on("typing:stop", onTypingStop);

    return () => {
      socket.off("message:new", onNewMessage);
      socket.off("message:edited", onEditedMessage);
      socket.off("message:deleted", onDeletedMessage);
      socket.off("message:reaction", onReaction);
      socket.off("presence:online", onPresenceOnline);
      socket.off("presence:offline", onPresenceOffline);
      socket.off("typing:start", onTypingStart);
      socket.off("typing:stop", onTypingStop);
    };
  }, [
    addIncomingMessage,
    updateMessageInPlace,
    setUserOnline,
    setUserOffline,
    setUserTyping,
  ]);
};
