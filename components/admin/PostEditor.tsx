"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  AlertCircle,
  ArrowLeft,
  CheckCircle2,
  Eye,
  Globe,
  Loader2,
  RotateCcw,
  Save,
  Search,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import CoverImageUpload from "@/components/admin/CoverImageUpload";
import DeletePostDialog from "@/components/admin/DeletePostDialog";
import PostStatusBadge from "@/components/admin/PostStatusBadge";
import RichTextEditor from "@/components/admin/RichTextEditor";
import { slugify } from "@/lib/blog/slug";
import {
  DEFAULT_POST_AUTHOR,
  formatPostDate,
  type PostFieldErrors,
  type PostSaveIntent,
  SUGGESTED_CATEGORIES,
} from "@/lib/blog/validation";
import { getSiteUrl } from "@/lib/site-url";
import type { Post } from "@/lib/supabase/types";

interface PostFormState {
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  author: string;
  cover_url: string;
  cover_alt: string;
  meta_title: string;
  meta_description: string;
  is_featured: boolean;
}

function toFormState(post?: Post | null): PostFormState {
  return {
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    excerpt: post?.excerpt ?? "",
    content: post?.content ?? "",
    category: post?.category ?? "",
    author: post?.author ?? DEFAULT_POST_AUTHOR,
    cover_url: post?.cover_url ?? "",
    cover_alt: post?.cover_alt ?? "",
    meta_title: post?.meta_title ?? "",
    meta_description: post?.meta_description ?? "",
    is_featured: post?.is_featured ?? false,
  };
}

function getNoticeMessage(notice?: string): string {
  if (notice === "draft") {
    return "Draft created and saved.";
  }
  if (notice === "publish") {
    return "Article published successfully.";
  }
  return "";
}

interface PostEditorProps {
  mode: "create" | "edit";
  initialPost?: Post;
  initialNotice?: string;
}

export default function PostEditor({
  mode,
  initialPost,
  initialNotice,
}: PostEditorProps) {
  const router = useRouter();
  const [postRecord, setPostRecord] = useState<Post | null>(initialPost ?? null);
  const [form, setForm] = useState<PostFormState>(() => toFormState(initialPost));
  const [savedSnapshot, setSavedSnapshot] = useState<string>(() =>
    JSON.stringify(toFormState(initialPost))
  );
  const [slugManuallyEdited, setSlugManuallyEdited] = useState<boolean>(
    mode === "edit"
  );

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [activeIntent, setActiveIntent] = useState<PostSaveIntent | null>(null);
  const submittingRef = useRef(false);

  const [fieldErrors, setFieldErrors] = useState<PostFieldErrors>({});
  const [bannerError, setBannerError] = useState("");
  const [bannerSuccess, setBannerSuccess] = useState(() =>
    getNoticeMessage(initialNotice)
  );

  const [slugStatus, setSlugStatus] = useState<
    "idle" | "checking" | "available" | "taken" | "invalid"
  >("idle");

  const [quickPreviewOpen, setQuickPreviewOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [leaveConfirmHref, setLeaveConfirmHref] = useState<string | null>(null);

  const isDirty = useMemo(
    () => JSON.stringify(form) !== savedSnapshot,
    [form, savedSnapshot]
  );

  // Warn before browser refresh / tab close when edits are unsaved.
  useEffect(() => {
    if (!isDirty || isSubmitting) {
      return;
    }

    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = "";
    };

    window.addEventListener("beforeunload", handleBeforeUnload);
    return () => window.removeEventListener("beforeunload", handleBeforeUnload);
  }, [isDirty, isSubmitting]);

  const checkSlugAvailability = useCallback(
    async (candidateSlug: string) => {
      const normalized = slugify(candidateSlug);
      if (!normalized) {
        setSlugStatus("idle");
        return;
      }

      setSlugStatus("checking");
      try {
        const params = new URLSearchParams({ slug: normalized });
        if (postRecord?.id) {
          params.set("excludeId", postRecord.id);
        }
        const res = await fetch(`/api/admin/posts/check-slug?${params.toString()}`);
        if (!res.ok) {
          setSlugStatus("idle");
          return;
        }
        const data = await res.json();
        if (!data.valid) {
          setSlugStatus("invalid");
        } else if (data.available) {
          setSlugStatus("available");
        } else {
          setSlugStatus("taken");
          setFieldErrors((prev) => ({
            ...prev,
            slug: "This URL slug is already in use by another article.",
          }));
        }
      } catch {
        setSlugStatus("idle");
      }
    },
    [postRecord?.id]
  );

  // Debounced duplicate slug check while typing.
  useEffect(() => {
    const normalized = slugify(form.slug);
    if (!normalized) {
      setSlugStatus("idle");
      return;
    }

    const timer = setTimeout(() => {
      checkSlugAvailability(normalized);
    }, 450);

    return () => clearTimeout(timer);
  }, [form.slug, checkSlugAvailability]);

  const handleTitleChange = (value: string) => {
    setFieldErrors((prev) => ({ ...prev, title: undefined }));
    setForm((prev) => ({
      ...prev,
      title: value,
      slug: slugManuallyEdited ? prev.slug : slugify(value),
    }));
  };

  const handleSlugChange = (value: string) => {
    setSlugManuallyEdited(true);
    setFieldErrors((prev) => ({ ...prev, slug: undefined }));
    setForm((prev) => ({
      ...prev,
      slug: value.toLowerCase().replace(/[^a-z0-9-]+/g, "-"),
    }));
  };

  const handleSlugBlur = () => {
    const normalized = slugify(form.slug);
    if (normalized !== form.slug) {
      setForm((prev) => ({ ...prev, slug: normalized }));
    }
    if (normalized) {
      checkSlugAvailability(normalized);
    }
  };

  const resetSlugFromTitle = () => {
    const generated = slugify(form.title);
    setSlugManuallyEdited(false);
    setFieldErrors((prev) => ({ ...prev, slug: undefined }));
    setForm((prev) => ({ ...prev, slug: generated }));
  };

  const handleSave = async (intent: PostSaveIntent) => {
    if (submittingRef.current) {
      return;
    }

    setBannerError("");
    setBannerSuccess("");
    setFieldErrors({});

    const normalizedSlug = slugify(form.slug || form.title);
    const localErrors: PostFieldErrors = {};

    if (!form.title.trim()) {
      localErrors.title = "Title is required.";
    }
    if (!normalizedSlug) {
      localErrors.slug = "URL slug is required.";
    }

    if (Object.keys(localErrors).length > 0) {
      setFieldErrors(localErrors);
      setBannerError(
        Object.values(localErrors)[0] || "Please check the required fields."
      );
      return;
    }

    submittingRef.current = true;
    setIsSubmitting(true);
    setActiveIntent(intent);

    const payload = {
      ...form,
      slug: normalizedSlug,
      intent,
    };

    try {
      const endpoint = postRecord?.id
        ? `/api/admin/posts/${encodeURIComponent(postRecord.id)}`
        : "/api/admin/posts";
      const method = postRecord?.id ? "PATCH" : "POST";

      const res = await fetch(endpoint, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json().catch(() => ({}));

      if (!res.ok) {
        if (data.fieldErrors && typeof data.fieldErrors === "object") {
          setFieldErrors(data.fieldErrors);
        }
        setBannerError(
          data.error || "Unable to save article. Please review your input."
        );
        return;
      }

      const savedPost = data.post as Post;
      const nextState = toFormState(savedPost);
      setPostRecord(savedPost);
      setForm(nextState);
      setSavedSnapshot(JSON.stringify(nextState));
      setSlugManuallyEdited(true);
      setSlugStatus("available");

      if (mode === "create" && !initialPost?.id) {
        router.replace(
          `/admin/posts/${savedPost.id}/edit?notice=${intent === "publish" ? "publish" : "draft"}`
        );
        router.refresh();
        return;
      }

      if (intent === "publish") {
        setBannerSuccess(
          postRecord?.status === "published"
            ? "Published article updated."
            : "Article published successfully."
        );
      } else if (intent === "unpublish") {
        setBannerSuccess("Article unpublished and moved back to drafts.");
      } else {
        setBannerSuccess("Draft saved.");
      }

      router.refresh();
    } catch {
      setBannerError(
        "Network error while saving article. Please check your connection and try again."
      );
    } finally {
      submittingRef.current = false;
      setIsSubmitting(false);
      setActiveIntent(null);
    }
  };

  const handleSafeNavigate = (href: string) => {
    if (isDirty) {
      setLeaveConfirmHref(href);
      return;
    }
    router.push(href);
  };

  const siteUrl = getSiteUrl();
  const isPublished = postRecord?.status === "published";
  const effectiveSlug = slugify(form.slug || form.title) || "article-slug";
  const seoPreviewTitle =
    form.meta_title.trim() || form.title.trim() || "Article Title | Virti Shah CPA";
  const seoPreviewDescription =
    form.meta_description.trim() ||
    form.excerpt.trim() ||
    "Add a meta description or short excerpt to preview how this blog article will appear in search engine results.";

  const inputClass =
    "w-full rounded-lg border border-input bg-background px-3.5 py-2.5 font-inter text-sm text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-gold focus:border-transparent transition disabled:opacity-60";

  return (
    <div className="space-y-6">
      {/* Top Action Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
        <div className="space-y-1.5">
          <button
            type="button"
            onClick={() => handleSafeNavigate("/admin/posts")}
            className="inline-flex items-center gap-1.5 font-inter text-xs font-medium text-slate hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to All Posts
          </button>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="font-playfair text-2xl sm:text-3xl font-bold text-primary">
              {postRecord ? "Edit Article" : "Create New Article"}
            </h1>
            {postRecord ? (
              <PostStatusBadge status={postRecord.status} />
            ) : (
              <PostStatusBadge status="draft" />
            )}
            {isDirty && (
              <span className="inline-flex items-center rounded-full border border-amber-200 bg-amber-50 px-2.5 py-0.5 font-inter text-xs font-medium text-amber-800">
                Unsaved changes
              </span>
            )}
          </div>
          {postRecord && (
            <p className="font-inter text-xs text-muted-foreground">
              Created {formatPostDate(postRecord.created_at)} · Last updated{" "}
              {formatPostDate(postRecord.updated_at)}
              {postRecord.published_at
                ? ` · Published ${formatPostDate(postRecord.published_at)}`
                : ""}
            </p>
          )}
        </div>

        {/* Primary Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => setQuickPreviewOpen(true)}
            disabled={isSubmitting}
            className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 font-inter text-xs sm:text-sm font-medium text-primary hover:border-gold hover:text-gold transition-colors disabled:opacity-60"
          >
            <Eye className="w-4 h-4" />
            Quick Preview
          </button>

          {postRecord?.id && (
            <button
              type="button"
              onClick={() =>
                handleSafeNavigate(`/admin/posts/${postRecord.id}/preview`)
              }
              disabled={isSubmitting}
              className="inline-flex items-center gap-1.5 rounded-full border border-border bg-card px-4 py-2 font-inter text-xs sm:text-sm font-medium text-primary hover:border-gold hover:text-gold transition-colors disabled:opacity-60"
            >
              <Globe className="w-4 h-4" />
              Saved Preview
            </button>
          )}

          {isPublished ? (
            <>
              <button
                type="button"
                onClick={() => handleSave("unpublish")}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-full border border-amber-300 bg-amber-50 px-4 py-2 font-inter text-xs sm:text-sm font-semibold text-amber-900 hover:bg-amber-100 transition-colors disabled:opacity-60"
              >
                {activeIntent === "unpublish" && (
                  <Loader2 className="w-4 h-4 animate-spin" />
                )}
                Unpublish
              </button>
              <button
                type="button"
                onClick={() => handleSave("publish")}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 font-inter text-xs sm:text-sm font-semibold text-primary-foreground hover:bg-navy-light shadow-elegant transition-colors disabled:opacity-60"
              >
                {activeIntent === "publish" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Updating...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Update Published
                  </>
                )}
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => handleSave("draft")}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-card px-4 py-2 font-inter text-xs sm:text-sm font-semibold text-primary hover:bg-muted transition-colors disabled:opacity-60"
              >
                {activeIntent === "draft" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Saving...
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    Save Draft
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => handleSave("publish")}
                disabled={isSubmitting}
                className="inline-flex items-center gap-1.5 rounded-full bg-primary px-5 py-2 font-inter text-xs sm:text-sm font-semibold text-primary-foreground hover:bg-navy-light shadow-elegant transition-colors disabled:opacity-60"
              >
                {activeIntent === "publish" ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Publishing...
                  </>
                ) : (
                  <>
                    <Globe className="w-4 h-4" />
                    Publish
                  </>
                )}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Feedback Alerts */}
      {bannerError && (
        <div
          role="alert"
          className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 font-inter text-sm text-red-800"
        >
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0 text-red-600" />
          <span>{bannerError}</span>
        </div>
      )}

      {bannerSuccess && (
        <div
          role="status"
          className="flex items-start justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 font-inter text-sm text-emerald-900"
        >
          <div className="flex items-start gap-2.5">
            <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0 text-emerald-600" />
            <span>{bannerSuccess}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerSuccess("")}
            aria-label="Dismiss notification"
            className="text-emerald-700 hover:text-emerald-950"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Main Editor Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
        {/* Left / Main Content Column */}
        <div className="lg:col-span-2 space-y-6">
          {/* Essential Fields */}
          <section className="bg-card rounded-2xl border border-border shadow-elegant p-6 space-y-5">
            <div>
              <label
                htmlFor="post-title"
                className="block font-inter text-sm font-medium text-primary mb-1.5"
              >
                Article Title <span className="text-red-600">*</span>
              </label>
              <input
                id="post-title"
                type="text"
                required
                value={form.title}
                onChange={(e) => handleTitleChange(e.target.value)}
                disabled={isSubmitting}
                maxLength={200}
                placeholder="e.g., Preparing Your Nonprofit Organization for a Single Audit"
                className={`${inputClass} text-base font-medium`}
              />
              {fieldErrors.title && (
                <p className="font-inter text-xs text-red-600 mt-1.5">
                  {fieldErrors.title}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="post-slug"
                  className="block font-inter text-sm font-medium text-primary"
                >
                  URL Slug <span className="text-red-600">*</span>
                </label>
                {slugManuallyEdited && form.title.trim() && (
                  <button
                    type="button"
                    onClick={resetSlugFromTitle}
                    disabled={isSubmitting}
                    className="inline-flex items-center gap-1 font-inter text-xs text-primary hover:text-gold transition-colors"
                  >
                    <RotateCcw className="w-3 h-3" />
                    Sync from title
                  </button>
                )}
              </div>
              <div className="flex items-center rounded-lg border border-input bg-background overflow-hidden focus-within:ring-2 focus-within:ring-gold focus-within:border-transparent">
                <span className="px-3 py-2.5 bg-muted/70 border-r border-input font-inter text-xs sm:text-sm text-muted-foreground select-none">
                  /blog/
                </span>
                <input
                  id="post-slug"
                  type="text"
                  required
                  value={form.slug}
                  onChange={(e) => handleSlugChange(e.target.value)}
                  onBlur={handleSlugBlur}
                  disabled={isSubmitting}
                  maxLength={160}
                  placeholder="article-url-slug"
                  className="flex-1 bg-transparent px-3 py-2.5 font-inter text-sm text-foreground placeholder:text-muted-foreground focus:outline-none disabled:opacity-60"
                />
              </div>

              <div className="mt-1.5 flex flex-wrap items-center justify-between gap-2">
                {fieldErrors.slug ? (
                  <p className="font-inter text-xs text-red-600">
                    {fieldErrors.slug}
                  </p>
                ) : slugStatus === "checking" ? (
                  <p className="font-inter text-xs text-muted-foreground">
                    Checking slug availability...
                  </p>
                ) : slugStatus === "available" ? (
                  <p className="font-inter text-xs text-emerald-700">
                    Slug is unique and available.
                  </p>
                ) : slugStatus === "invalid" ? (
                  <p className="font-inter text-xs text-red-600">
                    Use lowercase letters, numbers, and hyphens only.
                  </p>
                ) : (
                  <p className="font-inter text-xs text-muted-foreground">
                    Automatically generated from the title unless edited
                    manually.
                  </p>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="post-excerpt"
                className="block font-inter text-sm font-medium text-primary mb-1.5"
              >
                Short Excerpt
              </label>
              <textarea
                id="post-excerpt"
                rows={3}
                value={form.excerpt}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, excerpt: undefined }));
                  setForm((prev) => ({ ...prev, excerpt: e.target.value }));
                }}
                disabled={isSubmitting}
                maxLength={500}
                placeholder="Concise summary displayed in article cards and search previews."
                className={inputClass}
              />
              <div className="flex justify-between mt-1">
                {fieldErrors.excerpt ? (
                  <p className="font-inter text-xs text-red-600">
                    {fieldErrors.excerpt}
                  </p>
                ) : (
                  <span />
                )}
                <span className="font-inter text-xs text-muted-foreground">
                  {form.excerpt.length}/500
                </span>
              </div>
            </div>
          </section>

          {/* Rich Text Editor */}
          <section className="bg-card rounded-2xl border border-border shadow-elegant p-6 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <label className="block font-inter text-sm font-medium text-primary">
                Article Content
              </label>
              <span className="font-inter text-xs text-muted-foreground">
                Required when publishing
              </span>
            </div>

            <RichTextEditor
              value={form.content}
              onChange={(html) => {
                setFieldErrors((prev) => ({ ...prev, content: undefined }));
                setForm((prev) => ({ ...prev, content: html }));
              }}
              disabled={isSubmitting}
              hasError={Boolean(fieldErrors.content)}
            />

            {fieldErrors.content && (
              <p className="font-inter text-xs text-red-600">
                {fieldErrors.content}
              </p>
            )}
          </section>

          {/* SEO Settings & Search Preview */}
          <section className="bg-card rounded-2xl border border-border shadow-elegant p-6 space-y-5">
            <div className="flex items-center gap-2">
              <Search className="w-4 h-4 text-gold" />
              <h2 className="font-playfair text-xl font-bold text-primary">
                SEO Settings
              </h2>
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="post-meta-title"
                  className="block font-inter text-sm font-medium text-primary"
                >
                  Meta Title
                </label>
                <span className="font-inter text-xs text-muted-foreground">
                  {form.meta_title.length}/160 (recommended ~60)
                </span>
              </div>
              <input
                id="post-meta-title"
                type="text"
                value={form.meta_title}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, meta_title: undefined }));
                  setForm((prev) => ({ ...prev, meta_title: e.target.value }));
                }}
                disabled={isSubmitting}
                maxLength={160}
                placeholder="Leave blank to use the article title"
                className={inputClass}
              />
              {fieldErrors.meta_title && (
                <p className="font-inter text-xs text-red-600 mt-1">
                  {fieldErrors.meta_title}
                </p>
              )}
            </div>

            <div>
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="post-meta-description"
                  className="block font-inter text-sm font-medium text-primary"
                >
                  Meta Description
                </label>
                <span className="font-inter text-xs text-muted-foreground">
                  {form.meta_description.length}/320 (recommended ~160)
                </span>
              </div>
              <textarea
                id="post-meta-description"
                rows={3}
                value={form.meta_description}
                onChange={(e) => {
                  setFieldErrors((prev) => ({
                    ...prev,
                    meta_description: undefined,
                  }));
                  setForm((prev) => ({
                    ...prev,
                    meta_description: e.target.value,
                  }));
                }}
                disabled={isSubmitting}
                maxLength={320}
                placeholder="Summary shown in Google search snippets"
                className={inputClass}
              />
              {fieldErrors.meta_description && (
                <p className="font-inter text-xs text-red-600 mt-1">
                  {fieldErrors.meta_description}
                </p>
              )}
            </div>

            {/* Search Engine Snippet Preview */}
            <div className="rounded-xl border border-border bg-muted/40 p-4 space-y-1.5">
              <p className="font-inter text-[11px] font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                Search Engine Preview
              </p>
              <p className="font-inter text-xs text-emerald-700 truncate">
                {siteUrl}/blog/{effectiveSlug}
              </p>
              <p className="font-inter text-base font-medium text-blue-800 line-clamp-1">
                {seoPreviewTitle}
              </p>
              <p className="font-inter text-xs text-slate line-clamp-2 leading-relaxed">
                {seoPreviewDescription}
              </p>
            </div>
          </section>
        </div>

        {/* Right Sidebar Column */}
        <div className="space-y-6">
          {/* Publishing & Organization */}
          <section className="bg-card rounded-2xl border border-border shadow-elegant p-6 space-y-5">
            <h2 className="font-playfair text-xl font-bold text-primary">
              Article Details
            </h2>

            <div>
              <label
                htmlFor="post-category"
                className="block font-inter text-sm font-medium text-primary mb-1.5"
              >
                Category
              </label>
              <input
                id="post-category"
                type="text"
                list="vscpa-post-categories"
                value={form.category}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, category: undefined }));
                  setForm((prev) => ({ ...prev, category: e.target.value }));
                }}
                disabled={isSubmitting}
                maxLength={100}
                placeholder="e.g., Audit & Assurance"
                className={inputClass}
              />
              <datalist id="vscpa-post-categories">
                {SUGGESTED_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat} />
                ))}
              </datalist>
              {fieldErrors.category && (
                <p className="font-inter text-xs text-red-600 mt-1">
                  {fieldErrors.category}
                </p>
              )}
            </div>

            <div>
              <label
                htmlFor="post-author"
                className="block font-inter text-sm font-medium text-primary mb-1.5"
              >
                Author
              </label>
              <input
                id="post-author"
                type="text"
                value={form.author}
                onChange={(e) => {
                  setFieldErrors((prev) => ({ ...prev, author: undefined }));
                  setForm((prev) => ({ ...prev, author: e.target.value }));
                }}
                disabled={isSubmitting}
                maxLength={120}
                placeholder={DEFAULT_POST_AUTHOR}
                className={inputClass}
              />
              {fieldErrors.author && (
                <p className="font-inter text-xs text-red-600 mt-1">
                  {fieldErrors.author}
                </p>
              )}
            </div>

            {/* Featured Toggle */}
            <div className="pt-2 border-t border-border">
              <label className="flex items-start justify-between gap-3 cursor-pointer">
                <div>
                  <span className="inline-flex items-center gap-1.5 font-inter text-sm font-medium text-primary">
                    <Sparkles className="w-4 h-4 text-gold" />
                    Featured Article
                  </span>
                  <p className="font-inter text-xs text-muted-foreground mt-0.5">
                    Highlight this article prominently in Insights listings.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={form.is_featured}
                  onChange={(e) =>
                    setForm((prev) => ({
                      ...prev,
                      is_featured: e.target.checked,
                    }))
                  }
                  disabled={isSubmitting}
                  className="mt-1 h-4 w-4 rounded border-input text-primary focus:ring-gold"
                />
              </label>
            </div>
          </section>

          {/* Cover Image Upload */}
          <section className="bg-card rounded-2xl border border-border shadow-elegant p-6 space-y-4">
            <h2 className="font-playfair text-xl font-bold text-primary">
              Cover Image
            </h2>
            <CoverImageUpload
              coverUrl={form.cover_url}
              coverAlt={form.cover_alt}
              onCoverUrlChange={(url) => {
                setFieldErrors((prev) => ({ ...prev, cover_url: undefined }));
                setForm((prev) => ({ ...prev, cover_url: url }));
              }}
              onCoverAltChange={(alt) => {
                setFieldErrors((prev) => ({ ...prev, cover_alt: undefined }));
                setForm((prev) => ({ ...prev, cover_alt: alt }));
              }}
              disabled={isSubmitting}
              urlError={fieldErrors.cover_url}
              altError={fieldErrors.cover_alt}
            />
          </section>

          {/* Danger Zone (Edit mode) */}
          {postRecord?.id && (
            <section className="bg-card rounded-2xl border border-red-200/80 shadow-elegant p-6 space-y-3">
              <h2 className="font-playfair text-lg font-bold text-red-800">
                Delete Article
              </h2>
              <p className="font-inter text-xs text-slate leading-relaxed">
                Permanently delete this article record from the database. Media
                files in Storage are preserved.
              </p>
              <button
                type="button"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 rounded-full border border-red-300 bg-red-50 px-4 py-2 font-inter text-xs font-semibold text-red-700 hover:bg-red-100 transition-colors disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Delete Article
              </button>
            </section>
          )}
        </div>
      </div>

      {/* Quick Preview Modal (renders current editor state) */}
      {quickPreviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-primary/50 backdrop-blur-xs overflow-y-auto p-4 sm:p-8"
          role="dialog"
          aria-modal="true"
          aria-label="Quick article preview"
        >
          <div className="max-w-3xl mx-auto bg-card rounded-2xl border border-border shadow-elegant-lg overflow-hidden my-4">
            <div className="px-6 py-4 bg-muted/60 border-b border-border flex items-center justify-between gap-4">
              <div className="flex items-center gap-2.5">
                <span className="font-inter text-xs font-semibold uppercase tracking-wider text-gold">
                  Quick Preview
                </span>
                <PostStatusBadge
                  status={postRecord?.status ?? "draft"}
                />
              </div>
              <button
                type="button"
                onClick={() => setQuickPreviewOpen(false)}
                className="inline-flex items-center gap-1 rounded-full border border-border bg-background px-3 py-1 font-inter text-xs font-medium text-primary hover:bg-muted"
              >
                <X className="w-3.5 h-3.5" />
                Close
              </button>
            </div>

            <article className="p-6 sm:p-10 space-y-6">
              {form.cover_url && (
                <div className="rounded-xl overflow-hidden border border-border aspect-[16/9] bg-muted">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={form.cover_url}
                    alt={form.cover_alt || form.title || "Cover image"}
                    className="w-full h-full object-cover"
                  />
                </div>
              )}

              <div className="space-y-3">
                {form.category.trim() && (
                  <span className="inline-block rounded-full bg-gold/10 px-3 py-1 font-inter text-xs font-semibold text-primary">
                    {form.category.trim()}
                  </span>
                )}
                <h2 className="font-playfair text-3xl sm:text-4xl font-bold text-primary leading-tight">
                  {form.title.trim() || "Untitled Article"}
                </h2>
                <p className="font-inter text-xs sm:text-sm text-muted-foreground">
                  By {form.author.trim() || DEFAULT_POST_AUTHOR}
                </p>
                {form.excerpt.trim() && (
                  <p className="font-inter text-base text-slate leading-relaxed border-l-2 border-gold pl-4">
                    {form.excerpt.trim()}
                  </p>
                )}
              </div>

              <hr className="border-border" />

              {form.content.trim() ? (
                <div
                  className="blog-prose"
                  dangerouslySetInnerHTML={{ __html: form.content }}
                />
              ) : (
                <p className="font-inter text-sm text-muted-foreground italic">
                  No article body content yet.
                </p>
              )}
            </article>
          </div>
        </div>
      )}

      {/* Unsaved Changes Leave Confirmation */}
      {leaveConfirmHref && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-primary/40 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unsaved-leave-title"
        >
          <div className="w-full max-w-md bg-card rounded-2xl border border-border shadow-elegant-lg p-6 space-y-4">
            <h2
              id="unsaved-leave-title"
              className="font-playfair text-xl font-bold text-primary"
            >
              Discard unsaved changes?
            </h2>
            <p className="font-inter text-sm text-slate">
              You have unsaved edits in this article. Leaving now will discard
              your unsaved changes.
            </p>
            <div className="flex flex-col-reverse sm:flex-row sm:justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setLeaveConfirmHref(null)}
                className="inline-flex items-center justify-center rounded-full border border-border bg-background px-5 py-2 font-inter text-sm font-medium text-primary hover:bg-muted"
              >
                Stay on Page
              </button>
              <button
                type="button"
                onClick={() => {
                  const target = leaveConfirmHref;
                  setLeaveConfirmHref(null);
                  router.push(target);
                }}
                className="inline-flex items-center justify-center rounded-full bg-red-600 px-5 py-2 font-inter text-sm font-semibold text-white hover:bg-red-700"
              >
                Leave & Discard
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Dialog */}
      {postRecord?.id && (
        <DeletePostDialog
          open={deleteDialogOpen}
          postId={postRecord.id}
          postTitle={postRecord.title}
          onClose={() => setDeleteDialogOpen(false)}
          onDeleted={() => {
            setDeleteDialogOpen(false);
            setSavedSnapshot(JSON.stringify(form));
            router.replace("/admin/posts");
            router.refresh();
          }}
        />
      )}
    </div>
  );
}
