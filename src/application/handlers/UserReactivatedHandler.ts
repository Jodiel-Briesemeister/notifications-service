import { z } from 'zod';
import { INotificationHandler } from '@domain/interfaces/INotificationHandler';
import { IEmailService } from '@domain/interfaces/IEmailService';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { wrapEmailHtml } from '@shared/emailTemplate';

const schema = z.object({
  userName: z.string().min(1),
  userEmail: z.string().email(),
});

export class UserReactivatedHandler implements INotificationHandler {
  constructor(private readonly emailService: IEmailService) {}

  async handle(payload: Record<string, unknown>): Promise<void> {
    const result = schema.safeParse(payload);
    if (!result.success) {
      throw new InvalidPayloadError('user_reactivated', result.error.message);
    }

    const { userName, userEmail } = result.data;

    await this.emailService.send({
      to: userEmail,
      subject: 'Sua conta foi reativada',
      html: wrapEmailHtml(`
        <h2 style="color:#333;margin-top:0;">Conta reativada</h2>
        <p style="color:#555;line-height:1.6;">Olá, <strong>${userName}</strong>!</p>
        <p style="color:#555;line-height:1.6;">
          Sua conta foi reativada com sucesso. Você já pode voltar a realizar e receber transações normalmente.
        </p>
        <p style="color:#555;line-height:1.6;">
          Se você não solicitou a reativação, entre em contato com nosso suporte.
        </p>
      `),
    });
  }
}
