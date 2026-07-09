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
export const authConfig: NextAuthConfig = {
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

        // TODO: persist account.refresh_token onto session.user once the
        // family-members/users collection design (Phase 3) defines where
        // that field lives.
        return true;
      }

      if (account.provider === "google-login") {
        if (!user.email) return false;
        // TODO: once the users collection exists (Phase 3), look up by
        // email via payload.find() and return false if no match — no
        // self-registration via Google, matching the current app's rule.
        return true;
      }

      return false;
    },
  },
};
