export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    // Started first so auto-instrumentation can patch modules (http, better-sqlite3, ...)
    // before the rest of the app imports and uses them.
    const { startOtel } = await import("./lib/telemetry/otel");
    await startOtel();

    const { runStartup } = await import("./app/startup");
    await runStartup();
  }
}
