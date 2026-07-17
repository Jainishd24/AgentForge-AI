import { Sparkles } from "lucide-react";

export default function Welcome() {
  const hour = new Date().getHours();

  let greeting = "Good Evening";

  if (hour < 12) greeting = "Good Morning";
  else if (hour < 18) greeting = "Good Afternoon";

  return (
    <section className="space-y-5">
      <div className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-sm text-blue-500">
        <Sparkles className="h-4 w-4" />
        AgentForge AI Workspace
      </div>

      <div>
        <div className="space-y-2">
  <p className="text-lg text-muted-foreground">
    {greeting},
  </p>

  <h1 className="text-5xl font-bold tracking-tight">
    <span className="bg-gradient-to-r from-blue-500 to-cyan-400 bg-clip-text text-transparent">
      Jainish 👋
    </span>
  </h1>
</div>

        <p className="mt-3 max-w-2xl text-muted-foreground">
          Research the web, analyze PDFs, generate code and collaborate with AI
          agents from one intelligent workspace.
        </p>
      </div>
    </section>
  );
}