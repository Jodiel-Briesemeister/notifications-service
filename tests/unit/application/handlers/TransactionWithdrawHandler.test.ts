import { describe, it, expect, vi, beforeEach } from 'vitest';
import { TransactionWithdrawHandler } from '@application/handlers/TransactionWithdrawHandler';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { IEmailService } from '@domain/interfaces/IEmailService';

describe('TransactionWithdrawHandler', () => {
  let emailService: IEmailService;
  let handler: TransactionWithdrawHandler;

  beforeEach(() => {
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    handler = new TransactionWithdrawHandler(emailService);
  });

  it('sends email with valid payload', async () => {
    await handler.handle({ userName: 'Eve', userEmail: 'eve@example.com', amount: 200 });

    expect(emailService.send).toHaveBeenCalledWith({
      to: 'eve@example.com',
      subject: expect.stringContaining('200'),
      html: expect.any(String),
    });
  });

  it('throws InvalidPayloadError when amount is missing', async () => {
    await expect(
      handler.handle({ userName: 'Eve', userEmail: 'eve@example.com' }),
    ).rejects.toThrow(InvalidPayloadError);
  });

  it('throws InvalidPayloadError when amount is not a number', async () => {
    await expect(
      handler.handle({ userName: 'Eve', userEmail: 'eve@example.com', amount: '200' }),
    ).rejects.toThrow(InvalidPayloadError);
  });
});
