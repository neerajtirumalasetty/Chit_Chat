export default function TypingIndicator() {
  return (
    <div className="flex items-center gap-1 px-4 py-2 animate-fade-in">
      <div className="flex gap-1 bg-gray-100 dark:bg-gray-800 rounded-full px-3 py-2">
        {[0, 1, 2].map((i) => (
          <span
            key={i}
            className="w-1.5 h-1.5 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce"
            style={{ animationDelay: `${i * 0.15}s` }}
          />
        ))}
      </div>
    </div>
  );
}
