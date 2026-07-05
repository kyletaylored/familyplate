import type { NextAuthOptions } from "next-auth";
import GoogleProvider from "next-auth/providers/google";

// Separate from app login — used only to link a Google account for Calendar
// sync (Phase 5). The returned refresh token is persisted onto the
// currently-signed-in app user by the calendar linking route handler.
export const authOptions: NextAuthOptions = {
  providers: [
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
      authorization: {
        params: {
          access_type: "offline",
          prompt: "consent",
          scope: "openid email profile https://www.googleapis.com/auth/calendar",
        },
      },
    }),
  ],
};
