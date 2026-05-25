import './telemetry';
import { buildContainer } from '@shared/container';
import { shutdownTelemetry } from './telemetry';

const { consumer, logger } = buildContainer();

async function shutdown(signal: string) {
  logger.info(`Received ${signal}, shutting down gracefully...`);
  await consumer.stop();
  await shutdownTelemetry();
  process.exit(0);
}

process.on('SIGTERM', () => void shutdown('SIGTERM'));
process.on('SIGINT', () => void shutdown('SIGINT'));

process.on('uncaughtException', (err) => {
  logger.error('Uncaught exception', { message: err.message, stack: err.stack });
  process.exit(1);
});

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled rejection', { reason: String(reason) });
  process.exit(1);
});

consumer.start().catch((err: unknown) => {
  const message = err instanceof Error ? err.message : String(err);
  logger.error('Fatal error starting consumer', { message });
  process.exit(1);
});
