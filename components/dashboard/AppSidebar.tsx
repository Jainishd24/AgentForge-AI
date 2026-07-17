"use client";

import { Bot, MessageSquare, FileText, Search, Settings } from "lucide-react";
import Link from "next/link";
import { useChatStore } from "@/store/chatStore";
import { useAgentStore } from "@/store/agentStore";
import { useDocumentStore } from "@/store/documentStore";

import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { Plus } from "lucide-react";
const items = [
  {
    title: "Chat",
    url: "/dashboard",
    icon: MessageSquare,
  },
  {
    title: "Research",
    url: "/dashboard/research",
    icon: Search,
  },
  {
    title: "Documents",
    url: "/dashboard/documents",
    icon: FileText,
  },
  {
    title: "Settings",
    url: "/dashboard/settings",
    icon: Settings,
  },
];

export default function AppSidebar() {

  const clearMessages = useChatStore((state) => state.clearMessages);
  const resetAgents = useAgentStore((state) => state.resetAgents);
  const clearDocument = useDocumentStore((state) => state.clearDocument);

function handleNewChat() {
  console.log("NEW CHAT CLICKED");

  clearMessages();
  resetAgents();
  clearDocument();
}

  return (
    <Sidebar>
      <SidebarHeader className="p-4">
        <Link
          href="/"
          className="flex items-center gap-2 text-lg font-bold"
        >
          <Bot className="h-6 w-6 text-blue-500" />
          AgentForge AI
        </Link>
      </SidebarHeader>

      <SidebarContent>  
      <div className="p-3">
        <Button
  className="w-full justify-start gap-2"
  onClick={handleNewChat}
>
          <Plus className="h-4 w-4" />
         New Chat
        </Button>
        <div className="py-3">
          <Separator />
        </div>
      </div>
        <SidebarGroup>
          <SidebarGroupLabel>Workspace</SidebarGroupLabel>

          <SidebarGroupContent>
            <SidebarMenu>
              {items.map((item) => (
                <SidebarMenuItem key={item.title}>
                  <Link href={item.url}>
  <SidebarMenuButton>
    <item.icon className="h-4 w-4" />
    <span>{item.title}</span>
  </SidebarMenuButton>
</Link>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
      </SidebarContent>
    </Sidebar>
  );
}