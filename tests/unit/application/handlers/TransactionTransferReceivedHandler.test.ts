import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransactionTransferReceivedHandler } from '@application/handlers/TransactionTransferReceivedHandler';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { IEmailService } from '@domain/interfaces/IEmailService';

describe('TransactionTransferReceivedHandler', () => {
  let emailService: IEmailService;
  let handler: TransactionTransferReceivedHandler;

  beforeEach(() => {
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    handler = new TransactionTransferReceivedHandler(emailService);
  });

  it('sends email with valid payload', async () => {
    await handler.handle({
      userName: 'Grace',
      userEmail: 'grace@example.com',
      senderName: 'Frank',
      amount: 500,
    });

    expect(emailService.send).toHaveBeenCalledWith({
      to: 'grace@example.com',
      subject: expect.stringContaining('500'),
      html: expect.stringContaining('Frank'),
    });
  });

  it('throws InvalidPayloadError when senderName is missing', async () => {
    await expect(
      handler.handle({ userName: 'Grace', userEmail: 'grace@example.com', amount: 500 }),
    ).rejects.toThrow(InvalidPayloadError);
  });

  it('throws InvalidPayloadError when amount is missing', async () => {
    await expect(
      handler.handle({ userName: 'Grace', userEmail: 'grace@example.com', senderName: 'Frank' }),
    ).rejects.toThrow(InvalidPayloadError);
  });
});
