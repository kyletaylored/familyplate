import { redirect } from "next/navigation";
import { isSetupComplete } from "@/lib/db/settings";
import { getCurrentUser } from "@/lib/auth/session";

export default async function HomePage() {
  const setupComplete = await isSetupComplete();
  if (!setupComplete) {
    redirect("/setup");
  }
  // Session cookies are silently refreshed by middleware.ts before this
  // renders, so a still-logged-in visit lands straight on the calendar
  // instead of bouncing to /login every time "/" is opened.
  const user = await getCurrentUser();
  if (user) {
    redirect("/calendar");
  }
  redirect("/login");
}
