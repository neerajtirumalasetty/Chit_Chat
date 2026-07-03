import { useRef, useState } from "react";
import { Paperclip, Send, Smile, X } from "lucide-react";
import { getSocket } from "../../services/socket";
import EmojiPicker from "./EmojiPicker";

export default function MessageInput({ conversationId, onSend, replyingTo, onCancelReply }) {
  const [text, setText] = useState("");
  const [files, setFiles] = useState([]);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const fileInputRef = useRef(null);
  const typingTimeoutRef = useRef(null);
  const textareaRef = useRef(null);

  const emitTyping = (isTyping) => {
    const socket = getSocket();
    if (!socket) return;
    socket.emit(isTyping ? "typing:start" : "typing:stop", { conversationId });
  };

  const handleTextChange = (e) => {
    setText(e.target.value);
    emitTyping(true);
    clearTimeout(typingTimeoutRef.current);
    typingTimeoutRef.current = setTimeout(() => emitTyping(false), 2000);
  };

  const handleEmojiSelect = (emoji) => {
    setText((prev) => prev + emoji);
    textareaRef.current?.focus();
  };

  const handleFileSelect = (e) => {
    const selected = Array.from(e.target.files || []);
    setFiles((prev) => [...prev, ...selected].slice(0, 5));
  };

  const removeFile = (index) => setFiles((prev) => prev.filter((_, i) => i !== index));

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!text.trim() && files.length === 0) return;

    onSend({ text: text.trim(), files, replyTo: replyingTo?._id });
    setText("");
    setFiles([]);
    setShowEmojiPicker(false);
    clearTimeout(typingTimeoutRef.current);
    emitTyping(false);
  };

  return (
    <div className="border-t border-gray-100 dark:border-gray-800 bg-white dark:bg-gray-900 transition-theme relative">
      {replyingTo && (
        <div className="flex items-center justify-between px-4 py-2 bg-gray-50 dark:bg-gray-800 border-b border-gray-100 dark:border-gray-800 animate-fade-in">
          <div className="text-xs text-gray-500 dark:text-gray-400 truncate">
            Replying to: <span className="text-gray-700 dark:text-gray-300">{replyingTo.text || "Attachment"}</span>
          </div>
          <button onClick={onCancelReply} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
            <X size={14} />
          </button>
        </div>
      )}

      {files.length > 0 && (
        <div className="flex gap-2 px-4 pt-2 flex-wrap">
          {files.map((file, i) => (
            <div key={i} className="relative bg-gray-100 dark:bg-gray-800 rounded-lg px-2 py-1 text-xs flex items-center gap-1 text-gray-700 dark:text-gray-300 animate-fade-in">
              {file.name.length > 18 ? file.name.slice(0, 18) + "…" : file.name}
              <button onClick={() => removeFile(i)} className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-200">
                <X size={12} />
              </button>
            </div>
          ))}
        </div>
      )}

      <form onSubmit={handleSubmit} className="flex items-end gap-2 px-4 py-3 relative">
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
        >
          <Paperclip size={20} />
        </button>
        <input ref={fileInputRef} type="file" multiple hidden onChange={handleFileSelect} />

        <div className="relative">
          <button
            type="button"
            onClick={() => setShowEmojiPicker((v) => !v)}
            className="p-2 text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-full transition-colors"
          >
            <Smile size={20} />
          </button>
          {showEmojiPicker && (
            <EmojiPicker onSelect={handleEmojiSelect} onClose={() => setShowEmojiPicker(false)} />
          )}
        </div>

        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleTextChange}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              handleSubmit(e);
            }
          }}
          placeholder="Type a message..."
          rows={1}
          className="flex-1 resize-none px-4 py-2 bg-gray-100 dark:bg-gray-800 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 rounded-full text-sm outline-none focus:ring-2 focus:ring-indigo-500 max-h-32"
        />

        <button
          type="submit"
          disabled={!text.trim() && files.length === 0}
          className="p-2.5 bg-indigo-600 text-white rounded-full hover:bg-indigo-700 disabled:opacity-40 transition-colors"
        >
          <Send size={18} />
        </button>
      </form>
    </div>
  );
}
