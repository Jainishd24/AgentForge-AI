import Link from "next/link";

export const repo = "https://github.com/Jainishd24/AgentForge-AI";
export function Mark({ size = 34 }: { size?: number }) {
  return (
    <svg aria-hidden="true" width={size} height={size} viewBox="0 0 40 40">
      <rect width="40" height="40" rx="11" fill="#116657" />
      <path
        fill="#f2f9e4"
        d="M6 31 17.5 9h5L34 31h-7L20 16l-3.3 7H22l2.5 5h-10l-1.4 3Z"
      />
      <path d="M31 3q0 6 6 6-6 0-6 6 0-6-6-6 6 0 6-6Z" fill="#ffc576" />
    </svg>
  );
}
export function Brand() {
  return (
    <Link
      className="inline-flex items-center gap-2.5 text-xl font-bold tracking-[-.055em] whitespace-nowrap"
      href="/"
    >
      <Mark />
      AgentForge AI
    </Link>
  );
}
