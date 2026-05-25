import { z } from 'zod';
import { INotificationHandler } from '@domain/interfaces/INotificationHandler';
import { IEmailService } from '@domain/interfaces/IEmailService';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { wrapEmailHtml } from '@shared/emailTemplate';

const schema = z.object({
  userName: z.string().min(1),
  userEmail: z.string().email(),
});

export class UserRegisteredHandler implements INotificationHandler {
  constructor(private readonly emailService: IEmailService) {}

  async handle(payload: Record<string, unknown>): Promise<void> {
    const result = schema.safeParse(payload);
    if (!result.success) {
      throw new InvalidPayloadError('user_registered', result.error.message);
    }

    const { userName, userEmail } = result.data;

    await this.emailService.send({
      to: userEmail,
      subject: `Bem-vindo(a) à plataforma, ${userName}!`,
      html: wrapEmailHtml(`
        <h2 style="color:#333;margin-top:0;">Conta criada com sucesso</h2>
        <p style="color:#555;line-height:1.6;">Olá, <strong>${userName}</strong>!</p>
        <p style="color:#555;line-height:1.6;">
          Sua conta foi criada com sucesso. A partir de agora você pode realizar depósitos,
          saques e transferências diretamente pela plataforma.
        </p>
        <p style="color:#555;line-height:1.6;">
          Se você não realizou este cadastro, entre em contato com nosso suporte imediatamente.
        </p>
      `),
    });
  }
}
