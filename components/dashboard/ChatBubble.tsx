"use client";

import { Bot, User, Copy, Check } from "lucide-react";
import { ChatMessage } from "@/types/chat";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { useState } from "react";
import CodeBlock from "./CodeBlock";

interface Props {
  message: ChatMessage;
}

export default function ChatBubble({ message }: Props) {
  const isUser = message.role === "user";

  const [copied, setCopied] = useState(false);

  async function copyMessage() {
    await navigator.clipboard.writeText(message.content);

    setCopied(true);

    setTimeout(() => {
      setCopied(false);
    }, 2000);
  }

  return (
    <div
      className={`flex ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      <div
        className={`flex max-w-4xl gap-3 ${
          isUser ? "flex-row-reverse" : ""
        }`}
      >
        {/* Avatar */}

        <div className="mt-1 rounded-full border p-2">
          {isUser ? (
            <User size={18} />
          ) : (
            <Bot size={18} />
          )}
        </div>

        {/* Bubble */}

        <div
          className={`relative rounded-2xl px-5 py-4 shadow-sm ${
            isUser
              ? "bg-blue-600 text-white"
              : "bg-zinc-100 dark:bg-zinc-900"
          }`}
        >
          {!isUser && (
            <button
              onClick={copyMessage}
              className="absolute right-3 top-3 rounded p-1 hover:bg-zinc-200 dark:hover:bg-zinc-800"
            >
              {copied ? (
                <Check size={16} />
              ) : (
                <Copy size={16} />
              )}
            </button>
          )}

          <div className="prose prose-sm dark:prose-invert max-w-none">
            <ReactMarkdown
  remarkPlugins={[remarkGfm]}
  components={{
    code(props) {
      const { children, className } = props;

      const match = /language-(\w+)/.exec(className || "");

      const code = String(children).replace(/\n$/, "");

      if (match) {
        return (
          <CodeBlock
            language={match[1]}
            value={code}
          />
        );
      }

      return (
        <code className="rounded bg-zinc-200 px-1 py-0.5 dark:bg-zinc-800">
          {children}
        </code>
      );
    },
  }}
>
  {message.content}
</ReactMarkdown>
          </div>

          <p className="mt-3 text-xs opacity-60">
            {new Date(message.createdAt).toLocaleTimeString([], {
              hour: "2-digit",
              minute: "2-digit",
            })}
          </p>
        </div>
      </div>
    </div>
  );
}