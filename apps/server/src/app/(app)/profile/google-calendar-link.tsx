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
          <a href="/api/google-auth/signin/google-calendar?callbackUrl=/profile">
            {connected ? "Reconnect" : "Connect"}
          </a>
        </Button>
      </CardContent>
    </Card>
  );
}
