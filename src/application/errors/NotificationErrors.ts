export class PermanentNotificationError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'PermanentNotificationError';
  }
}

export class UnknownTemplateError extends PermanentNotificationError {
  constructor(templateId: string) {
    super(`Unknown templateId: "${templateId}"`);
    this.name = 'UnknownTemplateError';
  }
}

export class InvalidPayloadError extends PermanentNotificationError {
  constructor(templateId: string, details: string) {
    super(`Invalid payload for templateId "${templateId}": ${details}`);
    this.name = 'InvalidPayloadError';
  }
}

export class PermanentEmailError extends PermanentNotificationError {
  constructor(message: string) {
    super(`Permanent email send failure: ${message}`);
    this.name = 'PermanentEmailError';
  }
}

export class TemporaryEmailError extends Error {
  constructor(message: string) {
    super(`Temporary email send failure: ${message}`);
    this.name = 'TemporaryEmailError';
  }
}
