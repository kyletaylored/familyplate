import { redirect } from "next/navigation";
import { isSetupComplete } from "@/lib/db/settings";

export default async function HomePage() {
  const setupComplete = await isSetupComplete();
  if (!setupComplete) {
    redirect("/setup");
  }
  redirect("/login");
}
