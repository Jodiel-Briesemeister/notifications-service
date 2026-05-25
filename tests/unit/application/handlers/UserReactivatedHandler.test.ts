import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserReactivatedHandler } from '@application/handlers/UserReactivatedHandler';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { IEmailService } from '@domain/interfaces/IEmailService';

describe('UserReactivatedHandler', () => {
  let emailService: IEmailService;
  let handler: UserReactivatedHandler;

  beforeEach(() => {
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    handler = new UserReactivatedHandler(emailService);
  });

  it('sends email with valid payload', async () => {
    await handler.handle({ userName: 'Carol', userEmail: 'carol@example.com' });

    expect(emailService.send).toHaveBeenCalledWith({
      to: 'carol@example.com',
      subject: expect.stringContaining('reativada'),
      html: expect.any(String),
    });
  });

  it('throws InvalidPayloadError when fields are missing', async () => {
    await expect(handler.handle({})).rejects.toThrow(InvalidPayloadError);
  });
});
