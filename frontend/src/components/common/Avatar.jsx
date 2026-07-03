import { getInitials, getAvatarColor } from "../../utils/avatarUtils";

export default function Avatar({ src, name = "?", size = 40, isOnline, className = "" }) {
  const dimension = `${size}px`;

  return (
    <div className={`relative inline-block flex-shrink-0 ${className}`} style={{ width: dimension, height: dimension }}>
      {src ? (
        <img
          src={src}
          alt={name}
          className="w-full h-full rounded-full object-cover"
        />
      ) : (
        <div
          className="w-full h-full rounded-full flex items-center justify-center text-white font-medium"
          style={{ backgroundColor: getAvatarColor(name), fontSize: size * 0.4 }}
        >
          {getInitials(name) || "?"}
        </div>
      )}
      {isOnline !== undefined && (
        <span
          className={`absolute bottom-0 right-0 rounded-full border-2 border-white dark:border-gray-900 ${
            isOnline ? "bg-emerald-500" : "bg-gray-300 dark:bg-gray-600"
          }`}
          style={{ width: size * 0.28, height: size * 0.28 }}
        />
      )}
    </div>
  );
}
