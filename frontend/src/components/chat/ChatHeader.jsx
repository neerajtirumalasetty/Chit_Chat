import { Phone, Video, Info, ArrowLeft } from "lucide-react";
import { useNavigate } from "react-router-dom";
import Avatar from "../common/Avatar";
import { formatLastSeen } from "../../utils/dateUtils";

export default function ChatHeader({ conversation, currentUserId, onlineUserIds, onStartCall, onOpenInfo }) {
  const navigate = useNavigate();
  if (!conversation) return null;

  const other = conversation.isGroup
    ? null
    : conversation.participants.find((p) => p._id !== currentUserId);

  const name = conversation.isGroup ? conversation.groupName : other?.fullName;
  const avatar = conversation.isGroup ? conversation.groupAvatar : other?.profilePic;
  const isOnline = other ? onlineUserIds.has(other._id) : false;

  const subtitle = conversation.isGroup
    ? `${conversation.participants.length} members`
    : isOnline
    ? "Online"
    : formatLastSeen(other?.lastSeen);

  return (
    <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 transition-theme">
      <div className="flex items-center gap-1 min-w-0">
        <button
          onClick={() => navigate("/")}
          className="sm:hidden p-2 -ml-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400 flex-shrink-0"
          title="Back to conversations"
        >
          <ArrowLeft size={18} />
        </button>
        <button onClick={onOpenInfo} className="flex items-center gap-3 text-left min-w-0">
          <Avatar src={avatar} name={name} size={40} isOnline={conversation.isGroup ? undefined : isOnline} />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-gray-900 dark:text-gray-100 truncate">{name}</p>
            <p className="text-xs text-gray-500 dark:text-gray-400 truncate">{subtitle}</p>
          </div>
        </button>
      </div>

      <div className="flex items-center gap-1 flex-shrink-0">
        <button
          onClick={() => onStartCall("voice")}
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
          title="Voice call"
        >
          <Phone size={18} />
        </button>
        <button
          onClick={() => onStartCall("video")}
          className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400"
          title="Video call"
        >
          <Video size={18} />
        </button>
        <button onClick={onOpenInfo} className="p-2 rounded-full hover:bg-gray-100 dark:hover:bg-gray-800 text-gray-500 dark:text-gray-400" title="Info">
          <Info size={18} />
        </button>
      </div>
    </div>
  );
}
