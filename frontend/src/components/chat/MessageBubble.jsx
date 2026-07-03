import { useState } from "react";
import { MoreHorizontal, Pin, Star, Reply, Forward, Trash2, Edit2 } from "lucide-react";
import { formatMessageTime } from "../../utils/dateUtils";

const QUICK_REACTIONS = ["👍", "❤️", "😂", "😮", "😢", "🙏"];

export default function MessageBubble({
  message,
  isOwn,
  currentUserId,
  onReact,
  onEdit,
  onDelete,
  onReply,
  onForward,
  onTogglePin,
  onToggleStar,
}) {
  const [showMenu, setShowMenu] = useState(false);
  const [showReactions, setShowReactions] = useState(false);

  if (message.isDeletedForEveryone) {
    return (
      <div className={`flex ${isOwn ? "justify-end" : "justify-start"} px-4 py-1 animate-fade-in`}>
        <div className="bg-gray-100 dark:bg-gray-800 text-gray-400 dark:text-gray-500 italic text-sm px-4 py-2 rounded-2xl max-w-xs">
          This message was deleted
        </div>
      </div>
    );
  }

  const isStarred = message.isStarredBy?.includes(currentUserId);

  return (
    <div
      className={`group flex ${isOwn ? "justify-end" : "justify-start"} px-4 py-1 animate-fade-in`}
      onMouseLeave={() => setShowReactions(false)}
    >
      <div className={`relative max-w-md ${isOwn ? "items-end" : "items-start"} flex flex-col`}>
        {message.replyTo && (
          <div className="bg-gray-50 dark:bg-gray-800 border-l-2 border-indigo-400 px-3 py-1.5 rounded-lg mb-1 text-xs text-gray-500 dark:text-gray-400 max-w-full truncate">
            {message.replyTo.text || "Attachment"}
          </div>
        )}

        {message.forwardedFrom?.message && (
          <p className="text-xs text-gray-400 dark:text-gray-500 italic mb-0.5 flex items-center gap-1">
            <Forward size={10} /> Forwarded
          </p>
        )}

        <div className="flex items-end gap-1">
          {!isOwn && (
            <button
              onClick={() => setShowReactions((v) => !v)}
              className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-opacity"
            >
              <MoreHorizontal size={14} />
            </button>
          )}

          <div
            className={`px-4 py-2 rounded-2xl text-sm whitespace-pre-wrap break-words ${
              isOwn
                ? "bg-indigo-600 text-white rounded-br-md"
                : "bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 rounded-bl-md"
            }`}
          >
            {message.media?.length > 0 && (
              <div className="mb-1 space-y-1">
                {message.media.map((m, i) =>
                  m.type === "image" ? (
                    <img key={i} src={m.url} alt={m.fileName} className="rounded-lg max-h-64 object-cover" />
                  ) : m.type === "video" ? (
                    <video key={i} src={m.url} controls className="rounded-lg max-h-64" />
                  ) : m.type === "voice_note" || m.type === "audio" ? (
                    <audio key={i} src={m.url} controls className="w-56" />
                  ) : (
                    <a
                      key={i}
                      href={m.url}
                      target="_blank"
                      rel="noreferrer"
                      className={`underline text-xs block ${isOwn ? "text-indigo-100" : "text-indigo-600 dark:text-indigo-400"}`}
                    >
                      📄 {m.fileName || "Document"}
                    </a>
                  )
                )}
              </div>
            )}

            {message.text && <p>{message.text}</p>}

            <div className={`flex items-center gap-1 mt-0.5 ${isOwn ? "text-indigo-200" : "text-gray-400 dark:text-gray-500"}`}>
              <span className="text-[10px]">{formatMessageTime(message.createdAt)}</span>
              {message.isEdited && <span className="text-[10px] italic">edited</span>}
              {message.isPinned && <Pin size={10} />}
            </div>
          </div>

          {isOwn && (
            <button
              onClick={() => setShowMenu((v) => !v)}
              className="opacity-0 group-hover:opacity-100 p-1 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 transition-opacity"
            >
              <MoreHorizontal size={14} />
            </button>
          )}
        </div>

        {message.reactions?.length > 0 && (
          <div className="flex gap-0.5 mt-0.5 ml-1">
            {Object.entries(
              message.reactions.reduce((acc, r) => {
                acc[r.emoji] = (acc[r.emoji] || 0) + 1;
                return acc;
              }, {})
            ).map(([emoji, count]) => (
              <span key={emoji} className="text-xs bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-full px-1.5 py-0.5 animate-fade-in">
                {emoji} {count > 1 && count}
              </span>
            ))}
          </div>
        )}

        {showReactions && (
          <div className="absolute -top-9 bg-white dark:bg-gray-800 shadow-lg border border-gray-100 dark:border-gray-700 rounded-full px-2 py-1 flex gap-1 z-10 animate-fade-in">
            {QUICK_REACTIONS.map((emoji) => (
              <button
                key={emoji}
                onClick={() => {
                  onReact(message._id, emoji);
                  setShowReactions(false);
                }}
                className="hover:scale-125 transition-transform"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        {showMenu && (
          <div className="absolute top-6 right-0 bg-white dark:bg-gray-800 shadow-lg border border-gray-100 dark:border-gray-700 rounded-lg py-1 z-10 text-xs w-36 animate-fade-in">
            <button onClick={() => { onReply(message); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-left text-gray-700 dark:text-gray-300">
              <Reply size={13} /> Reply
            </button>
            <button onClick={() => { onForward(message); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-left text-gray-700 dark:text-gray-300">
              <Forward size={13} /> Forward
            </button>
            <button onClick={() => { onTogglePin(message._id); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-left text-gray-700 dark:text-gray-300">
              <Pin size={13} /> {message.isPinned ? "Unpin" : "Pin"}
            </button>
            <button onClick={() => { onToggleStar(message._id); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-left text-gray-700 dark:text-gray-300">
              <Star size={13} /> {isStarred ? "Unstar" : "Star"}
            </button>
            {isOwn && (
              <button onClick={() => { onEdit(message); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-left text-gray-700 dark:text-gray-300">
                <Edit2 size={13} /> Edit
              </button>
            )}
            <button onClick={() => { onDelete(message._id, "me"); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-left text-gray-700 dark:text-gray-300">
              <Trash2 size={13} /> Delete for me
            </button>
            {isOwn && (
              <button onClick={() => { onDelete(message._id, "everyone"); setShowMenu(false); }} className="w-full flex items-center gap-2 px-3 py-1.5 hover:bg-gray-50 dark:hover:bg-gray-700 text-left text-red-500">
                <Trash2 size={13} /> Delete for everyone
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
