import { requireUser } from "@/lib/auth/session";
import { ProfileForm } from "./profile-form";
import { GoogleCalendarLink } from "./google-calendar-link";

export default async function ProfilePage() {
  const user = await requireUser();

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <h1 className="text-lg font-semibold">Profile</h1>

      <section>
        <h2 className="mb-3 text-base font-medium">Your information</h2>
        <ProfileForm
          initial={{ name: user.name, username: user.username, email: user.email ?? "" }}
        />
      </section>

      <section>
        <h2 className="mb-3 text-base font-medium">Google account</h2>
        <GoogleCalendarLink connected={Boolean(user.googleRefreshToken)} />
      </section>
    </div>
  );
}
