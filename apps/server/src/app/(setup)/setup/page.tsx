"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { completeSetup } from "./actions";

type Step = 1 | 2 | 3;

export default function SetupPage() {
  const router = useRouter();
  const [step, setStep] = useState<Step>(1);
  const [householdName, setHouseholdName] = useState("");
  const [name, setName] = useState("");
  const [username, setUsername] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit() {
    setError(null);
    setSubmitting(true);
    const formData = new FormData();
    formData.set("householdName", householdName);
    formData.set("name", name);
    formData.set("username", username);
    formData.set("email", email);
    formData.set("password", password);
    try {
      await completeSetup(formData);
      router.push("/login");
    } catch (e) {
      setSubmitting(false);
      setError(e instanceof Error ? e.message : "Something went wrong");
    }
  }

  return (
    <main className="flex min-h-screen items-center justify-center bg-secondary/30 px-4">
      <div className="w-full max-w-md rounded-lg border-t-4 border-t-primary/60 border-x border-b bg-card p-8 shadow-sm">
        <h1 className="mb-1 flex items-center gap-2 text-2xl font-semibold">
          <span aria-hidden>🌿</span> Welcome to FamilyPlate
        </h1>
        <p className="mb-6 text-sm text-muted-foreground">
          Step {step} of 3
        </p>

        {error && (
          <p className="mb-4 rounded-md bg-destructive/10 p-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {step === 1 && (
          <div className="space-y-4">
            <label className="block text-sm font-medium">
              What should we call your household?
              <input
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                value={householdName}
                onChange={(e) => setHouseholdName(e.target.value)}
                placeholder="Our Family"
              />
            </label>
            <button
              className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
              disabled={!householdName.trim()}
              onClick={() => setStep(2)}
            >
              Next
            </button>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <label className="block text-sm font-medium">
              Your name
              <input
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                value={name}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium">
              Username
              <input
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium">
              Email <span className="font-normal text-muted-foreground">(optional, for password recovery)</span>
              <input
                type="email"
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label className="block text-sm font-medium">
              Password
              <input
                type="password"
                className="mt-1 w-full rounded-md border px-3 py-2 text-sm"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 8 characters"
              />
            </label>
            <div className="flex gap-2">
              <button
                className="w-full rounded-md border px-4 py-2 text-sm font-medium"
                onClick={() => setStep(1)}
              >
                Back
              </button>
              <button
                className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
                disabled={!name.trim() || !username.trim() || password.length < 8}
                onClick={() => setStep(3)}
              >
                Next
              </button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <p className="text-sm">
              Ready to create <strong>{householdName}</strong>&apos;s FamilyPlate
              account for <strong>{name}</strong>.
            </p>
            <div className="flex gap-2">
              <button
                className="w-full rounded-md border px-4 py-2 text-sm font-medium"
                onClick={() => setStep(2)}
                disabled={submitting}
              >
                Back
              </button>
              <button
                className="w-full rounded-md bg-primary px-4 py-2 text-sm font-medium text-primary-foreground disabled:opacity-50"
                onClick={handleSubmit}
                disabled={submitting}
              >
                {submitting ? "Creating..." : "Finish setup"}
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
