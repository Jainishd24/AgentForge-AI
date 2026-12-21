import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource-variable/newsreader";
import "@fontsource-variable/newsreader/wght-italic.css";
import "./globals.css";
import { ThemeProvider } from "@/providers/ThemeProvider";

export const metadata: Metadata = {
  title: {
    default: "AgentForge AI · Chat with your documents",
    template: "%s | AgentForge AI",
  },
  description:
    "Ask questions about a PDF, follow page references and export a conversation with its sources. Built with Next.js, LangChain and OpenRouter.",
  authors: [{ name: "Jainish Devpura" }],
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="antialiased">
        <ThemeProvider>{children}</ThemeProvider>
      </body>
    </html>
  );
}
