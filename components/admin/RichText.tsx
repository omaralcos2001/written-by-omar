"use client";
import { useEffect, useRef, useState } from "react";
import { EditorContent, useEditor, useEditorState, type Editor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Image from "@tiptap/extension-image";
import Placeholder from "@tiptap/extension-placeholder";
import { uploadImage } from "@/lib/upload";

type Props = {
  html: string;
  onChange: (html: string) => void;
  folder: string;
  labelledBy?: string;
  label?: string;
  placeholder?: string;
};

export function RichText({ html, onChange, folder, labelledBy, label, placeholder }: Props) {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const change = useRef(onChange);
  useEffect(() => { change.current = onChange; });
  const addImages = useRef<(files: File[]) => void>(() => {});

  const editor = useEditor({
    immediatelyRender: false,
    content: html,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2, 3] },
        code: false,
        codeBlock: false,
        link: { openOnClick: false, defaultProtocol: "https", protocols: ["http", "https", "mailto"] },
      }),
      Image,
      Placeholder.configure({ placeholder: placeholder ?? "" }),
    ],
    editorProps: {
      attributes: {
        class: "prose",
        role: "textbox",
        "aria-multiline": "true",
        ...(labelledBy ? { "aria-labelledby": labelledBy } : { "aria-label": label ?? "Text" }),
      },
      handlePaste: (_view, event) => {
        const files = imagesIn(event.clipboardData?.files);
        // Text copied from Word also carries a picture of itself: prefer the text.
        if (!files.length || event.clipboardData?.getData("text/plain")) return false;
        addImages.current(files);
        return true;
      },
      handleDrop: (_view, event, _slice, moved) => {
        const files = moved ? [] : imagesIn(event.dataTransfer?.files);
        if (!files.length) return false;
        event.preventDefault();
        addImages.current(files);
        return true;
      },
    },
    onUpdate: ({ editor }) => change.current(editor.getHTML()),
  });

  useEffect(() => {
    addImages.current = async (files) => {
      setUploading(true);
      setError("");
      try {
        for (const file of files) {
          const { url, width, height } = await uploadImage(file, folder);
          editor?.chain().focus().setImage({ src: url, alt: "", width, height }).run();
        }
      } catch (e) {
        setError(e instanceof Error ? e.message : "The image didn't upload. Try again.");
      }
      setUploading(false);
    };
  }, [editor, folder]);

  if (!editor) return <div className="editor editor-loading" />;
  return (
    <div className="editor">
      <Toolbar editor={editor} uploading={uploading} addImages={(files) => addImages.current(files)} setError={setError} />
      {error && <p role="alert" className="error">{error}</p>}
      <EditorContent editor={editor} />
    </div>
  );
}

const imagesIn = (list?: FileList | null) => [...(list ?? [])].filter((f) => f.type.startsWith("image/"));

type ToolbarProps = {
  editor: Editor;
  uploading: boolean;
  addImages: (files: File[]) => void;
  setError: (message: string) => void;
};

function Toolbar({ editor, uploading, addImages, setError }: ToolbarProps) {
  const on = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      bold: e.isActive("bold"),
      italic: e.isActive("italic"),
      underline: e.isActive("underline"),
      h2: e.isActive("heading", { level: 2 }),
      quote: e.isActive("blockquote"),
      list: e.isActive("bulletList"),
      link: e.isActive("link"),
      image: e.isActive("image"),
      alt: (e.getAttributes("image").alt as string) ?? "",
      undo: e.can().undo(),
      redo: e.can().redo(),
      empty: e.state.selection.empty,
    }),
  });
  const chain = () => editor.chain().focus();

  function editLink() {
    if (on.link) return chain().unsetLink().run();
    const url = window.prompt("Address to link to", "https://");
    if (!url || url === "https://") return;
    if (!chain().extendMarkRange("link").setLink({ href: url }).run()) {
      setError("That address can't be used as a link. It should start with https://");
    }
  }

  const tool = (name: string, face: React.ReactNode, run: () => void, active?: boolean, disabled?: boolean) => (
    <button type="button" title={name} aria-label={name} aria-pressed={active} disabled={disabled} onClick={run}>
      {face}
    </button>
  );

  return (
    <>
      <div className="editor-tools" role="toolbar" aria-label="Formatting">
        {tool("Bold", <b>B</b>, () => chain().toggleBold().run(), on.bold)}
        {tool("Italic", <i>I</i>, () => chain().toggleItalic().run(), on.italic)}
        {tool("Underline", <u>U</u>, () => chain().toggleUnderline().run(), on.underline)}
        {tool("Heading", "Heading", () => chain().toggleHeading({ level: 2 }).run(), on.h2)}
        {tool("Quote", "Quote", () => chain().toggleBlockquote().run(), on.quote)}
        {tool("List", "List", () => chain().toggleBulletList().run(), on.list)}
        {tool("Scene break", "Scene break", () => chain().setHorizontalRule().run())}
        {tool(on.link ? "Remove link" : "Link", on.link ? "Remove link" : "Link", editLink, on.link, !on.link && on.empty)}
        <label className={uploading ? "tool busy" : "tool"}>
          {uploading ? "Uploading…" : "Image"}
          <input type="file" accept="image/*" multiple className="visually-hidden" disabled={uploading}
            onChange={(e) => {
              const files = imagesIn(e.target.files);
              e.target.value = "";
              if (files.length) addImages(files);
            }} />
        </label>
        {tool("Undo", "Undo", () => chain().undo().run(), undefined, !on.undo)}
        {tool("Redo", "Redo", () => chain().redo().run(), undefined, !on.redo)}
      </div>
      {on.image && (
        <label className="editor-alt">
          Describe this image for readers who can’t see it
          <input value={on.alt} onChange={(e) => editor.commands.updateAttributes("image", { alt: e.target.value })} />
        </label>
      )}
    </>
  );
}
