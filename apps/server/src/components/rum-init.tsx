"use client";

import { useEffect } from "react";

interface RumConfig {
  enabled: boolean;
  applicationId: string;
  clientToken: string;
  site: string;
}

// Client-side only, and safe to no-op — unlike the server-side OTel SDK,
// this can be turned on/off live from Settings without a restart, since it's
// just a browser script init, not a process-wide instrumentation hook.
export function RumInit({ enabled, applicationId, clientToken, site }: RumConfig) {
  useEffect(() => {
    if (!enabled || !applicationId || !clientToken) return;

    let cancelled = false;
    import("@datadog/browser-rum").then(({ datadogRum }) => {
      if (cancelled) return;
      datadogRum.init({
        applicationId,
        clientToken,
        site,
        service: "familyplate",
        env: process.env.NODE_ENV,
        sessionSampleRate: 100,
        sessionReplaySampleRate: 0,
        trackUserInteractions: true,
        trackResources: true,
        trackLongTasks: true,
      });
    });

    return () => {
      cancelled = true;
    };
  }, [enabled, applicationId, clientToken, site]);

  return null;
}
