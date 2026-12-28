import type { ReactNode } from "react";

export type Doc = { type?: string; text?: string; content?: Doc[]; attrs?: Record<string, unknown>; marks?: { type: string; attrs?: Record<string, unknown> }[] };

/** Renders saved editor JSON as React elements. Unknown nodes, unsafe links and outside images are dropped. */
function render(node: Doc, key: number): ReactNode {
  const children = node.content?.map(render);
  switch (node.type) {
    case "doc": return <div key={key} className="rich text-lg leading-8">{children}</div>;
    case "paragraph": return <p key={key}>{children}</p>;
    case "heading": return <h2 key={key}>{children}</h2>;
    case "bulletList": return <ul key={key}>{children}</ul>;
    case "orderedList": return <ol key={key}>{children}</ol>;
    case "listItem": return <li key={key}>{children}</li>;
    case "blockquote": return <blockquote key={key}>{children}</blockquote>;
    case "horizontalRule": return <hr key={key} />;
    case "hardBreak": return <br key={key} />;
    case "image": {
      const src = String(node.attrs?.src ?? "");
      const allowed = `${process.env.NEXT_PUBLIC_SUPABASE_URL}/storage/v1/object/public/article-media-public/`;
      return src.startsWith(allowed) ? <img key={key} src={src} alt="" loading="lazy" /> : null;
    }
    case "text": {
      let out: ReactNode = node.text;
      for (const m of node.marks ?? []) {
        const href = String(m.attrs?.href ?? "");
        if (m.type === "bold") out = <strong>{out}</strong>;
        else if (m.type === "italic") out = <em>{out}</em>;
        else if (m.type === "underline") out = <u>{out}</u>;
        else if (m.type === "strike") out = <s>{out}</s>;
        else if (m.type === "link" && /^(https?:|mailto:)/i.test(href)) out = <a href={href} target="_blank" rel="noopener noreferrer">{out}</a>;
      }
      return <span key={key}>{out}</span>;
    }
    default: return null;
  }
}

export function RichBody({ doc }: { doc: Doc }) {
  return render(doc, 0);
}
