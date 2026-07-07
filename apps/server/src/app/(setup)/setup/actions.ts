"use server";

import { randomUUID } from "node:crypto";
import { db } from "@/lib/db/client";
import { users, familyMembers } from "@/lib/db/schema";
import { SETTING_KEYS } from "@/lib/db/schema";
import { setSetting } from "@/lib/db/settings";
import { hashPassword } from "@/lib/auth/password";

export async function completeSetup(formData: FormData): Promise<void> {
  const householdName = String(formData.get("householdName") ?? "").trim();
  const name = String(formData.get("name") ?? "").trim();
  const username = String(formData.get("username") ?? "").trim();
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!householdName || !name || !username || password.length < 8) {
    throw new Error("All fields are required and password must be at least 8 characters");
  }

  const userId = randomUUID();
  const passwordHash = await hashPassword(password);
  await db.insert(users).values({
    id: userId,
    name,
    username,
    passwordHash,
    role: "admin",
    email: email || null,
  });

  // Every login-capable user also gets a household roster entry, so
  // authorship (recipes, ratings, and future chores) always has someone to
  // attribute to.
  await db.insert(familyMembers).values({
    id: randomUUID(),
    name,
    isKid: 0,
    userId,
  });

  await setSetting(SETTING_KEYS.HOUSEHOLD_NAME, householdName);
  await setSetting(SETTING_KEYS.SETUP_COMPLETE, "1");
}
