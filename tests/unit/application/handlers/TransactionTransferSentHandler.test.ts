import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransactionTransferSentHandler } from '@application/handlers/TransactionTransferSentHandler';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { IEmailService } from '@domain/interfaces/IEmailService';

describe('TransactionTransferSentHandler', () => {
  let emailService: IEmailService;
  let handler: TransactionTransferSentHandler;

  beforeEach(() => {
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    handler = new TransactionTransferSentHandler(emailService);
  });

  it('sends email with valid payload', async () => {
    await handler.handle({
      userName: 'Frank',
      userEmail: 'frank@example.com',
      recipientName: 'Grace',
      amount: 500,
    });

    expect(emailService.send).toHaveBeenCalledWith({
      to: 'frank@example.com',
      subject: expect.stringContaining('Grace'),
      html: expect.stringContaining('Grace'),
    });
  });

  it('throws InvalidPayloadError when recipientName is missing', async () => {
    await expect(
      handler.handle({ userName: 'Frank', userEmail: 'frank@example.com', amount: 500 }),
    ).rejects.toThrow(InvalidPayloadError);
  });

  it('throws InvalidPayloadError when amount is missing', async () => {
    await expect(
      handler.handle({ userName: 'Frank', userEmail: 'frank@example.com', recipientName: 'Grace' }),
    ).rejects.toThrow(InvalidPayloadError);
  });
});
