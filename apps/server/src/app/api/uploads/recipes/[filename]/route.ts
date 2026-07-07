import { type NextRequest, NextResponse } from "next/server";
import { readUploadedFile } from "@/lib/images/uploads";

const MIME_BY_EXTENSION: Record<string, string> = {
  jpg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
};

// Publicly readable, like the Pexels URLs a recipe image can also point to —
// these are meal photos, not sensitive data, and mobile's <Image> can't
// attach the app's auth cookie/header to a plain image request anyway.
export async function GET(_request: NextRequest, props: { params: Promise<{ filename: string }> }) {
  const params = await props.params;
  const data = readUploadedFile(params.filename);
  if (!data) return new NextResponse("Not found", { status: 404 });

  const ext = params.filename.split(".").pop() ?? "";
  const contentType = MIME_BY_EXTENSION[ext] ?? "application/octet-stream";

  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": contentType,
      "Cache-Control": "public, max-age=31536000, immutable",
    },
  });
}
