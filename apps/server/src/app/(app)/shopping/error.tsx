"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";

export default function Error({ error }: { error: Error & { digest?: string }; reset: () => void }) {
  const router = useRouter();

  return (
    <div className="flex flex-col items-center justify-center gap-4 py-16 text-center">
      <p className="text-lg font-medium">Couldn&apos;t load the shopping list</p>
      <p className="text-sm text-muted-foreground">{error.message}</p>
      <Button onClick={() => router.refresh()}>Try again</Button>
    </div>
  );
}
