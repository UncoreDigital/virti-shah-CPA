"use client";

import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import {
  AlertCircle,
  ImagePlus,
  Loader2,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { uploadBlogImage } from "@/lib/blog/upload-client";

interface CoverImageUploadProps {
  coverUrl: string;
  coverAlt: string;
  onCoverUrlChange: (url: string) => void;
  onCoverAltChange: (alt: string) => void;
  disabled?: boolean;
  urlError?: string;
  altError?: string;
}

export default function CoverImageUpload({
  coverUrl,
  coverAlt,
  onCoverUrlChange,
  onCoverAltChange,
  disabled = false,
  urlError,
  altError,
}: CoverImageUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [uploadError, setUploadError] = useState("");
  const [isDragging, setIsDragging] = useState(false);

  const handleFile = async (file: File | undefined) => {
    if (!file || disabled || isUploading) {
      return;
    }

    setUploadError("");
    setUploadProgress(0);
    setIsUploading(true);

    try {
      const result = await uploadBlogImage(file, "covers", (percent) => {
        setUploadProgress(percent);
      });
      onCoverUrlChange(result.url);
    } catch (error) {
      setUploadError(
        error instanceof Error
          ? error.message
          : "Failed to upload cover image."
      );
    } finally {
      setIsUploading(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (e: ChangeEvent<HTMLInputElement>) => {
    handleFile(e.target.files?.[0]);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    handleFile(e.dataTransfer.files?.[0]);
  };

  return (
    <div className="space-y-4">
      <input
        ref={fileInputRef}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/avif,image/gif"
        onChange={handleFileChange}
        disabled={disabled || isUploading}
        className="sr-only"
        id="cover-image-file-input"
      />

      {coverUrl ? (
        <div className="rounded-xl border border-border bg-muted/40 overflow-hidden">
          <div className="relative aspect-[16/9] w-full bg-muted overflow-hidden">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={coverUrl}
              alt={coverAlt || "Article cover preview"}
              className="w-full h-full object-cover"
            />
            {isUploading && (
              <div className="absolute inset-0 bg-primary/60 flex flex-col items-center justify-center text-white px-4">
                <Loader2 className="w-6 h-6 animate-spin mb-2" />
                <p className="font-inter text-xs font-medium">
                  Uploading replacement... {uploadProgress}%
                </p>
              </div>
            )}
          </div>

          <div className="p-3.5 flex flex-wrap items-center justify-between gap-2 bg-card border-t border-border">
            <span className="font-inter text-xs text-muted-foreground truncate max-w-[260px]">
              Cover image uploaded
            </span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled || isUploading}
                className="inline-flex items-center gap-1.5 rounded-full border border-border bg-background px-3 py-1.5 font-inter text-xs font-medium text-primary hover:border-gold hover:text-gold transition-colors disabled:opacity-60"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Replace
              </button>
              <button
                type="button"
                onClick={() => {
                  onCoverUrlChange("");
                  setUploadError("");
                }}
                disabled={disabled || isUploading}
                className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3 py-1.5 font-inter text-xs font-medium text-red-700 hover:bg-red-100 transition-colors disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remove
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            if (!disabled && !isUploading) {
              setIsDragging(true);
            }
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={handleDrop}
          className={`rounded-xl border-2 border-dashed p-6 text-center transition-colors ${
            isDragging
              ? "border-gold bg-gold/5"
              : "border-border bg-muted/30 hover:border-gold/60"
          }`}
        >
          {isUploading ? (
            <div className="space-y-3 py-2">
              <Loader2 className="w-7 h-7 animate-spin text-primary mx-auto" />
              <p className="font-inter text-sm font-medium text-primary">
                Uploading image... {uploadProgress}%
              </p>
              <div className="w-full max-w-xs mx-auto h-2 rounded-full bg-border overflow-hidden">
                <div
                  className="h-full bg-gold transition-all duration-150"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              <div className="w-11 h-11 rounded-xl bg-primary/10 text-primary flex items-center justify-center mx-auto">
                <ImagePlus className="w-5 h-5" />
              </div>
              <div>
                <p className="font-inter text-sm font-medium text-primary">
                  Upload a cover image
                </p>
                <p className="font-inter text-xs text-muted-foreground mt-1">
                  Drag and drop or browse. JPEG, PNG, WebP, AVIF, or GIF up to
                  10 MB.
                </p>
              </div>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                disabled={disabled}
                className="inline-flex items-center gap-2 rounded-full bg-primary px-4 py-2 font-inter text-xs font-semibold text-primary-foreground hover:bg-navy-light transition-colors disabled:opacity-60"
              >
                Choose Image
              </button>
            </div>
          )}
        </div>
      )}

      {(uploadError || urlError) && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 font-inter text-xs text-red-800"
        >
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
          <span>{uploadError || urlError}</span>
        </div>
      )}

      <div>
        <label
          htmlFor="cover-alt-input"
          className="block font-inter text-xs font-medium text-primary mb-1.5"
        >
          Cover Image Alt Text
        </label>
        <input
          id="cover-alt-input"
          type="text"
          value={coverAlt}
          onChange={(e) => onCoverAltChange(e.target.value)}
          disabled={disabled}
          maxLength={250}
          placeholder="Describe the image for accessibility and SEO"
          className="w-full rounded-lg border border-input bg-background px-3.5 py-2 font-inter text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold focus:border-transparent transition disabled:opacity-60"
        />
        {altError && (
          <p className="font-inter text-xs text-red-600 mt-1">{altError}</p>
        )}
      </div>
    </div>
  );
}
