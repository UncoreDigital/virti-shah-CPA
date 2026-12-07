"use client";

import { useEffect, useRef, useState, type ChangeEvent } from "react";
import type { Editor } from "@tiptap/react";
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  Heading1,
  Heading2,
  Heading3,
  ImagePlus,
  Italic,
  Link2,
  Link2Off,
  List,
  ListOrdered,
  Loader2,
  Minus,
  Pilcrow,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
  X,
} from "lucide-react";
import { uploadBlogImage } from "@/lib/blog/upload-client";
import { cn } from "@/lib/utils";

interface EditorToolbarProps {
  editor: Editor | null;
  disabled?: boolean;
}

function isSafeLinkUrl(raw: string): boolean {
  const trimmed = raw.trim();
  if (!trimmed) {
    return false;
  }
  return /^(https?:\/\/|mailto:|\/)/i.test(trimmed);
}

export default function EditorToolbar({
  editor,
  disabled = false,
}: EditorToolbarProps) {
  const [, setTick] = useState(0);
  const [linkPanelOpen, setLinkPanelOpen] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkNewTab, setLinkNewTab] = useState(true);
  const [linkError, setLinkError] = useState("");

  const [imagePanelOpen, setImagePanelOpen] = useState(false);
  const [imageAlt, setImageAlt] = useState("");
  const [imageUrlInput, setImageUrlInput] = useState("");
  const [isUploadingImage, setIsUploadingImage] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [imageError, setImageError] = useState("");
  const imageFileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!editor) {
      return;
    }

    const onUpdate = () => setTick((t) => (t + 1) % 10000);
    editor.on("transaction", onUpdate);
    editor.on("selectionUpdate", onUpdate);

    return () => {
      editor.off("transaction", onUpdate);
      editor.off("selectionUpdate", onUpdate);
    };
  }, [editor]);

  if (!editor) {
    return null;
  }

  const buttonClass = (active: boolean) =>
    cn(
      "inline-flex items-center justify-center w-8 h-8 rounded-md text-xs font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed",
      active
        ? "bg-primary text-primary-foreground shadow-sm"
        : "text-slate hover:text-primary hover:bg-muted"
    );

  const openLinkPanel = () => {
    setImagePanelOpen(false);
    setLinkError("");
    const previousHref = editor.getAttributes("link").href;
    const previousTarget = editor.getAttributes("link").target;
    setLinkUrl(typeof previousHref === "string" ? previousHref : "https://");
    setLinkNewTab(previousTarget !== undefined ? previousTarget === "_blank" : true);
    setLinkPanelOpen((prev) => !prev);
  };

  const applyLink = () => {
    const trimmed = linkUrl.trim();
    if (!isSafeLinkUrl(trimmed)) {
      setLinkError("Enter a valid URL starting with https://, http://, mailto:, or /");
      return;
    }

    editor
      .chain()
      .focus()
      .extendMarkRange("link")
      .setLink({
        href: trimmed,
        target: linkNewTab ? "_blank" : null,
        rel: linkNewTab ? "noopener noreferrer" : null,
      })
      .run();

    setLinkPanelOpen(false);
    setLinkError("");
  };

  const removeLink = () => {
    editor.chain().focus().extendMarkRange("link").unsetLink().run();
    setLinkPanelOpen(false);
    setLinkError("");
  };

  const openImagePanel = () => {
    setLinkPanelOpen(false);
    setImageError("");
    setImageAlt("");
    setImageUrlInput("");
    setImagePanelOpen((prev) => !prev);
  };

  const handleImageFileSelect = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || disabled || isUploadingImage) {
      return;
    }

    setImageError("");
    setUploadProgress(0);
    setIsUploadingImage(true);

    try {
      const result = await uploadBlogImage(file, "content", (percent) => {
        setUploadProgress(percent);
      });
      editor
        .chain()
        .focus()
        .setImage({
          src: result.url,
          alt: imageAlt.trim() || file.name.replace(/\.[^.]+$/, ""),
        })
        .run();
      setImagePanelOpen(false);
      setImageAlt("");
    } catch (error) {
      setImageError(
        error instanceof Error ? error.message : "Failed to upload image."
      );
    } finally {
      setIsUploadingImage(false);
      if (imageFileInputRef.current) {
        imageFileInputRef.current.value = "";
      }
    }
  };

  const insertImageByUrl = () => {
    const trimmed = imageUrlInput.trim();
    if (!/^https?:\/\//i.test(trimmed)) {
      setImageError("Enter a valid image URL starting with https:// or http://");
      return;
    }

    editor
      .chain()
      .focus()
      .setImage({
        src: trimmed,
        alt: imageAlt.trim() || "Article image",
      })
      .run();
    setImagePanelOpen(false);
    setImageUrlInput("");
    setImageAlt("");
    setImageError("");
  };

  const Divider = () => <span className="h-5 w-px bg-border mx-0.5" aria-hidden="true" />;

  return (
    <div className="border-b border-border bg-muted/40">
      <div
        role="toolbar"
        aria-label="Article formatting toolbar"
        className="px-3 py-2 flex flex-wrap items-center gap-1"
      >
        {/* Text structure */}
        <button
          type="button"
          onClick={() => editor.chain().focus().setParagraph().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("paragraph")}
          title="Paragraph"
          aria-label="Paragraph"
          className={buttonClass(editor.isActive("paragraph"))}
        >
          <Pilcrow className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()}
          disabled={disabled}
          aria-pressed={editor.isActive("heading", { level: 1 })}
          title="Heading 1"
          aria-label="Heading 1"
          className={buttonClass(editor.isActive("heading", { level: 1 }))}
        >
          <Heading1 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()}
          disabled={disabled}
          aria-pressed={editor.isActive("heading", { level: 2 })}
          title="Heading 2"
          aria-label="Heading 2"
          className={buttonClass(editor.isActive("heading", { level: 2 }))}
        >
          <Heading2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()}
          disabled={disabled}
          aria-pressed={editor.isActive("heading", { level: 3 })}
          title="Heading 3"
          aria-label="Heading 3"
          className={buttonClass(editor.isActive("heading", { level: 3 }))}
        >
          <Heading3 className="w-4 h-4" />
        </button>

        <Divider />

        {/* Inline marks */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBold().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("bold")}
          title="Bold"
          aria-label="Bold"
          className={buttonClass(editor.isActive("bold"))}
        >
          <Bold className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleItalic().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("italic")}
          title="Italic"
          aria-label="Italic"
          className={buttonClass(editor.isActive("italic"))}
        >
          <Italic className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("underline")}
          title="Underline"
          aria-label="Underline"
          className={buttonClass(editor.isActive("underline"))}
        >
          <Underline className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleStrike().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("strike")}
          title="Strikethrough"
          aria-label="Strikethrough"
          className={buttonClass(editor.isActive("strike"))}
        >
          <Strikethrough className="w-4 h-4" />
        </button>

        <Divider />

        {/* Lists & blocks */}
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("bulletList")}
          title="Bullet list"
          aria-label="Bullet list"
          className={buttonClass(editor.isActive("bulletList"))}
        >
          <List className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("orderedList")}
          title="Numbered list"
          aria-label="Numbered list"
          className={buttonClass(editor.isActive("orderedList"))}
        >
          <ListOrdered className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
          disabled={disabled}
          aria-pressed={editor.isActive("blockquote")}
          title="Blockquote"
          aria-label="Blockquote"
          className={buttonClass(editor.isActive("blockquote"))}
        >
          <Quote className="w-4 h-4" />
        </button>

        <Divider />

        {/* Alignment */}
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("left").run()}
          disabled={disabled}
          aria-pressed={editor.isActive({ textAlign: "left" })}
          title="Align left"
          aria-label="Align left"
          className={buttonClass(editor.isActive({ textAlign: "left" }))}
        >
          <AlignLeft className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("center").run()}
          disabled={disabled}
          aria-pressed={editor.isActive({ textAlign: "center" })}
          title="Align center"
          aria-label="Align center"
          className={buttonClass(editor.isActive({ textAlign: "center" }))}
        >
          <AlignCenter className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setTextAlign("right").run()}
          disabled={disabled}
          aria-pressed={editor.isActive({ textAlign: "right" })}
          title="Align right"
          aria-label="Align right"
          className={buttonClass(editor.isActive({ textAlign: "right" }))}
        >
          <AlignRight className="w-4 h-4" />
        </button>

        <Divider />

        {/* Links, images, divider */}
        <button
          type="button"
          onClick={openLinkPanel}
          disabled={disabled}
          aria-pressed={editor.isActive("link") || linkPanelOpen}
          title="Insert or edit link"
          aria-label="Insert or edit link"
          className={buttonClass(editor.isActive("link") || linkPanelOpen)}
        >
          <Link2 className="w-4 h-4" />
        </button>
        {editor.isActive("link") && (
          <button
            type="button"
            onClick={removeLink}
            disabled={disabled}
            title="Remove link"
            aria-label="Remove link"
            className={buttonClass(false)}
          >
            <Link2Off className="w-4 h-4" />
          </button>
        )}
        <button
          type="button"
          onClick={openImagePanel}
          disabled={disabled}
          aria-pressed={imagePanelOpen}
          title="Insert image"
          aria-label="Insert image"
          className={buttonClass(imagePanelOpen)}
        >
          <ImagePlus className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
          disabled={disabled}
          title="Horizontal divider"
          aria-label="Horizontal divider"
          className={buttonClass(false)}
        >
          <Minus className="w-4 h-4" />
        </button>

        <Divider />

        {/* History */}
        <button
          type="button"
          onClick={() => editor.chain().focus().undo().run()}
          disabled={disabled || !editor.can().undo()}
          title="Undo"
          aria-label="Undo"
          className={buttonClass(false)}
        >
          <Undo2 className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => editor.chain().focus().redo().run()}
          disabled={disabled || !editor.can().redo()}
          title="Redo"
          aria-label="Redo"
          className={buttonClass(false)}
        >
          <Redo2 className="w-4 h-4" />
        </button>
      </div>

      {/* Inline Link Panel */}
      {linkPanelOpen && (
        <div className="px-4 py-3 border-t border-border bg-card space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="font-inter text-xs font-semibold text-primary">
              Insert / Edit Link
            </span>
            <button
              type="button"
              onClick={() => setLinkPanelOpen(false)}
              aria-label="Close link panel"
              className="p-1 text-muted-foreground hover:text-primary"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="url"
              value={linkUrl}
              onChange={(e) => setLinkUrl(e.target.value)}
              placeholder="https://example.com"
              className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 font-inter text-sm focus:outline-none focus:ring-2 focus:ring-gold"
            />
            <button
              type="button"
              onClick={applyLink}
              className="rounded-lg bg-primary px-4 py-1.5 font-inter text-xs font-semibold text-primary-foreground hover:bg-navy-light transition-colors"
            >
              Apply Link
            </button>
          </div>
          <label className="inline-flex items-center gap-2 font-inter text-xs text-slate cursor-pointer">
            <input
              type="checkbox"
              checked={linkNewTab}
              onChange={(e) => setLinkNewTab(e.target.checked)}
              className="rounded border-input text-primary focus:ring-gold"
            />
            Open link in a new tab
          </label>
          {linkError && (
            <p className="font-inter text-xs text-red-600">{linkError}</p>
          )}
        </div>
      )}

      {/* Inline Image Upload / Insert Panel */}
      {imagePanelOpen && (
        <div className="px-4 py-3 border-t border-border bg-card space-y-3">
          <div className="flex items-center justify-between gap-2">
            <span className="font-inter text-xs font-semibold text-primary">
              Insert Image into Article
            </span>
            <button
              type="button"
              onClick={() => setImagePanelOpen(false)}
              disabled={isUploadingImage}
              aria-label="Close image panel"
              className="p-1 text-muted-foreground hover:text-primary"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <input
            type="text"
            value={imageAlt}
            onChange={(e) => setImageAlt(e.target.value)}
            disabled={isUploadingImage}
            placeholder="Image alt text (optional, recommended for accessibility)"
            className="w-full rounded-lg border border-input bg-background px-3 py-1.5 font-inter text-sm focus:outline-none focus:ring-2 focus:ring-gold"
          />

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <input
              ref={imageFileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
              onChange={handleImageFileSelect}
              disabled={isUploadingImage}
              className="sr-only"
              id="tiptap-inline-image-upload"
            />
            <button
              type="button"
              onClick={() => imageFileInputRef.current?.click()}
              disabled={isUploadingImage}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-primary px-4 py-2 font-inter text-xs font-semibold text-primary-foreground hover:bg-navy-light transition-colors disabled:opacity-60"
            >
              {isUploadingImage ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  Uploading {uploadProgress}%
                </>
              ) : (
                <>
                  <ImagePlus className="w-3.5 h-3.5" />
                  Upload Image
                </>
              )}
            </button>
            <span className="font-inter text-xs text-muted-foreground">
              or paste URL:
            </span>
            <div className="flex flex-1 gap-2">
              <input
                type="url"
                value={imageUrlInput}
                onChange={(e) => setImageUrlInput(e.target.value)}
                disabled={isUploadingImage}
                placeholder="https://..."
                className="flex-1 rounded-lg border border-input bg-background px-3 py-1.5 font-inter text-sm focus:outline-none focus:ring-2 focus:ring-gold"
              />
              <button
                type="button"
                onClick={insertImageByUrl}
                disabled={isUploadingImage}
                className="rounded-lg border border-border bg-background px-3 py-1.5 font-inter text-xs font-semibold text-primary hover:bg-muted transition-colors"
              >
                Insert
              </button>
            </div>
          </div>

          {imageError && (
            <p className="font-inter text-xs text-red-600">{imageError}</p>
          )}
        </div>
      )}
    </div>
  );
}
