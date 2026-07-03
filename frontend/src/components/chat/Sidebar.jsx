import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Edit, LogOut, Settings, Moon, Sun } from "lucide-react";
import { useChatStore } from "../../store/chatStore";
import { useAuthStore } from "../../store/authStore";
import { useThemeStore } from "../../store/themeStore";
import Avatar from "../common/Avatar";
import { ConversationSkeleton } from "../common/Skeletons";
import { formatConversationTimestamp } from "../../utils/dateUtils";
import NewChatModal from "./NewChatModal";

const getConversationDisplay = (conversation, currentUserId) => {
  if (conversation.isGroup) {
    return { name: conversation.groupName, avatar: conversation.groupAvatar, isOnline: undefined };
  }
  const other = conversation.participants.find((p) => p._id !== currentUserId);
  return { name: other?.fullName || "Unknown", avatar: other?.profilePic, otherUser: other };
};

export default function Sidebar() {
  const navigate = useNavigate();
  const { conversationId: activeId } = useParams();
  const user = useAuthStore((s) => s.user);
  const logout = useAuthStore((s) => s.logout);
  const conversations = useChatStore((s) => s.conversations);
  const isLoading = useChatStore((s) => s.isLoadingConversations);
  const loadConversations = useChatStore((s) => s.loadConversations);
  const onlineUserIds = useChatStore((s) => s.onlineUserIds);
  const { theme, toggleTheme } = useThemeStore();
  const [showNewChat, setShowNewChat] = useState(false);

  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  const handleLogout = async () => {
    await logout();
    navigate("/login");
  };

  return (
    <div className="w-full h-full flex flex-col bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 transition-theme">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800">
        <div className="flex items-center gap-2">
          <Avatar src={user?.profilePic} name={user?.fullName} size={36} />
          <span className="font-semibold text-gray-900 dark:text-gray-100 text-sm">{user?.fullName}</span>
        </div>
        <div className="flex items-center gap-1">
          <button
            onClick={toggleTheme}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
            title={theme === "dark" ? "Switch to light mode" : "Switch to dark mode"}
          >
            {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
          </button>
          <button
            onClick={() => setShowNewChat(true)}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
            title="New conversation"
          >
            <Edit size={18} />
          </button>
          <button
            onClick={() => navigate("/settings")}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
            title="Settings"
          >
            <Settings size={18} />
          </button>
          <button
            onClick={handleLogout}
            className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
            title="Log out"
          >
            <LogOut size={18} />
          </button>
        </div>
      </div>

      {/* Conversation list */}
      <div className="flex-1 overflow-y-auto">
        {isLoading && (
          <>
            <ConversationSkeleton />
            <ConversationSkeleton />
            <ConversationSkeleton />
          </>
        )}

        {!isLoading && conversations.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center px-6 text-gray-400 dark:text-gray-500">
            <p className="text-sm">No conversations yet.</p>
            <p className="text-xs mt-1">Tap the pencil icon to start one.</p>
          </div>
        )}

        {conversations.map((conv) => {
          const { name, avatar, otherUser } = getConversationDisplay(conv, user?._id);
          const isOnline = otherUser ? onlineUserIds.has(otherUser._id) : undefined;
          const isMuted = conv.mySettings?.mutedUntil && new Date(conv.mySettings.mutedUntil) > new Date();

          return (
            <button
              key={conv._id}
              onClick={() => navigate(`/chat/${conv._id}`)}
              className={`w-full flex items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 dark:hover:bg-gray-800 transition-colors ${
                activeId === conv._id ? "bg-indigo-50 dark:bg-indigo-950/40" : ""
              }`}
            >
              <Avatar src={avatar} name={name} size={48} isOnline={isOnline} />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between">
                  <p className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{name}</p>
                  {conv.lastMessageAt && (
                    <span className="text-xs text-gray-400 dark:text-gray-500 flex-shrink-0 ml-2">
                      {formatConversationTimestamp(conv.lastMessageAt)}
                    </span>
                  )}
                </div>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate flex items-center gap-1">
                  {isMuted && <span>🔇</span>}
                  {conv.lastMessage?.isDeletedForEveryone
                    ? "This message was deleted"
                    : conv.lastMessage?.text || (conv.lastMessage?.media?.length ? "📎 Attachment" : "No messages yet")}
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {showNewChat && <NewChatModal onClose={() => setShowNewChat(false)} />}
    </div>
  );
}
