import { z } from 'zod';
import { INotificationHandler } from '@domain/interfaces/INotificationHandler';
import { IEmailService } from '@domain/interfaces/IEmailService';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { wrapEmailHtml, formatCurrency } from '@shared/emailTemplate';

const schema = z.object({
  userName: z.string().min(1),
  userEmail: z.string().email(),
  recipientName: z.string().min(1),
  amount: z.number().positive(),
});

export class TransactionTransferSentHandler implements INotificationHandler {
  constructor(private readonly emailService: IEmailService) {}

  async handle(payload: Record<string, unknown>): Promise<void> {
    const result = schema.safeParse(payload);
    if (!result.success) {
      throw new InvalidPayloadError('transaction_transfer_sent', result.error.message);
    }

    const { userName, userEmail, recipientName, amount } = result.data;
    const formattedAmount = formatCurrency(amount);

    await this.emailService.send({
      to: userEmail,
      subject: `Transferência de ${formattedAmount} enviada para ${recipientName}`,
      html: wrapEmailHtml(`
        <h2 style="color:#333;margin-top:0;">Transferência enviada</h2>
        <p style="color:#555;line-height:1.6;">Olá, <strong>${userName}</strong>!</p>
        <p style="color:#555;line-height:1.6;">
          Sua transferência foi realizada com sucesso.
        </p>
        <div style="background-color:#f9f9f9;border-left:4px solid #2196f3;padding:16px;margin:20px 0;border-radius:4px;">
          <p style="margin:0;color:#555;">Destinatário</p>
          <p style="margin:4px 0 8px;font-weight:bold;color:#333;">${recipientName}</p>
          <p style="margin:0;color:#555;">Valor transferido</p>
          <p style="margin:4px 0 0;font-size:24px;font-weight:bold;color:#2196f3;">${formattedAmount}</p>
        </div>
        <p style="color:#555;line-height:1.6;">
          Se você não reconhece esta operação, entre em contato com nosso suporte imediatamente.
        </p>
      `),
    });
  }
}
