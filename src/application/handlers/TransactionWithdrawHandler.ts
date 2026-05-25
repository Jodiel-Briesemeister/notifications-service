import { z } from 'zod';
import { INotificationHandler } from '@domain/interfaces/INotificationHandler';
import { IEmailService } from '@domain/interfaces/IEmailService';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { wrapEmailHtml, formatCurrency } from '@shared/emailTemplate';

const schema = z.object({
  userName: z.string().min(1),
  userEmail: z.string().email(),
  amount: z.number().positive(),
});

export class TransactionWithdrawHandler implements INotificationHandler {
  constructor(private readonly emailService: IEmailService) {}

  async handle(payload: Record<string, unknown>): Promise<void> {
    const result = schema.safeParse(payload);
    if (!result.success) {
      throw new InvalidPayloadError('transaction_withdraw', result.error.message);
    }

    const { userName, userEmail, amount } = result.data;
    const formattedAmount = formatCurrency(amount);

    await this.emailService.send({
      to: userEmail,
      subject: `Saque de ${formattedAmount} confirmado`,
      html: wrapEmailHtml(`
        <h2 style="color:#333;margin-top:0;">Saque confirmado</h2>
        <p style="color:#555;line-height:1.6;">Olá, <strong>${userName}</strong>!</p>
        <p style="color:#555;line-height:1.6;">
          Seu saque foi processado com sucesso.
        </p>
        <div style="background-color:#f9f9f9;border-left:4px solid #f44336;padding:16px;margin:20px 0;border-radius:4px;">
          <p style="margin:0;color:#555;">Valor sacado</p>
          <p style="margin:4px 0 0;font-size:24px;font-weight:bold;color:#f44336;">${formattedAmount}</p>
        </div>
        <p style="color:#555;line-height:1.6;">
          Se você não reconhece esta operação, entre em contato com nosso suporte imediatamente.
        </p>
      `),
    });
  }
}
