import Link from "next/link";
import { cn } from "@/shared/ui/utils";
import type { QuestionLink } from "../assistant.types";

export const askPath = (question: string, after?: string) =>
  `/assistant?${new URLSearchParams({ q: question, ...(after ? { after } : {}) }).toString()}`;

// Questions to press instead of typing.
export function QuestionChips({ title, questions, className }: { title: string; questions: QuestionLink[]; className?: string }) {
  if (questions.length === 0) return null;
  return (
    <nav aria-label={title} className={className}>
      <p className="mb-2 text-sm text-muted-foreground">{title}</p>
      <ul className={cn("flex flex-wrap gap-2 text-sm")}>
        {questions.map((q) => (
          <li key={q.slug}>
            <Link
              href={askPath(q.question)}
              className="inline-flex min-h-10 items-center rounded-full border bg-background px-4 py-1.5 text-foreground no-underline transition-colors hover:border-primary hover:bg-accent"
            >
              {q.question}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
