import { describe, it, expect, vi, beforeEach } from 'vitest';
import { ProcessNotificationUseCase } from '@application/usecases/ProcessNotificationUseCase';
import { UnknownTemplateError } from '@application/errors/NotificationErrors';
import { INotificationHandler } from '@domain/interfaces/INotificationHandler';
import { ILogger } from '@domain/interfaces/ILogger';

function makeLogger(): ILogger {
  return { info: vi.fn(), warn: vi.fn(), error: vi.fn(), debug: vi.fn() };
}

describe('ProcessNotificationUseCase', () => {
  let handler: INotificationHandler;
  let useCase: ProcessNotificationUseCase;

  beforeEach(() => {
    handler = { handle: vi.fn().mockResolvedValue(undefined) };
    const handlers = new Map<string, INotificationHandler>([['user_registered', handler]]);
    useCase = new ProcessNotificationUseCase(handlers, makeLogger());
  });

  it('routes to the correct handler', async () => {
    await useCase.execute({ templateId: 'user_registered', userName: 'Alice', userEmail: 'alice@example.com' });
    expect(handler.handle).toHaveBeenCalledOnce();
  });

  it('passes the full payload to the handler', async () => {
    const payload = { templateId: 'user_registered', userName: 'Alice', userEmail: 'alice@example.com' };
    await useCase.execute(payload);
    expect(handler.handle).toHaveBeenCalledWith(payload);
  });

  it('throws UnknownTemplateError for an unregistered templateId', async () => {
    await expect(
      useCase.execute({ templateId: 'does_not_exist' }),
    ).rejects.toThrow(UnknownTemplateError);
  });

  it('throws UnknownTemplateError when templateId is missing', async () => {
    await expect(useCase.execute({})).rejects.toThrow(UnknownTemplateError);
  });

  it('throws UnknownTemplateError when templateId is not a string', async () => {
    await expect(useCase.execute({ templateId: 42 })).rejects.toThrow(UnknownTemplateError);
  });

  it('propagates errors thrown by the handler', async () => {
    const error = new Error('handler failed');
    vi.mocked(handler.handle).mockRejectedValueOnce(error);
    await expect(useCase.execute({ templateId: 'user_registered' })).rejects.toThrow('handler failed');
  });
});
