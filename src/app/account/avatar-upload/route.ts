import { handleUpload, type HandleUploadBody } from "@vercel/blob/client";
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/session";
import { avatarPrefix, MAX_PHOTO_BYTES, PHOTO_TYPES } from "@/lib/uploads-config";

/** Issues short-lived client tokens so a signed-in customer's browser can upload their profile photo straight to Blob. */
export async function POST(request: Request) {
  const { user } = await requireUser("/account");
  const body = (await request.json()) as HandleUploadBody;
  try {
    const result = await handleUpload({
      body,
      request,
      onBeforeGenerateToken: async (pathname) => {
        if (!pathname.startsWith(avatarPrefix(user.id))) throw new Error("Invalid upload path.");
        return { allowedContentTypes: PHOTO_TYPES, maximumSizeInBytes: MAX_PHOTO_BYTES, addRandomSuffix: true };
      },
    });
    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json({ error: err instanceof Error ? err.message : "Upload failed." }, { status: 400 });
  }
}
