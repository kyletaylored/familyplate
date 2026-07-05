import { ok } from "@/lib/api/response";

export async function GET() {
  return ok({ status: "ok", version: "1.0.0" });
}
