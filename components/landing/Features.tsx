import {
  Bot,
  FileText,
  Search,
  Brain,
} from "lucide-react";

const features = [
  {
    icon: Bot,
    title: "Multi-Agent AI",
    description:
      "Planner, Researcher, Writer and Reviewer agents working together.",
  },
  {
    icon: FileText,
    title: "Document Intelligence",
    description:
      "Upload PDFs and chat with your documents using RAG.",
  },
  {
    icon: Search,
    title: "Live Web Research",
    description:
      "Search the web and combine results with AI reasoning.",
  },
  {
    icon: Brain,
    title: "Smart Reports",
    description:
      "Generate structured research reports with citations.",
  },
];

export default function Features() {
  return (
    <section
      id="features"
      className="mx-auto max-w-7xl px-6 py-24"
    >
      <div className="mb-16 text-center">
        <h2 className="text-4xl font-bold">
          Everything you need for AI Research
        </h2>

        <p className="mt-4 text-muted-foreground">
          Powerful tools designed for developers, researchers and students.
        </p>
      </div>

      <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-4">
        {features.map((feature) => (
          <div
            key={feature.title}
            className="rounded-2xl border bg-card p-6 transition hover:-translate-y-2 hover:shadow-xl"
          >
            <feature.icon className="mb-5 h-10 w-10 text-blue-500" />

            <h3 className="mb-2 text-xl font-semibold">
              {feature.title}
            </h3>

            <p className="text-sm text-muted-foreground">
              {feature.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  );
}