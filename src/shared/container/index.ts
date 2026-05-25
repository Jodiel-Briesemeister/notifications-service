import { env } from '@shared/env';
import { WinstonLogger } from '@infrastructure/logger/WinstonLogger';
import { ResendEmailService } from '@infrastructure/email/ResendEmailService';
import { UserRegisteredHandler } from '@application/handlers/UserRegisteredHandler';
import { UserDeactivatedHandler } from '@application/handlers/UserDeactivatedHandler';
import { UserReactivatedHandler } from '@application/handlers/UserReactivatedHandler';
import { TransactionDepositHandler } from '@application/handlers/TransactionDepositHandler';
import { TransactionWithdrawHandler } from '@application/handlers/TransactionWithdrawHandler';
import { TransactionTransferSentHandler } from '@application/handlers/TransactionTransferSentHandler';
import { TransactionTransferReceivedHandler } from '@application/handlers/TransactionTransferReceivedHandler';
import { ProcessNotificationUseCase } from '@application/usecases/ProcessNotificationUseCase';
import { RabbitMQConsumer } from '@infrastructure/messaging/RabbitMQConsumer';
import { NotificationTemplate } from '@domain/enums/NotificationTemplate';
import { INotificationHandler } from '@domain/interfaces/INotificationHandler';

export function buildContainer() {
  const logger = new WinstonLogger();
  const emailService = new ResendEmailService(env.resendApiKey, env.emailFrom, logger);

  const handlers = new Map<string, INotificationHandler>([
    [NotificationTemplate.UserRegistered, new UserRegisteredHandler(emailService)],
    [NotificationTemplate.UserDeactivated, new UserDeactivatedHandler(emailService)],
    [NotificationTemplate.UserReactivated, new UserReactivatedHandler(emailService)],
    [NotificationTemplate.TransactionDeposit, new TransactionDepositHandler(emailService)],
    [NotificationTemplate.TransactionWithdraw, new TransactionWithdrawHandler(emailService)],
    [
      NotificationTemplate.TransactionTransferSent,
      new TransactionTransferSentHandler(emailService),
    ],
    [
      NotificationTemplate.TransactionTransferReceived,
      new TransactionTransferReceivedHandler(emailService),
    ],
  ]);

  const processNotificationUseCase = new ProcessNotificationUseCase(handlers, logger);
  const consumer = new RabbitMQConsumer(env.rabbitmqUrl, processNotificationUseCase, logger);

  return { consumer, logger };
}
