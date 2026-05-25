import 'dotenv/config';
import { z } from 'zod';

const envSchema = z.object({
  RABBITMQ_URL: z.string().min(1),
  RESEND_API_KEY: z.string().min(1),
  EMAIL_FROM: z.string().min(1),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
  OTEL_SERVICE_NAME: z.string().default('notifications-service'),
  OTEL_SERVICE_VERSION: z.string().default('1.0.0'),
  OTEL_EXPORTER_OTLP_ENDPOINT: z.string().default('http://localhost:4318'),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid environment variables:');
  console.error(parsed.error.format());
  process.exit(1);
}

export const env = {
  rabbitmqUrl: parsed.data.RABBITMQ_URL,
  resendApiKey: parsed.data.RESEND_API_KEY,
  emailFrom: parsed.data.EMAIL_FROM,
  logLevel: parsed.data.LOG_LEVEL,
  otelServiceName: parsed.data.OTEL_SERVICE_NAME,
  otelServiceVersion: parsed.data.OTEL_SERVICE_VERSION,
  otlpEndpoint: parsed.data.OTEL_EXPORTER_OTLP_ENDPOINT,
};
