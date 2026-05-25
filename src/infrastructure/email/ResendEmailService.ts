import { Resend } from 'resend';
import { IEmailService, SendEmailParams } from '@domain/interfaces/IEmailService';
import { ILogger } from '@domain/interfaces/ILogger';
import { PermanentEmailError, TemporaryEmailError } from '@application/errors/NotificationErrors';

export class ResendEmailService implements IEmailService {
  private readonly client: Resend;

  constructor(
    apiKey: string,
    private readonly from: string,
    private readonly logger: ILogger,
  ) {
    this.client = new Resend(apiKey);
  }

  async send(params: SendEmailParams): Promise<void> {
    try {
      const { error } = await this.client.emails.send({
        from: this.from,
        to: params.to,
        subject: params.subject,
        html: params.html,
      });

      if (error) {
        const statusCode = (error as { statusCode?: number }).statusCode;
        this.logger.error('Resend returned an error', {
          to: params.to,
          statusCode,
          message: error.message,
        });

        if (statusCode === 429 || (statusCode !== undefined && statusCode >= 500)) {
          throw new TemporaryEmailError(error.message);
        }
        throw new PermanentEmailError(error.message);
      }
    } catch (err) {
      if (err instanceof TemporaryEmailError || err instanceof PermanentEmailError) {
        throw err;
      }

      const message = err instanceof Error ? err.message : String(err);
      this.logger.error('Unexpected error sending email', { to: params.to, message });
      throw new TemporaryEmailError(message);
    }
  }
}
