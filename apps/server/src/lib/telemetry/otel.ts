// Optional OpenTelemetry export — off by default so self-hosters who don't
// want telemetry pay zero cost. When enabled, everything is configured
// through the standard OTEL_EXPORTER_OTLP_* env vars, so the same code path
// works whether the target is Datadog Agent, a local otel-collector, or any
// other OTLP-speaking backend — no vendor-specific SDKs or branching needed.
export async function startOtel(): Promise<void> {
  if (process.env.OTEL_ENABLED !== "1") return;

  const { NodeSDK } = await import("@opentelemetry/sdk-node");
  const { getNodeAutoInstrumentations } = await import(
    "@opentelemetry/auto-instrumentations-node"
  );
  const { OTLPTraceExporter } = await import("@opentelemetry/exporter-trace-otlp-http");
  const { OTLPMetricExporter } = await import("@opentelemetry/exporter-metrics-otlp-http");
  const { PeriodicExportingMetricReader } = await import("@opentelemetry/sdk-metrics");
  const { resourceFromAttributes } = await import("@opentelemetry/resources");
  const { ATTR_SERVICE_NAME } = await import("@opentelemetry/semantic-conventions");

  const serviceName = process.env.OTEL_SERVICE_NAME ?? "familyplate-server";

  const sdk = new NodeSDK({
    resource: resourceFromAttributes({ [ATTR_SERVICE_NAME]: serviceName }),
    traceExporter: new OTLPTraceExporter(),
    metricReader: new PeriodicExportingMetricReader({
      exporter: new OTLPMetricExporter(),
    }),
    instrumentations: [getNodeAutoInstrumentations()],
  });

  sdk.start();
  console.log(
    `OpenTelemetry started (service=${serviceName}, endpoint=${process.env.OTEL_EXPORTER_OTLP_ENDPOINT ?? "default"})`,
  );

  process.on("SIGTERM", () => {
    sdk.shutdown().catch(() => undefined);
  });
}
