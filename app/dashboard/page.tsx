import Welcome from "@/components/dashboard/Welcome";
import PromptCards from "@/components/dashboard/PromptCards";
import ChatWindow from "@/components/dashboard/ChatWindow";
import AgentPanel from "@/components/dashboard/AgentPanel";
import FileUpload from "@/components/dashboard/upload/FileUpload";

export default function DashboardPage() {
  return (
    <div className="mx-auto flex max-w-[1400px] flex-col gap-8 px-6">

      <Welcome />

      <PromptCards />

      <FileUpload />

      <AgentPanel />

      <ChatWindow />

    </div>
  );
}