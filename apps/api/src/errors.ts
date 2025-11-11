import type { FastifyReply, FastifyRequest } from 'fastify';
import { ZodError } from 'zod';

export class ServiceError extends Error {
  constructor(message: string, public readonly statusCode: number, public readonly details?: unknown) {
    super(message);
    this.name = this.constructor.name;
  }
}

export class ValidationError extends ServiceError {
  constructor(message: string, details?: unknown) {
    super(message, 400, details);
  }
}

export class NotFoundError extends ServiceError {
  constructor(message: string) {
    super(message, 404);
  }
}

export const createErrorHandler = () =>
  function errorHandler(error: Error, request: FastifyRequest, reply: FastifyReply) {
    if (error instanceof ServiceError) {
      return reply.code(error.statusCode).send({
        error: error.message,
        details: error.details,
      });
    }

    if (error instanceof ZodError) {
      return reply.code(400).send({
        error: 'Invalid payload',
        details: error.flatten(),
      });
    }

    request.log.error(error, 'Unexpected error');
    return reply.code(500).send({ error: 'Unexpected error' });
  };
