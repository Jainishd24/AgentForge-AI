export default function Footer() {
  return (
    <footer className="border-t py-8">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-6">
        <p className="text-sm text-muted-foreground">
          © {new Date().getFullYear()} AgentForge AI
        </p>

        <p className="text-sm text-muted-foreground">
          Built with ❤️ using Next.js & OpenAI
        </p>
      </div>
    </footer>
  );
}