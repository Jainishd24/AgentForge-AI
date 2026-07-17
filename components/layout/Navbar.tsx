import Link from "next/link";
import { Bot } from "lucide-react";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/common/ThemeToggle";

export default function Navbar() {
  return (
    <header className="sticky top-0 z-50 w-full border-b bg-background/80 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-6">
        <Link
          href="/"
          className="flex items-center gap-2 font-bold text-xl"
        >
          <Bot className="h-7 w-7 text-blue-500" />
          AgentForge AI
        </Link>

        <nav className="hidden gap-8 md:flex">
          <Link
            href="#features"
            className="text-sm font-medium hover:text-blue-500 transition-colors"
          >
            Features
          </Link>

          <Link
            href="#about"
            className="text-sm font-medium hover:text-blue-500 transition-colors"
          >
            About
          </Link>

          <Link
            href="#contact"
            className="text-sm font-medium hover:text-blue-500 transition-colors"
          >
            Contact
          </Link>
        </nav>

        <div className="flex items-center gap-3">
          <ThemeToggle />

          <Button>Get Started</Button>
        </div>
      </div>
    </header>
  );
}