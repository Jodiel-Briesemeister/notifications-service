import amqplib, { Channel, ChannelModel, ConsumeMessage } from 'amqplib';
import {
  context,
  propagation,
  trace,
  ROOT_CONTEXT,
  SpanKind,
  SpanStatusCode,
} from '@opentelemetry/api';
import { ProcessNotificationUseCase } from '@application/usecases/ProcessNotificationUseCase';
import { PermanentNotificationError } from '@application/errors/NotificationErrors';
import { ILogger } from '@domain/interfaces/ILogger';

const tracer = trace.getTracer('notifications-service');

const QUEUE_NAME = 'notifications_email';
const DLX_NAME = 'notifications_dlx';
const DLQ_NAME = 'notifications_email_dead';
const MAX_RETRIES = 3;
const INITIAL_RECONNECT_DELAY_MS = 5_000;
const MAX_RECONNECT_DELAY_MS = 60_000;

export class RabbitMQConsumer {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private consumerTag: string | null = null;
  private reconnectDelayMs = INITIAL_RECONNECT_DELAY_MS;
  private shuttingDown = false;
  private pendingMessages = 0;
  private resolveShutdown: (() => void) | null = null;

  constructor(
    private readonly url: string,
    private readonly processNotificationUseCase: ProcessNotificationUseCase,
    private readonly logger: ILogger,
  ) {}

  async start(): Promise<void> {
    await this.connect();
  }

  async stop(): Promise<void> {
    this.shuttingDown = true;

    if (this.channel && this.consumerTag) {
      await this.channel.cancel(this.consumerTag).catch(() => {});
    }

    if (this.pendingMessages > 0) {
      this.logger.info('Waiting for pending messages to complete...', {
        count: this.pendingMessages,
      });
      await new Promise<void>((resolve) => {
        this.resolveShutdown = resolve;
      });
    }

    try {
      await this.channel?.close();
      await this.connection?.close();
    } catch {}

    this.logger.info('RabbitMQ consumer stopped');
  }

  private async connect(): Promise<void> {
    if (this.shuttingDown) return;

    try {
      const connection = await amqplib.connect(this.url);
      const channel = await connection.createChannel();

      await channel.assertExchange(DLX_NAME, 'direct', { durable: true });
      await channel.assertQueue(DLQ_NAME, { durable: true });
      await channel.bindQueue(DLQ_NAME, DLX_NAME, QUEUE_NAME);
      await channel.assertQueue(QUEUE_NAME, {
        durable: true,
        arguments: {
          'x-dead-letter-exchange': DLX_NAME,
          'x-dead-letter-routing-key': QUEUE_NAME,
        },
      });
      await channel.prefetch(10);

      this.connection = connection;
      this.channel = channel;
      this.reconnectDelayMs = INITIAL_RECONNECT_DELAY_MS;
      this.logger.info('Connected to RabbitMQ', { queue: QUEUE_NAME });

      channel.on('error', (err: Error) => {
        this.logger.error('RabbitMQ channel error', { message: err.message });
      });

      connection.on('error', (err: Error) => {
        this.logger.error('RabbitMQ connection error', { message: err.message });
      });

      connection.on('close', () => {
        if (!this.shuttingDown) {
          this.logger.warn('RabbitMQ connection closed, reconnecting...', {
            delayMs: this.reconnectDelayMs,
          });
          setTimeout(() => void this.connect(), this.reconnectDelayMs);
        }
      });

      await this.consume(channel);
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err);
      this.logger.error('Failed to connect to RabbitMQ, retrying...', {
        delayMs: this.reconnectDelayMs,
        message,
      });

      const delay = this.reconnectDelayMs;
      this.reconnectDelayMs = Math.min(this.reconnectDelayMs * 2, MAX_RECONNECT_DELAY_MS);
      setTimeout(() => void this.connect(), delay);
    }
  }

  private async consume(channel: Channel): Promise<void> {
    const { consumerTag } = await channel.consume(
      QUEUE_NAME,
      async (msg: ConsumeMessage | null) => {
        if (!msg) return;

        this.pendingMessages++;

        const headers = (msg.properties.headers ?? {}) as Record<string, unknown>;
        const parentContext = propagation.extract(ROOT_CONTEXT, headers);

        const span = tracer.startSpan(
          `${QUEUE_NAME} process`,
          {
            kind: SpanKind.CONSUMER,
            attributes: {
              'messaging.system': 'rabbitmq',
              'messaging.destination.name': QUEUE_NAME,
              'messaging.operation': 'process',
            },
          },
          parentContext,
        );

        try {
          await context.with(trace.setSpan(parentContext, span), async () => {
            let payload: Record<string, unknown>;

            try {
              payload = JSON.parse(msg.content.toString()) as Record<string, unknown>;
            } catch {
              this.logger.error('Failed to parse message as JSON, sending to DLQ', {
                content: msg.content.toString().slice(0, 200),
              });
              span.setStatus({ code: SpanStatusCode.ERROR, message: 'Invalid JSON' });
              channel.nack(msg, false, false);
              return;
            }

            const templateId = payload.templateId ?? 'unknown';
            span.setAttribute('notification.template_id', String(templateId));

            try {
              await this.processNotificationUseCase.execute(payload);
              span.setStatus({ code: SpanStatusCode.OK });
              channel.ack(msg);
              this.logger.info('Message acknowledged', { templateId });
            } catch (err) {
              const errorMessage = err instanceof Error ? err.message : String(err);
              span.setStatus({ code: SpanStatusCode.ERROR, message: errorMessage });

              if (err instanceof PermanentNotificationError) {
                this.logger.error('Permanent error — sending to DLQ', {
                  templateId,
                  error: errorMessage,
                });
                channel.nack(msg, false, false);
              } else {
                const retryCount =
                  (msg.properties.headers?.['x-retry-count'] as number | undefined) ?? 0;

                if (retryCount < MAX_RETRIES) {
                  this.logger.warn('Retrying message', {
                    templateId,
                    error: errorMessage,
                    attempt: retryCount + 1,
                    maxRetries: MAX_RETRIES,
                  });
                  channel.ack(msg);
                  channel.publish('', QUEUE_NAME, msg.content, {
                    persistent: true,
                    headers: { ...msg.properties.headers, 'x-retry-count': retryCount + 1 },
                  });
                } else {
                  this.logger.error('Retry limit reached — sending to DLQ', {
                    templateId,
                    error: errorMessage,
                    attempts: retryCount + 1,
                  });
                  channel.nack(msg, false, false);
                }
              }
            }
          });
        } finally {
          span.end();
          this.pendingMessages--;
          if (this.shuttingDown && this.pendingMessages === 0) {
            this.resolveShutdown?.();
          }
        }
      },
    );

    this.consumerTag = consumerTag;
  }
}
