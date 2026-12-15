import ChatScreen from "@/components/ChatScreen";

export default function EngineerMessagesPage() {
  return (
  <div className="bg-soft-waves min-h-screen">
    <div className="relative"> 
      <ChatScreen role="engineer" />
    </div>
  </div>
  );
}