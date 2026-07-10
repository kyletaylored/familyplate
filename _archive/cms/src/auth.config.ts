import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import { getPayloadSession } from "payload-authjs";

// Two distinct Google OAuth flows share one Cloud OAuth client but request
// different scopes and do different things on success — ported from the
// current apps/server's lib/auth/next-auth.ts, same reasoning, never merge
// them into one flow:
//  - "google-login": a sign-in alternative to username/password. Only
//    succeeds for an email that already matches an existing Payload user —
//    it must never self-register a new household via Google.
//  - "google-calendar": links a Google account (with Calendar scope + a
//    refresh token) onto whichever user is already signed in, without
//    switching who's signed in.
//
// Standard username/password login is handled entirely by Payload's own
// native local strategy (see collections/Users.ts + payload.config.ts's
// enableLocalStrategy) — NextAuth here is exclusively for these two Google
// flows, not a general auth system.
export const authConfig: NextAuthConfig = {
  // One Payload secret for everything, rather than a separate AUTH_SECRET —
  // reduces required env vars for local/homelab setup.
  secret: process.env.PAYLOAD_SECRET,
  pages: {
    error: "/login",
  },
  providers: [
    Google({
      id: "google-login",
      name: "Google",
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: { params: { scope: "openid email profile" } },
    }),
    Google({
      id: "google-calendar",
      name: "Google Calendar",
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          access_type: "offline",
          prompt: "consent",
          scope: "openid email profile https://www.googleapis.com/auth/calendar",
        },
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account }) {
      if (!account) return false;

      if (account.provider === "google-calendar") {
        // Attach the refresh token to whoever is ALREADY signed in — this
        // is a link action, not a login, and must never switch sessions or
        // create a new user from the Google account's own identity.
        //
        // NOT YET VERIFIED against a real Google OAuth flow (no live
        // credentials in this environment) — see Phase 2 verification notes
        // in the migration plan. In particular: confirm PayloadAdapter
        // doesn't auto-create/auto-switch to a different user for this
        // provider before this ships.
        const session = await getPayloadSession();
        if (!session?.user || !account.refresh_token) return false;

        // TODO: persist account.refresh_token onto session.user once a
        // googleRefreshToken field exists on Users (not yet added).
        return true;
      }

      if (account.provider === "google-login") {
        if (!user.email) return false;
        const { getPayload } = await import("payload");
        const payloadConfig = (await import("@payload-config")).default;
        const payload = await getPayload({ config: payloadConfig });
        const { docs } = await payload.find({
          collection: "users",
          where: { email: { equals: user.email } },
          overrideAccess: true,
        });
        return docs.length > 0; // no self-registration via Google
      }

      return false;
    },
    // payload-authjs's withPayloadAuthjs() sets the JWT session strategy but
    // doesn't copy the user id onto session.user itself — without this,
    // AuthjsAuthStrategy's session.user.id lookup is always empty and every
    // request resolves to a null user despite a valid, signed-in session.
    async jwt({ token, user }) {
      if (user) token.sub = user.id;
      return token;
    },
    async session({ session, token }) {
      if (token.sub) session.user.id = token.sub;
      return session;
    },
  },
};
