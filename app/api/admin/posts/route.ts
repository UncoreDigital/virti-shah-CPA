import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { requireAuthorizedApiAdmin } from "@/lib/blog/server-helpers";
import {
  type PostSaveIntent,
  type RawPostInput,
  validatePostPayload,
} from "@/lib/blog/validation";

interface CreatePostBody extends RawPostInput {
  intent?: unknown;
}

export async function POST(request: Request) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  let body: CreatePostBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid request payload." },
      { status: 400 }
    );
  }

  const intent: PostSaveIntent =
    body.intent === "publish" ? "publish" : "draft";

  const validation = validatePostPayload(body, intent);
  if (!validation.ok) {
    return NextResponse.json(
      { error: validation.error, fieldErrors: validation.fieldErrors },
      { status: 400 }
    );
  }

  const { data: existingSlug, error: slugCheckError } = await auth.supabase
    .from("posts")
    .select("id")
    .eq("slug", validation.data.slug)
    .maybeSingle();

  if (slugCheckError) {
    console.error("Slug uniqueness check failed:", slugCheckError.message);
    return NextResponse.json(
      { error: "Unable to verify URL slug uniqueness. Please try again." },
      { status: 500 }
    );
  }

  if (existingSlug) {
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

  const status = intent === "publish" ? "published" : "draft";
  const publishedAt = intent === "publish" ? new Date().toISOString() : null;

  const { data: createdPost, error: insertError } = await auth.supabase
    .from("posts")
    .insert({
      ...validation.data,
      status,
      published_at: publishedAt,
    })
    .select("*")
    .single();

  if (insertError) {
    if (insertError.code === "23505") {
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

    console.error("Create post error:", insertError.message);
    return NextResponse.json(
      { error: "Failed to save article. Please try again." },
      { status: 500 }
    );
  }

  revalidatePath("/admin");
  revalidatePath("/admin/posts");
  if (createdPost.status === "published") {
    revalidatePath("/blog");
    revalidatePath(`/blog/${createdPost.slug}`);
    revalidatePath("/sitemap.xml");
  }

  return NextResponse.json({ post: createdPost }, { status: 201 });
}
