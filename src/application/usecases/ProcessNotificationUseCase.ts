import { INotificationHandler } from '@domain/interfaces/INotificationHandler';
import { ILogger } from '@domain/interfaces/ILogger';
import { UnknownTemplateError } from '@application/errors/NotificationErrors';

export class ProcessNotificationUseCase {
  constructor(
    private readonly handlers: Map<string, INotificationHandler>,
    private readonly logger: ILogger,
  ) {}

  async execute(payload: Record<string, unknown>): Promise<void> {
    const templateId = payload.templateId;

    if (typeof templateId !== 'string' || !templateId) {
      throw new UnknownTemplateError(String(templateId ?? 'undefined'));
    }

    const handler = this.handlers.get(templateId);
    if (!handler) {
      throw new UnknownTemplateError(templateId);
    }

    this.logger.debug('Routing message to handler', { templateId });
    await handler.handle(payload);
    this.logger.info('Email sent', { templateId, to: payload.to });
  }
}
