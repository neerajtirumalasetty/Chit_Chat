import { format, isToday, isYesterday } from "date-fns";

export const formatMessageTime = (date) => format(new Date(date), "h:mm a");

export const formatConversationTimestamp = (date) => {
  const d = new Date(date);
  if (isToday(d)) return format(d, "h:mm a");
  if (isYesterday(d)) return "Yesterday";
  return format(d, "MMM d");
};

export const formatLastSeen = (date) => {
  if (!date) return "";
  const d = new Date(date);
  if (isToday(d)) return `last seen today at ${format(d, "h:mm a")}`;
  if (isYesterday(d)) return `last seen yesterday at ${format(d, "h:mm a")}`;
  return `last seen ${format(d, "MMM d")}`;
};
