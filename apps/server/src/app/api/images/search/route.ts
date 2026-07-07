import { type NextRequest } from "next/server";
import { requireAuth } from "@/lib/auth/middleware";
import { searchPexelsPhotos } from "@/lib/images/pexels";
import { ok, err } from "@/lib/api/response";
import { ErrorCodes } from "@/lib/api/errors";

export async function GET(request: NextRequest) {
  const authResult = await requireAuth(request);
  if (authResult instanceof Response) return authResult;

  const query = new URL(request.url).searchParams.get("query");
  if (!query) return err(ErrorCodes.VALIDATION_ERROR, "query is required", 400);

  try {
    const photos = await searchPexelsPhotos(query);
    return ok(photos);
  } catch (e) {
    const message = e instanceof Error ? e.message : "Image search failed";
    return err(ErrorCodes.IMAGES_NOT_CONFIGURED, message.replace(/^IMAGES_NOT_CONFIGURED:\s*/, ""), 400);
  }
}
