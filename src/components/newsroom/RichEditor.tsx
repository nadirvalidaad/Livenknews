"use client";
import Image from "@tiptap/extension-image";
import { useDictation } from "./useDictation";
import { EditorContent, useEditor, type JSONContent } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { useState } from "react";
import { photoUrl } from "@/lib/media";
import { uploadPhoto } from "@/lib/upload";

type Props = { language: "hi" | "en"; initial: JSONContent; userId: string; onChange: (json: JSONContent, text: string) => void; onUploading: (busy: boolean) => void };

export function RichEditor({ initial, userId, language, onChange, onUploading }: Props) {
  const [message, setMessage] = useState("");
  const editor = useEditor({
    extensions: [StarterKit.configure({ link: { openOnClick: false }, code: false, codeBlock: false }), Image],
    content: initial,
    immediatelyRender: false,
    shouldRerenderOnTransaction: true,
    editorProps: { attributes: { class: "rich min-h-72 p-3 focus:outline-none", "aria-label": "Story" } },
    onUpdate: ({ editor }) => onChange(editor.getJSON(), editor.getText({ blockSeparator: "\n\n" })),
  });
  const mic = useDictation(language, (text) => editor?.chain().focus().insertContent(text).run(), setMessage);
  if (!editor) return null;

  async function addPhoto(file: File) {
    onUploading(true);
    setMessage("Uploading photo…");
    try {
      const { path } = await uploadPhoto(userId, file);
      editor!.chain().focus().setImage({ src: photoUrl(path) }).createParagraphNear().run();
      setMessage("");
    } catch (e) {
      setMessage((e as Error).message);
    } finally {
      onUploading(false);
    }
  }

  function addLink() {
    const url = prompt("Link (https://…). Leave empty to remove.", editor!.getAttributes("link").href ?? "");
    if (url === null) return;
    const chain = editor!.chain().focus().extendMarkRange("link");
    if (url) chain.setLink({ href: url }).run();
    else chain.unsetLink().run();
  }

  const c = () => editor.chain().focus();
  const tools: [string, string, boolean, () => void][] = [
    ["B", "Bold", editor.isActive("bold"), () => c().toggleBold().run()],
    ["I", "Italic", editor.isActive("italic"), () => c().toggleItalic().run()],
    ["U", "Underline", editor.isActive("underline"), () => c().toggleUnderline().run()],
    ["H", "Heading", editor.isActive("heading", { level: 2 }), () => c().toggleHeading({ level: 2 }).run()],
    ["•", "Bullet list", editor.isActive("bulletList"), () => c().toggleBulletList().run()],
    ["1.", "Numbered list", editor.isActive("orderedList"), () => c().toggleOrderedList().run()],
    ["❝", "Quote", editor.isActive("blockquote"), () => c().toggleBlockquote().run()],
    ["🔗", "Link", editor.isActive("link"), addLink],
    ["↶", "Undo", false, () => c().undo().run()],
    ["↷", "Redo", false, () => c().redo().run()],
  ];
  const button = "min-h-11 min-w-11 rounded border border-line px-2 py-2 font-semibold";

  return (
    <div className="rounded border border-line bg-white">
      <div className="sticky top-[61px] z-10 flex flex-wrap gap-1 border-b border-line bg-paper p-1">
        {tools.map(([label, name, active, run]) => (
          <button key={name} type="button" aria-label={name} aria-pressed={active} onClick={run} className={`${button} ${active ? "bg-navy text-white" : ""}`}>{label}</button>
        ))}
        <button type="button" aria-pressed={mic.listening} onClick={mic.toggle} className={`${button} ${mic.listening ? "bg-accent text-white" : ""}`}>{mic.listening ? "■ रोकें" : "🎤 बोलें"}</button>
        <label className={`${button} cursor-pointer bg-accent text-white`}>
          + Photo
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only"
            onChange={(e) => { const f = e.target.files?.[0]; e.target.value = ""; if (f) void addPhoto(f); }} />
        </label>
      </div>
      {message && <p role="status" className="px-3 py-1 text-sm text-accent">{message}</p>}
      <EditorContent editor={editor} />
    </div>
  );
}
