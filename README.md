# Notifications Service

![CI](https://github.com/Jodiel-Briesemeister/notifications-service/actions/workflows/ci.yml/badge.svg)

A microservice responsible for consuming notification events from RabbitMQ and delivering transactional emails via Resend. Part of the [transactions-api](https://github.com/Jodiel-Briesemeister/transactions-api) ecosystem.

## Tech Stack

- **Runtime:** Node.js + TypeScript
- **Messaging:** RabbitMQ (amqplib)
- **Email:** Resend SDK
- **Validation:** Zod
- **Logging:** Winston
- **Observability:** OpenTelemetry → Grafana (Loki · Tempo · Prometheus)
- **Testing:** Vitest (unit)

## Architecture

```
src/
├── domain/          # Interfaces and enums
├── application/     # Notification handlers, use case, errors
├── infrastructure/  # RabbitMQ consumer, Resend email service, Winston logger
├── shared/          # DI container, environment config, email templates
└── main/            # Entry point, telemetry
```


## Features

- Consumes messages from the `notifications_email` queue
- Routes each message to a dedicated handler by `templateId`
- Dead Letter Queue (DLQ) for permanent failures and retry exhaustion
- Graceful shutdown — waits for pending messages before closing the connection
- Exponential backoff reconnection (5s → 60s) on RabbitMQ disconnection
- Structured logging with Winston
- Full observability stack (traces, metrics, logs) via OpenTelemetry
- Distributed tracing with [transactions-api](https://github.com/Jodiel-Briesemeister/transactions-api) via W3C Trace Context propagation

## Getting Started

### Prerequisites

- Node.js 22+
- Docker and Docker Compose

### Setup

```bash
# Install dependencies
npm install

# Start RabbitMQ
npm run docker:up

# Copy and configure environment variables
cp .env.example .env

# Start development server
npm run dev
```

RabbitMQ management at `http://localhost:15672`.

> **Observability:** The Grafana stack (OTEL Collector, Tempo, Loki, Prometheus) is centralized in [transactions-api](https://github.com/Jodiel-Briesemeister/transactions-api). Run `npm run docker:up` there first to enable distributed tracing across both services. Grafana dashboards at `http://localhost:3001`.

> **Email setup:** A free [Resend](https://resend.com) account is required to obtain the `RESEND_API_KEY`. In sandbox mode (no verified domain), emails can only be delivered to the address used to register the Resend account.

## Message Format

All messages must be published to the `notifications_email` queue as JSON with a `templateId` field.

### User events

| `templateId`           | Required fields                          |
| ---------------------- | ---------------------------------------- |
| `user_registered`      | `userName`, `userEmail`                  |
| `user_deactivated`     | `userName`, `userEmail`                  |
| `user_reactivated`     | `userName`, `userEmail`                  |

### Transaction events

| `templateId`                    | Required fields                                    |
| ------------------------------- | -------------------------------------------------- |
| `transaction_deposit`           | `userName`, `userEmail`, `amount`                  |
| `transaction_withdraw`          | `userName`, `userEmail`, `amount`                  |
| `transaction_transfer_sent`     | `userName`, `userEmail`, `recipientName`, `amount` |
| `transaction_transfer_received` | `userName`, `userEmail`, `senderName`, `amount`    |

## Scripts

```bash
npm run dev              # Start with hot reload
npm run build            # Compile TypeScript
npm run start            # Run compiled build

npm run test:unit        # Unit tests
npm run test:coverage    # Generate coverage report

npm run lint             # Lint source files

npm run docker:up        # Start RabbitMQ and observability stack
npm run docker:down      # Stop containers
```

## Testing

Unit tests cover all seven notification handlers and the routing use case with mocked dependencies.

```bash
npm run test:unit
```

## Commit Convention

This project uses [Conventional Commits](https://www.conventionalcommits.org/) enforced via Commitlint and Husky.
