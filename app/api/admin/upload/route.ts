import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { requireAuthorizedApiAdmin } from "@/lib/blog/server-helpers";
import { slugify } from "@/lib/blog/slug";
import {
  ALLOWED_IMAGE_EXTENSIONS,
  BLOG_MEDIA_BUCKET,
  validateImageFileMeta,
} from "@/lib/blog/validation";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const auth = await requireAuthorizedApiAdmin();
  if (!auth.ok) {
    return auth.response;
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json(
      { error: "Invalid multipart form upload." },
      { status: 400 }
    );
  }

  const fileEntry = formData.get("file");
  const folderEntry = formData.get("folder");

  if (!(fileEntry instanceof File)) {
    return NextResponse.json(
      { error: "Please select an image file to upload." },
      { status: 400 }
    );
  }

  const validationError = validateImageFileMeta({
    type: fileEntry.type,
    size: fileEntry.size,
    name: fileEntry.name,
  });

  if (validationError) {
    return NextResponse.json({ error: validationError }, { status: 400 });
  }

  const folder = folderEntry === "content" ? "content" : "covers";
  const ext = ALLOWED_IMAGE_EXTENSIONS[fileEntry.type];
  if (!ext) {
    return NextResponse.json(
      { error: "Unsupported image format." },
      { status: 400 }
    );
  }

  const rawStem = fileEntry.name.replace(/\.[^.]+$/, "");
  const safeStem = slugify(rawStem).slice(0, 60) || "image";
  const uniqueName = `${Date.now()}-${randomUUID().slice(0, 8)}-${safeStem}.${ext}`;
  const storagePath = `${folder}/${uniqueName}`;

  const buffer = Buffer.from(await fileEntry.arrayBuffer());

  const { data, error: uploadError } = await auth.supabase.storage
    .from(BLOG_MEDIA_BUCKET)
    .upload(storagePath, buffer, {
      contentType: fileEntry.type,
      cacheControl: "31536000",
      upsert: false,
    });

  if (uploadError || !data) {
    console.error("Storage upload error:", uploadError?.message);
    return NextResponse.json(
      { error: "Failed to upload image to storage. Please try again." },
      { status: 500 }
    );
  }

  const {
    data: { publicUrl },
  } = auth.supabase.storage.from(BLOG_MEDIA_BUCKET).getPublicUrl(data.path);

  return NextResponse.json(
    {
      url: publicUrl,
      path: data.path,
    },
    { status: 201 }
  );
}
