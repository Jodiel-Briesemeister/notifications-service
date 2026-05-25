export interface INotificationHandler {
  handle(payload: Record<string, unknown>): Promise<void>;
}
