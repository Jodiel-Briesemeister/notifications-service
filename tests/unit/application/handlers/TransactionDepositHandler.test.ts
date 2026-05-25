import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransactionDepositHandler } from '@application/handlers/TransactionDepositHandler';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { IEmailService } from '@domain/interfaces/IEmailService';

describe('TransactionDepositHandler', () => {
  let emailService: IEmailService;
  let handler: TransactionDepositHandler;

  beforeEach(() => {
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    handler = new TransactionDepositHandler(emailService);
  });

  it('sends email with valid payload', async () => {
    await handler.handle({ userName: 'Dave', userEmail: 'dave@example.com', amount: 150.5 });

    expect(emailService.send).toHaveBeenCalledWith({
      to: 'dave@example.com',
      subject: expect.stringContaining('150'),
      html: expect.any(String),
    });
  });

  it('throws InvalidPayloadError when amount is missing', async () => {
    await expect(
      handler.handle({ userName: 'Dave', userEmail: 'dave@example.com' }),
    ).rejects.toThrow(InvalidPayloadError);
  });

  it('throws InvalidPayloadError when amount is negative', async () => {
    await expect(
      handler.handle({ userName: 'Dave', userEmail: 'dave@example.com', amount: -50 }),
    ).rejects.toThrow(InvalidPayloadError);
  });

  it('throws InvalidPayloadError when amount is zero', async () => {
    await expect(
      handler.handle({ userName: 'Dave', userEmail: 'dave@example.com', amount: 0 }),
    ).rejects.toThrow(InvalidPayloadError);
  });
});
