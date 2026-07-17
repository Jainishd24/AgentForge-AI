"use client";

import { Brain, Globe, FileText, Code2 } from "lucide-react";
import { usePromptStore } from "@/store/promptStore";

const prompts = [
  {
    icon: Brain,
    title: "Research Startup",
    subtitle: "Analyze OpenAI's latest products",
    prompt:
      "Research OpenAI's newest AI products. Explain the latest releases, features, pricing, competitors and future roadmap.",
  },
  {
    icon: Globe,
    title: "AI News",
    subtitle: "Today's biggest AI updates",
    prompt:
      "Give me today's most important AI news with summaries and links if available.",
  },
  {
    icon: FileText,
    title: "Summarize PDF",
    subtitle: "Upload and chat with documents",
    prompt:
      "Summarize the uploaded PDF into concise bullet points and highlight the key insights.",
  },
  {
    icon: Code2,
    title: "Generate Code",
    subtitle: "Build React, Next.js & Node apps",
    prompt:
      "Create a modern React Login Page using Tailwind CSS with email/password validation and responsive design.",
  },
];

export default function PromptCards() {
  const setPrompt = usePromptStore((state) => state.setPrompt);

  return (
    <div>
      <h2 className="mb-4 text-lg font-semibold">
        Suggested Tasks
      </h2>

      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        {prompts.map((item) => (
          <button
            key={item.title}
            onClick={() => setPrompt(item.prompt)}
            className="rounded-2xl border bg-card p-5 transition-all duration-300 hover:-translate-y-1 hover:border-blue-500 hover:shadow-xl"
          >
            <div className="mb-5 flex h-12 w-12 items-center justify-center rounded-xl bg-blue-500/10">
              <item.icon className="h-6 w-6 text-blue-600" />
            </div>

            <h3 className="font-semibold">
              {item.title}
            </h3>

            <p className="mt-2 text-sm text-muted-foreground">
              {item.subtitle}
            </p>
          </button>
        ))}
      </div>
    </div>
  );
}