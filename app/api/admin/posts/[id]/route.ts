import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import {
  requireAuthorizedApiAdmin,
  UUID_REGEX,
} from "@/lib/blog/server-helpers";
import {
  type PostSaveIntent,
  type RawPostInput,
  validatePostPayload,
} from "@/lib/blog/validation";

interface UpdatePostBody extends RawPostInput {
  intent?: unknown;
}

export async function PATCH(
  request: Request,
  context: { params: { id: string } }
) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  let body: UpdatePostBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const intent: PostSaveIntent =
    body.intent === "publish"
      ? "publish"
      : body.intent === "unpublish"
        ? "unpublish"
        : "draft";

  const { data: existingPost, error: fetchError } = await auth.supabase
    .from("posts")
    .select("id, slug, status, published_at")
    .eq("id", id)
    .maybeSingle();

  if (fetchError) {
    console.error("Fetch post for update failed:", fetchError.message);
    return NextResponse.json(
      { error: "Unable to load existing post." },
      { status: 500 }
    );
  }

  if (!existingPost) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const validation = validatePostPayload(body, intent);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400 }
    );
  }

  const { data: duplicateSlug, error: slugCheckError } = await auth.supabase
    .from("posts")
    .select("id")
    .eq("slug", validation.data.slug)
    .neq("id", id)
    .maybeSingle();

  if (slugCheckError) {
    console.error("Slug uniqueness check failed:", slugCheckError.message);
    return NextResponse.json(
      { error: "Unable to verify URL slug uniqueness. Please try again." },
      { status: 500 }
    );
  }

  if (duplicateSlug) {
    return NextResponse.json(
      {
        error:
          "This URL slug is already in use by another article. Please choose a unique slug.",
        fieldErrors: {
          slug: "This URL slug is already in use.",
        },
      },
      { status: 409 }
    );
  }

  const nextStatus = intent === "publish" ? "published" : "draft";
  const nextPublishedAt =
    intent === "publish"
      ? existingPost.status === "published" && existingPost.published_at
        ? existingPost.published_at
        : new Date().toISOString()
      : null;

  const { data: updatedPost, error: updateError } = await auth.supabase
    .from("posts")
    .update({
      ...validation.data,
      status: nextStatus,
      published_at: nextPublishedAt,
    })
    .eq("id", id)
    .select("*")
    .single();

  if (updateError) {
    if (updateError.code === "23505") {
      return NextResponse.json(
        {
          error:
            "This URL slug is already in use by another article. Please choose a unique slug.",
          fieldErrors: {
            slug: "This URL slug is already in use.",
          },
        },
        { status: 409 }
      );
    }

    console.error("Update post error:", updateError.message);
    return NextResponse.json(
      { error: "Failed to update article. Please try again." },
      { status: 500 }
    );
  }

  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  revalidatePath(`/admin/posts/${id}/edit`);
  revalidatePath(`/admin/posts/${id}/preview`);
  revalidatePath("/blog");
  revalidatePath(`/blog/${updatedPost.slug}`);
  if (existingPost.slug !== updatedPost.slug) {
    revalidatePath(`/blog/${existingPost.slug}`);
  }
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ post: updatedPost }, { status: 200 });
}

export async function DELETE(
  _request: Request,
  context: { params: { id: string } }
) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  const { id } = context.params;
  if (!UUID_REGEX.test(id)) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  const { data: deletedPost, error: deleteError } = await auth.supabase
    .from("posts")
    .delete()
    .eq("id", id)
    .select("id, slug")
    .maybeSingle();

  if (deleteError) {
    console.error("Delete post error:", deleteError.message);
    return NextResponse.json(
      { error: "Failed to delete article. Please try again." },
      { status: 500 }
    );
  }

  if (!deletedPost) {
    return NextResponse.json({ error: "Post not found." }, { status: 404 });
  }

  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  revalidatePath("/blog");
  revalidatePath(`/blog/${deletedPost.slug}`);
  revalidatePath("/sitemap.xml");

  return NextResponse.json({ ok: true, id: deletedPost.id }, { status: 200 });
}
