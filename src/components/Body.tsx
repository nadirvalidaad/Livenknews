// Plain-text formatting: blank line = new paragraph, "## " = subheading, "> " = quote, "- " = list.
export function Body({ text }: { text: string }) {
  return (
    <div className="space-y-4 text-lg leading-8">
      {text.replace(/\r/g, "").split(/\n\s*\n/).filter((b) => b.trim()).map((block, i) => {
        const b = block.trim();
        if (b.startsWith("## ")) return <h2 key={i} className="pt-2 text-2xl">{b.slice(3)}</h2>;
        if (b.startsWith("> ")) return <blockquote key={i} className="whitespace-pre-line border-l-4 border-accent pl-4 font-semibold">{b.replace(/^> ?/gm, "")}</blockquote>;
        const lines = b.split("\n");
        if (lines.every((l) => l.startsWith("- "))) return <ul key={i} className="list-disc pl-6">{lines.map((l, j) => <li key={j}>{l.slice(2)}</li>)}</ul>;
        return <p key={i} className="whitespace-pre-line">{b}</p>;
      })}
    </div>
  );
}
