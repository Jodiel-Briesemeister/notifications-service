import { describe, it, expect, vi, beforeEach } from 'vitest';
import { UserRegisteredHandler } from '@application/handlers/UserRegisteredHandler';
import { InvalidPayloadError } from '@application/errors/NotificationErrors';
import { IEmailService } from '@domain/interfaces/IEmailService';

describe('UserRegisteredHandler', () => {
  let emailService: IEmailService;
  let handler: UserRegisteredHandler;

  beforeEach(() => {
    emailService = { send: vi.fn().mockResolvedValue(undefined) };
    handler = new UserRegisteredHandler(emailService);
  });

  it('sends email with valid payload', async () => {
    await handler.handle({ templateId: 'user_registered', userName: 'Alice', userEmail: 'alice@example.com' });

    expect(emailService.send).toHaveBeenCalledWith({
      to: 'alice@example.com',
      subject: expect.stringContaining('Alice'),
      html: expect.any(String),
    });
  });

  it('throws InvalidPayloadError when userName is missing', async () => {
    await expect(
      handler.handle({ userEmail: 'alice@example.com' }),
    ).rejects.toThrow(InvalidPayloadError);
  });

  it('throws InvalidPayloadError when userEmail is missing', async () => {
    await expect(
      handler.handle({ userName: 'Alice' }),
    ).rejects.toThrow(InvalidPayloadError);
  });

  it('throws InvalidPayloadError when userEmail is invalid', async () => {
    await expect(
      handler.handle({ userName: 'Alice', userEmail: 'not-an-email' }),
    ).rejects.toThrow(InvalidPayloadError);
  });
});
