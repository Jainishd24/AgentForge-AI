"use client";

import { Bot } from "lucide-react";

import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface AgentSelectorProps {
  value: string;
  onChange: (value: string) => void;
}

export default function AgentSelector({
  value,
  onChange,
}: AgentSelectorProps) {
  return (
    <Select
      value={value}
      onValueChange={(value) => {
        if (value) {
          onChange(value);
        }
      }}
    >
      <SelectTrigger className="w-64">
        <div className="flex items-center gap-2">
          <Bot className="h-4 w-4 text-blue-500" />
          <SelectValue />
        </div>
      </SelectTrigger>

      <SelectContent>
        <SelectItem value="planner">🧠 Planner Agent</SelectItem>
        <SelectItem value="research">🌍 Research Agent</SelectItem>
        <SelectItem value="developer">💻 Developer Agent</SelectItem>
        <SelectItem value="reviewer">✅ Reviewer Agent</SelectItem>
      </SelectContent>
    </Select>
  );
}