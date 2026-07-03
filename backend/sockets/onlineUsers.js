const onlineUsers = new Map();

export const addUserSocket = (userId, socketId) => {
  const key = String(userId);
  if (!onlineUsers.has(key)) onlineUsers.set(key, new Set());
  onlineUsers.get(key).add(socketId);
  return onlineUsers.get(key).size === 1; // true if this is the user's first connection (came online)
};

export const removeUserSocket = (userId, socketId) => {
  const key = String(userId);
  if (!onlineUsers.has(key)) return false;
  onlineUsers.get(key).delete(socketId);
  if (onlineUsers.get(key).size === 0) {
    onlineUsers.delete(key);
    return true;
  }
  return false;
};

export const isUserOnline = (userId) => onlineUsers.has(String(userId));

export const getUserSocketIds = (userId) => Array.from(onlineUsers.get(String(userId)) || []);

export const getOnlineUserIds = () => Array.from(onlineUsers.keys());
