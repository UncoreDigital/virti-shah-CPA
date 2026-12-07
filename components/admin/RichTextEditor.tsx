"use client";

import { useEffect } from "react";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import Placeholder from "@tiptap/extension-placeholder";
import EditorToolbar from "@/components/admin/EditorToolbar";

interface RichTextEditorProps {
  value: string;
  onChange: (html: string) => void;
  disabled?: boolean;
  hasError?: boolean;
}

export default function RichTextEditor({
  value,
  onChange,
  disabled = false,
  hasError = false,
}: RichTextEditorProps) {
  const editor = useEditor({
    immediatelyRender: false,
    editable: !disabled,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [1, 2, 3],
        },
        link: false,
        underline: false,
      }),
      Underline,
      Link.configure({
        openOnClick: false,
        autolink: true,
        HTMLAttributes: {
          rel: "noopener noreferrer",
        },
      }),
      Image.configure({
        inline: false,
        allowBase64: false,
      }),
      TextAlign.configure({
        types: ["heading", "paragraph"],
      }),
      Placeholder.configure({
        placeholder:
          "Start writing your article here... Use headings, bullet lists, blockquotes, links, or images.",
      }),
    ],
    content: value || "",
    editorProps: {
      attributes: {
        class:
          "blog-prose min-h-[360px] px-5 py-4 focus:outline-none",
        "aria-label": "Blog post content editor",
      },
    },
    onUpdate: ({ editor: currentEditor }) => {
      onChange(currentEditor.getHTML());
    },
  });

  useEffect(() => {
    if (!editor) {
      return;
    }
    editor.setEditable(!disabled);
  }, [editor, disabled]);

  useEffect(() => {
    if (!editor) {
      return;
    }
    const currentHtml = editor.getHTML();
    if (value !== currentHtml) {
      editor.commands.setContent(value || "", { emitUpdate: false });
    }
  }, [editor, value]);

  return (
    <div
      className={`rounded-xl border bg-background overflow-hidden transition ${
        hasError
          ? "border-red-400 ring-1 ring-red-300"
          : "border-input focus-within:ring-2 focus-within:ring-gold focus-within:border-transparent"
      }`}
    >
      <EditorToolbar editor={editor} disabled={disabled} />
      {editor ? (
        <EditorContent editor={editor} />
      ) : (
        <div className="min-h-[360px] px-5 py-4 font-inter text-sm text-muted-foreground">
          Loading editor...
        </div>
      )}
    </div>
  );
}
