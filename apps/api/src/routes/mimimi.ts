import { createReadStream } from 'node:fs';
import { access } from 'node:fs/promises';
import path from 'node:path';

import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import type { CreateMimimiRequest, MimimiEntryResponse } from '@mimimi/types';

import type { AppEnv } from '../env.js';
import type { MimimiService } from '../services/mimimi-service.js';

const BodySchema: z.ZodType<CreateMimimiRequest> = z.object({
  text: z.string().min(1).max(320),
  language: z.enum(['en', 'es']).optional(),
});

const ParamsSchema = z.object({
  code: z
    .string()
    .min(4)
    .max(12)
    .regex(/^[A-Za-z0-9]+$/),
});

const toResponse = (
  entry: Awaited<ReturnType<MimimiService['createEntry']>>,
  env: AppEnv,
): MimimiEntryResponse => ({
  id: entry.id,
  shortCode: entry.shortCode,
  language: entry.language,
  originalText: entry.originalText,
  mimimiText: entry.transformedText,
  stats: entry.stats,
  durationMs: entry.durationMs,
  createdAt: entry.createdAt,
  audioUrl: new URL(`/api/mimimi/${entry.shortCode}/audio`, env.baseUrl).toString(),
  shareUrl: new URL(`/m/${entry.shortCode}`, env.webAppOrigin).toString(),
});

interface RouteOptions {
  mimimiService: MimimiService;
  env: AppEnv;
}

export const registerMimimiRoutes = async (app: FastifyInstance, options: RouteOptions) => {
  app.post('/api/mimimi', async (request, reply) => {
    const body = BodySchema.parse(request.body);
    const entry = await options.mimimiService.createEntry(body);
    return reply.code(201).send(toResponse(entry, options.env));
  });

  app.get('/api/mimimi/:code', async (request, reply) => {
    const params = ParamsSchema.parse(request.params);
    const entry = await options.mimimiService.getByCode(params.code.toUpperCase());
    return reply.send(toResponse(entry, options.env));
  });

  app.get('/api/mimimi/:code/audio', async (request, reply) => {
    const params = ParamsSchema.parse(request.params);
    const entry = await options.mimimiService.getByCode(params.code.toUpperCase());
    const audioPath = path.join(options.env.audioDir, entry.audioFilename);

    try {
      await access(audioPath);
    } catch (error) {
      request.log.error({ error, audioPath }, 'Audio file missing');
      return reply.code(404).send({ error: 'Audio not found' });
    }

    reply.header('Content-Type', 'audio/wav');
    reply.header('Cache-Control', 'public, max-age=31536000, immutable');
    return reply.send(createReadStream(audioPath));
  });
};
