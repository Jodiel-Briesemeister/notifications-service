import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserDeactivatedHandler } from '@application/handlers/UserDeactivatedHandler';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { IEmailService } from '@domain/interfaces/IEmailService';

describe('UserDeactivatedHandler', () => {
  let emailService: IEmailService;
  let handler: UserDeactivatedHandler;

  beforeEach(() => {
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    handler = new UserDeactivatedHandler(emailService);
  });

  it('sends email with valid payload', async () => {
    await handler.handle({ userName: 'Bob', userEmail: 'bob@example.com' });

    expect(emailService.send).toHaveBeenCalledWith({
      to: 'bob@example.com',
      subject: expect.stringContaining('desativada'),
      html: expect.any(String),
    });
  });

  it('throws InvalidPayloadError when fields are missing', async () => {
    await expect(handler.handle({ userName: 'Bob' })).rejects.toThrow(InvalidPayloadError);
  });

  it('throws InvalidPayloadError when userEmail is invalid', async () => {
    await expect(
      handler.handle({ userName: 'Bob', userEmail: 'bad' }),
    ).rejects.toThrow(InvalidPayloadError);
  });
});
