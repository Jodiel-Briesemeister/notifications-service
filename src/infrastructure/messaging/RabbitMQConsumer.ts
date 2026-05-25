import amqplib, { Channel, ChannelModel, ConsumeMessage } from 'amqplib';
import { ProcessNotificationUseCase } from '@application/usecases/ProcessNotificationUseCase';
import { PermanentNotificationError } from '@application/errors/NotificationErrors';
import { ILogger } from '@domain/interfaces/ILogger';

const QUEUE_NAME = 'notifications_email';
const INITIAL_RECONNECT_DELAY_MS = 5_000;
const MAX_RECONNECT_DELAY_MS = 60_000;

export class RabbitMQConsumer {
  private connection: ChannelModel | null = null;
  private channel: Channel | null = null;
  private reconnectDelayMs = INITIAL_RECONNECT_DELAY_MS;
  private shuttingDown = false;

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

      await channel.assertQueue(QUEUE_NAME, { durable: true });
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
    await channel.consume(QUEUE_NAME, async (msg: ConsumeMessage | null) => {
      if (!msg) return;

      let payload: Record<string, unknown>;

      try {
        payload = JSON.parse(msg.content.toString()) as Record<string, unknown>;
      } catch {
        this.logger.error('Failed to parse message as JSON, discarding', {
          content: msg.content.toString().slice(0, 200),
        });
        channel.nack(msg, false, false);
        return;
      }

      const templateId = payload.templateId ?? 'unknown';

      try {
        await this.processNotificationUseCase.execute(payload);
        channel.ack(msg);
        this.logger.info('Message acknowledged', { templateId });
      } catch (err) {
        if (err instanceof PermanentNotificationError) {
          this.logger.error('Permanent error — discarding message', {
            templateId,
            error: err.message,
          });
          channel.nack(msg, false, false);
        } else {
          const message = err instanceof Error ? err.message : String(err);
          this.logger.error('Temporary error — requeuing message', {
            templateId,
            error: message,
          });
          channel.nack(msg, false, true);
        }
      }
    });
  }
}
