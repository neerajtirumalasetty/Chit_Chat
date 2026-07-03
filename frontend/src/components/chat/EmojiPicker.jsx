import { useEffect, useRef } from "react";

const EMOJI_CATEGORIES = {
  Smileys: ["😀", "😂", "😍", "🥰", "😎", "🤔", "😢", "😭", "😡", "🥳", "😴", "🤯"],
  Gestures: ["👍", "👎", "👏", "🙏", "👌", "✌️", "🤝", "💪", "🤞", "👋"],
  Hearts: ["❤️", "🧡", "💛", "💚", "💙", "💜", "🖤", "💔", "💯"],
  Objects: ["🔥", "🎉", "✨", "🎂", "🍕", "☕", "📌", "📷", "🎵", "⚡"],
};

export default function EmojiPicker({ onSelect, onClose }) {
  const ref = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (ref.current && !ref.current.contains(e.target)) onClose();
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={ref}
      className="absolute bottom-full mb-2 left-0 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-2xl shadow-lg p-3 w-64 max-h-72 overflow-y-auto z-20 animate-fade-in"
    >
      {Object.entries(EMOJI_CATEGORIES).map(([category, emojis]) => (
        <div key={category} className="mb-2">
          <p className="text-[10px] font-medium text-gray-400 dark:text-gray-500 uppercase tracking-wide mb-1">
            {category}
          </p>
          <div className="grid grid-cols-6 gap-1">
            {emojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onSelect(emoji)}
                className="text-lg hover:bg-gray-100 dark:hover:bg-gray-700 rounded-lg p-1 transition-colors"
              >
                {emoji}
              </button>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}
