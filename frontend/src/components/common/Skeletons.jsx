export function ConversationSkeleton() {
  return (
    <div className="flex items-center gap-3 px-4 py-3 animate-pulse">
      <div className="w-12 h-12 rounded-full bg-gray-200 dark:bg-gray-700" />
      <div className="flex-1 space-y-2">
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-2/3" />
        <div className="h-3 bg-gray-200 dark:bg-gray-700 rounded w-1/2" />
      </div>
    </div>
  );
}

export function MessageSkeleton({ align = "left" }) {
  return (
    <div className={`flex ${align === "right" ? "justify-end" : "justify-start"} px-4 py-1 animate-pulse`}>
      <div className={`h-10 bg-gray-200 dark:bg-gray-700 rounded-2xl ${align === "right" ? "w-1/3" : "w-1/2"}`} />
    </div>
  );
}
