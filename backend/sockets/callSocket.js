import { userRoom, isUserOnline } from "./chatSocket.js";

export const registerCallHandlers = (io, socket) => {
  const userId = String(socket.user._id);

  socket.on("call:initiate", ({ toUserId, offer, callType, conversationId }) => {
    if (!isUserOnline(toUserId)) {
      socket.emit("call:unavailable", { toUserId });
      return;
    }
    io.to(userRoom(toUserId)).emit("call:incoming", {
      fromUserId: userId,
      offer,
      callType,
      conversationId,
    });
  });

  socket.on("call:answer", ({ toUserId, answer }) => {
    io.to(userRoom(toUserId)).emit("call:answered", { fromUserId: userId, answer });
  });

  socket.on("call:reject", ({ toUserId }) => {
    io.to(userRoom(toUserId)).emit("call:rejected", { fromUserId: userId });
  });

  socket.on("call:ice-candidate", ({ toUserId, candidate }) => {
    io.to(userRoom(toUserId)).emit("call:ice-candidate", { fromUserId: userId, candidate });
  });

  socket.on("call:end", ({ toUserId }) => {
    io.to(userRoom(toUserId)).emit("call:ended", { fromUserId: userId });
  });
};
