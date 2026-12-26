import pino from 'pino';

export const CORRELATION_HEADER = 'x-correlation-id';

export const logger = pino({
  level: process.env.LOG_LEVEL ?? 'info',
  base: { service: 'cui-booking-web' },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: ['authorization', 'password', 'accessToken'],
});

/** A child logger: every line it writes carries the request's correlation id. */
export const requestLogger = (correlationId: string) => logger.child({ correlationId });

export const correlationIdOf = (headers: Headers) => headers.get(CORRELATION_HEADER) ?? crypto.randomUUID();
