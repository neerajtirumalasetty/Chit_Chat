import { MessageCircle } from "lucide-react";

export default function EmptyState() {
  return (
    <div className="flex-1 flex flex-col items-center justify-center text-center px-6 bg-gray-50 dark:bg-gray-950 transition-theme">
      <div className="w-16 h-16 rounded-full bg-indigo-100 dark:bg-indigo-950 flex items-center justify-center mb-4">
        <MessageCircle className="text-indigo-500 dark:text-indigo-400" size={28} />
      </div>
      <h2 className="text-gray-700 dark:text-gray-300 font-medium">Select a conversation</h2>
      <p className="text-sm text-gray-400 dark:text-gray-500 mt-1">Choose a chat from the sidebar, or start a new one.</p>
    </div>
  );
}
