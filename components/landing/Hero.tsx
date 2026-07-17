"use client";

import { motion } from "framer-motion";
import { Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import Link from "next/link";

export default function Hero() {
  return (
    <section className="relative overflow-hidden">
      <div className="absolute inset-0 -z-10 bg-gradient-to-b from-blue-500/10 via-transparent to-transparent" />

      <div className="mx-auto flex min-h-[85vh] max-w-7xl flex-col items-center justify-center px-6 text-center">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-6 flex items-center gap-2 rounded-full border bg-background/60 px-4 py-2 backdrop-blur"
        >
          <Sparkles className="h-4 w-4 text-blue-500" />
          <span className="text-sm">
            Powered by OpenAI • LangGraph • Next.js
          </span>
        </motion.div>

        <motion.h1
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2 }}
          className="max-w-5xl text-5xl font-extrabold tracking-tight md:text-7xl"
        >
          Build with
          <span className="bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
            {" "}
            Multiple AI Agents
          </span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.4 }}
          className="mt-8 max-w-3xl text-lg text-muted-foreground md:text-xl"
        >
          AgentForge AI helps you research faster, chat with documents,
          generate reports, and collaborate with multiple AI agents in one
          intelligent workspace.
        </motion.p>

        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.6 }}
          className="mt-10 flex flex-wrap items-center justify-center gap-4"
        >
          <Link href="/dashboard">
  <Button>
    Start Building →
  </Button>
</Link>

          <a
  href="https://github.com/Jainishd24/AgentForge-AI"
  target="_blank"
  rel="noopener noreferrer"
>
  <Button variant="outline">
    View GitHub
  </Button>
</a>
        </motion.div>
      </div>
    </section>
  );
}