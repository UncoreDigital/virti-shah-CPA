"use client";

import { useEffect, useState } from "react";
import { AlertCircle, Loader2, Trash2, X } from "lucide-react";

interface DeletePostDialogProps {
  open: boolean;
  postId: string;
  postTitle: string;
  onClose: () => void;
  onDeleted: (deletedId: string) => void;
}

export default function DeletePostDialog({
  open,
  postId,
  postTitle,
  onClose,
  onDeleted,
}: DeletePostDialogProps) {
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  useEffect(() => {
    if (!open) {
      setErrorMsg("");
      setIsDeleting(false);
      return;
    }

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isDeleting) {
        onClose();
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, isDeleting, onClose]);

  if (!open) {
    return null;
  }

  const handleDelete = async () => {
    if (isDeleting) {
      return;
    }

    setIsDeleting(true);
    setErrorMsg("");

    try {
      const res = await fetch(`/api/admin/posts/${encodeURIComponent(postId)}`, {
        method: "DELETE",
      });
      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        setErrorMsg(
          data.error || "Could not delete this article. Please try again."
        );
        setIsDeleting(false);
        return;
      }

      onDeleted(postId);
    } catch {
      setErrorMsg(
        "Network error while deleting article. Please check your connection."
      );
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/40 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-labelledby="delete-post-dialog-title"
      onClick={() => {
        if (!isDeleting) {
          onClose();
        }
      }}
    >
      <div
        className="w-full max-w-md bg-card rounded-2xl border border-border shadow-elegant-lg overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="p-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-700 flex items-center justify-center shrink-0">
                <Trash2 className="w-5 h-5" />
              </div>
              <div>
                <h2
                  id="delete-post-dialog-title"
                  className="font-playfair text-xl font-bold text-primary"
                >
                  Delete Article?
                </h2>
                <p className="font-inter text-sm text-slate mt-1">
                  This action permanently removes{" "}
                  <span className="font-semibold text-primary">
                    &ldquo;{postTitle}&rdquo;
                  </span>{" "}
                  from the database. Uploaded media files in Storage will remain
                  intact.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              aria-label="Close confirmation dialog"
              className="p-1 text-muted-foreground hover:text-primary transition-colors disabled:opacity-50"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {errorMsg && (
            <div
              role="alert"
              className="mt-4 flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 font-inter text-sm text-red-800"
            >
              <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="mt-6 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
            <button
              type="button"
              onClick={onClose}
              disabled={isDeleting}
              className="inline-flex items-center justify-center rounded-full border border-border bg-background px-5 py-2.5 font-inter text-sm font-medium text-primary hover:bg-muted transition-colors disabled:opacity-60"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleDelete}
              disabled={isDeleting}
              className="inline-flex items-center justify-center gap-2 rounded-full bg-red-600 px-5 py-2.5 font-inter text-sm font-semibold text-white hover:bg-red-700 transition-colors disabled:opacity-60 disabled:cursor-not-allowed"
            >
              {isDeleting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Deleting...
                </>
              ) : (
                <>
                  <Trash2 className="w-4 h-4" />
                  Delete Post
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
