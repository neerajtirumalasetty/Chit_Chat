import { Outlet, useParams } from "react-router-dom";
import Sidebar from "../components/chat/Sidebar";
import { useSocketListeners } from "../hooks/useSocketListeners";

export default function ChatLayout() {
  useSocketListeners();

  const { conversationId } = useParams();
  const showSidebarOnMobile = !conversationId;

  return (
    <div className="h-screen flex overflow-hidden bg-white dark:bg-gray-900 transition-theme">
      <div className={`${showSidebarOnMobile ? "flex" : "hidden"} sm:flex w-full sm:w-80 flex-shrink-0`}>
        <Sidebar />
      </div>
      <div className={`${showSidebarOnMobile ? "hidden" : "flex"} sm:flex flex-1`}>
        <Outlet />
      </div>
    </div>
  );
}
