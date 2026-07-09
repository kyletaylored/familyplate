import type { NextAuthConfig } from "next-auth";
import Google from "next-auth/providers/google";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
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
    // Payload's own local strategy is disabled (see payload.config.ts), so
    // this is the replacement — same bcrypt-hashed passwordHash field as
    // the old app's username/password login, just fronted by NextAuth
    // instead of a hand-rolled JWT/cookie flow.
    Credentials({
      id: "credentials",
      name: "Username and password",
      credentials: {
        identifier: { label: "Username or email", type: "text" },
        password: { label: "Password", type: "password" },
      },
      async authorize(credentials) {
        const identifier = credentials?.identifier as string | undefined;
        const password = credentials?.password as string | undefined;
        if (!identifier || !password) return null;

        // Dynamic import to avoid a circular dependency — payload.config.ts
        // imports authConfig (this file), so this file can't import
        // payload.config.ts (or a getPayload() call using it) at module
        // top-level; only lazily, inside the callback.
        const { getPayload } = await import("payload");
        const payloadConfig = (await import("@payload-config")).default;
        const payload = await getPayload({ config: payloadConfig });

        const { docs } = await payload.find({
          collection: "users",
          where: {
            or: [{ email: { equals: identifier } }, { username: { equals: identifier } }],
          },
          overrideAccess: true,
        });
        const user = docs[0];
        if (!user?.passwordHash) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;

        return { id: user.id };
      },
    }),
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

      if (account.provider === "credentials") return true;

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
