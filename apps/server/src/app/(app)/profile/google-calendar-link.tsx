import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

export function GoogleCalendarLink({ connected }: { connected: boolean }) {
  return (
    <Card>
      <CardContent className="flex items-center justify-between pt-6">
        <div>
          <p className="text-sm font-medium">📅 Google Calendar</p>
          <p className="text-xs text-muted-foreground">
            {connected
              ? "Connected — meal plans can sync to your calendar."
              : "Connect to sync your weekly meal plan to Google Calendar."}
          </p>
        </div>
        <Button asChild variant={connected ? "outline" : "default"}>
          {/* eslint-disable-next-line @next/next/no-html-link-for-pages -- full-page navigation into NextAuth's own route handler, not an app route Link can optimize */}
          <a href="/api/google-auth/signin/google-calendar?callbackUrl=/profile">
            {connected ? "Reconnect" : "Connect"}
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
