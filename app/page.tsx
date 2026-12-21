import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  BookOpen,
  FileUp,
  ScanSearch,
  MessagesSquare,
} from "lucide-react";
import { Brand, repo } from "@/components/common/Brand";
import { ThemeToggle } from "@/components/common/ThemeToggle";
import { Preview } from "@/components/landing/Preview";

const steps = [
  {
    icon: FileUp,
    title: "Add a document",
    text: "Upload a PDF, Markdown or text file. Each document gets its own chat.",
  },
  {
    icon: ScanSearch,
    title: "Check the source",
    text: "Open the passages behind an answer and see exactly which PDF pages they came from.",
  },
  {
    icon: MessagesSquare,
    title: "Keep the conversation",
    text: "Ask follow-up questions, switch chats and export your answers with the original excerpts.",
  },
];

export default function Home() {
  return (
    <div className="home">
      <header className="wrap flex h-[84px] items-center justify-between border-b">
        <Brand />
        <nav className="flex items-center gap-3 text-sm font-semibold sm:gap-7">
          <a className="hidden hover:underline md:block" href="#how">
            How it works
          </a>
          <a
            className="hidden items-center gap-1 hover:underline sm:flex"
            href={repo}
            target="_blank"
            rel="noreferrer"
          >
            GitHub <ArrowUpRight size={16} />
          </a>
          <ThemeToggle />
          <Link href="/dashboard" className="top-link">
            <span className="hidden sm:inline">Open </span>Workspace
            <ArrowUpRight size={16} />
          </Link>
        </nav>
      </header>
      <main>
        <section className="hero wrap">
          <div>
            <div className="eyebrow">
              <span className="inline-block h-px w-7 bg-current" /> Document
              chat
            </div>
            <h1>
              Ask your PDFs.
              <br />
              <em>See the evidence.</em>
            </h1>
            <p className="hero-copy">
              Get answers from your documents, then check the exact passages and
              page numbers behind them.
            </p>
            <div className="hero-actions">
              <Link href="/dashboard" className="action">
                Open workspace <ArrowRight size={18} />
              </Link>
              <Link href="/dashboard?sample=wind" className="action sample">
                <BookOpen size={18} />
                Try a sample PDF
              </Link>
            </div>
            <p className="mt-5 text-sm text-muted-foreground">
              No sign-up required · PDF, TXT and Markdown
            </p>
          </div>
          <Preview />
        </section>
        <section
          id="how"
          className="wrap grid gap-7 border-y py-10 md:grid-cols-3 md:gap-10"
        >
          {steps.map(({ icon: Icon, title, text }, i) => (
            <article key={title} className="flex items-start gap-4">
              <span className={"step-icon tone-" + i}>
                <Icon size={21} />
              </span>
              <div>
                <h2 className="mb-1.5 text-[17px] leading-6 font-bold tracking-tight">
                  {title}
                </h2>
                <p className="text-[14px] leading-[1.65] text-muted-foreground">
                  {text}
                </p>
              </div>
            </article>
          ))}
        </section>
      </main>
      <footer className="wrap flex flex-wrap items-center justify-between gap-4 py-7 text-sm text-muted-foreground">
        <span>
          Built by{" "}
          <a
            className="font-semibold text-foreground hover:underline"
            href="https://github.com/Jainishd24"
          >
            Jainish Devpura
          </a>
        </span>
        <span className="hidden sm:block">
          Next.js · LangChain · OpenRouter
        </span>
        <a
          href={repo}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 font-semibold text-foreground hover:underline"
        >
          View on GitHub <ArrowUpRight size={15} />
        </a>
      </footer>
    </div>
  );
}
