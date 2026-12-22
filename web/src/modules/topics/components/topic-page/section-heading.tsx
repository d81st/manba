// The heading above each section of a topic page.
export function SectionHeading({ children }: { children: React.ReactNode }) {
  return <h2 className="mb-3 font-display text-2xl font-semibold">{children}</h2>;
}
