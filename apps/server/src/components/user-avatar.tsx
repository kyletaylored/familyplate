import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar";
import { initials } from "@/lib/avatar-shared";
import { cn } from "@/lib/utils";

// Takes an already-resolved `src` rather than computing Gravatar itself —
// that computation uses node:crypto and must happen in a Server Component
// or API route (see resolveAvatarSrc in lib/avatar.ts), never in this
// component, since it's also used from Client Components (e.g. the profile
// form's live preview after an upload) where node:crypto isn't bundleable.
export function UserAvatar({
  name,
  src,
  size = "default",
  className,
}: {
  name: string;
  src?: string | null;
  size?: "sm" | "default" | "lg" | "xl";
  className?: string;
}) {
  return (
    <Avatar size={size} className={cn(className)}>
      {src && <AvatarImage src={src} alt={name} />}
      <AvatarFallback>{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
