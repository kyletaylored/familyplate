import { LoginForm } from "./login-form";
import { getGoogleOAuthCredentials } from "@/lib/auth/google-oauth-settings";

const ERROR_MESSAGES: Record<string, string> = {
  AccessDenied:
    "No FamilyPlate account matches that Google account. Sign in with your username and password, then link Google from your profile.",
};

export default async function LoginPage(
  props: {
    searchParams: Promise<{ error?: string; reset?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const googleLoginEnabled = (await getGoogleOAuthCredentials()) !== null;
  const initialError = searchParams.error
    ? (ERROR_MESSAGES[searchParams.error] ?? "Sign-in failed. Please try again.")
    : undefined;

  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary/30 px-4">
      <div className="w-full max-w-sm rounded-lg border-t-4 border-t-primary/60 border-x border-b bg-card p-8 shadow-sm">
        <h1 className="mb-6 flex items-center gap-2 text-2xl font-semibold">
          <span aria-hidden>🌿</span> Sign in to FamilyPlate
        </h1>

        {searchParams.reset === "1" && (
          <p className="mb-4 rounded-md bg-primary/10 p-3 text-sm text-primary">
            Password reset — sign in with your new password.
          </p>
        )}

        <LoginForm initialError={initialError} />

        {googleLoginEnabled && (
          <>
            <div className="my-4 flex items-center gap-3 text-xs text-muted-foreground">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
            {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full-page navigation into NextAuth's own route handler, not an app route Link can optimize */}
            <a
              href="/api/google-auth/signin/google-login?callbackUrl=/planner"
              className="flex w-full items-center justify-center rounded-md border px-4 py-2 text-sm font-medium hover:bg-accent"
            >
              Sign in with Google
            </a>
          </>
        )}
      </div>
    </main>
  );
}
