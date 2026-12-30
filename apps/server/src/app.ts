import { isLanguage, type Language } from '@mimimi/domain/languages';
import { isSpeakable, lengthOf, MAX_TEXT, normalizeText } from '@mimimi/domain/text';
import Fastify, {
  type FastifyInstance,
  type FastifyRequest,
  type FastifyServerOptions,
} from 'fastify';
import { z } from 'zod';

import type { Store } from './store.js';
import type { Voices } from './voices.js';

import { type AudioFiles, FullError } from './audio.js';
import { createCreations } from './creations.js';
import { servePages } from './pages.js';
import { byteRange } from './range.js';
import { createRateLimiter, visitorKey } from './rate-limit.js';
import { API_CSP, commonHeaders, unlisted } from './security.js';
import { TooLongError } from './speech/limits.js';
import { BusyError, type Synthesizer } from './speech/synthesizer.js';
import { visitorAddress } from './visitor.js';

export interface Limits {
  perMinute: number;
  perHour: number;
}

export interface AppOptions {
  store: Store;
  files: AudioFiles;
  synthesizer: Synthesizer;
  voices: Voices;
  trustProxy: boolean;
  /** For link previews, whose URLs must be absolute. */
  origin: string;
  /** The built web app; without it, the API only (tests). */
  webRoot?: string | undefined;
  logger?: FastifyServerOptions['logger'];
  /** Creations per visitor. */
  limits?: Limits;
}

/** An answer the API gives on purpose: a status and a small JSON body, never an internal message. */
class Refusal extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    readonly retryAfter?: number,
  ) {
    super(code);
  }
}

/** The refusals that come from further in; any other error is a fault. */
const refusalOf = (error: unknown): unknown => {
  if (error instanceof BusyError) {
    return new Refusal(503, 'busy', 10);
  }
  if (error instanceof FullError) {
    return new Refusal(503, 'full');
  }
  return error instanceof TooLongError ? new Refusal(422, 'tooLong') : error;
};

const createBody = z.object({
  text: z
    .string()
    // Before normalizing, so that nobody makes it work through a megabyte of spaces.
    .max(MAX_TEXT * 4)
    .transform(normalizeText)
    .refine((text) => lengthOf(text) <= MAX_TEXT),
  language: z.custom<Language>(isLanguage),
  voice: z.string().optional(),
});

/** Request logs: the method, the route's pattern and the status. Never what someone wrote, nor their address. */
const serializers = {
  req: (request: { method: string; routeOptions?: { url?: string | undefined } | undefined }) => ({
    method: request.method,
    route: request.routeOptions?.url ?? 'unmatched',
  }),
  res: (reply: { statusCode: number }) => ({ statusCode: reply.statusCode }),
};

export const buildApp = ({
  store,
  files,
  synthesizer,
  voices,
  trustProxy,
  origin,
  webRoot,
  logger = false,
  limits = { perMinute: 12, perHour: 120 },
}: AppOptions): FastifyInstance => {
  const app = Fastify({
    logger: logger === false || logger === true ? logger : { ...logger, serializers },
    // Longer than a reverse proxy's usual idle timeout (60s), so the proxy closes idle connections first.
    keepAliveTimeout: 75_000,
    bodyLimit: 16 * 1024,
  });
  const creations = createCreations({ store, files, synthesizer, voices });

  const perMinute = createRateLimiter({ limit: limits.perMinute, windowMs: 60_000 });
  const perHour = createRateLimiter({ limit: limits.perHour, windowMs: 60 * 60_000 });
  const limit = (request: FastifyRequest): void => {
    const visitor = visitorKey(
      visitorAddress(request.headers['x-forwarded-for'], request.ip, trustProxy),
    );
    if (!perMinute(visitor)) {
      throw new Refusal(429, 'rateLimited', 60);
    }
    if (!perHour(visitor)) {
      throw new Refusal(429, 'rateLimited', 60 * 60);
    }
  };

  // A fault never reaches the client as its message.
  app.setErrorHandler(async (error, request, reply) => {
    const refusal = refusalOf(error);
    if (error instanceof FullError) {
      request.log.error(
        'No room for new recordings: raise AUDIO_MAX_MB, and the volume if need be',
      );
    }
    if (refusal instanceof Refusal) {
      if (refusal.retryAfter !== undefined) {
        void reply.header('retry-after', String(refusal.retryAfter));
      }
      return reply.code(refusal.status).send({ error: refusal.code });
    }
    const { statusCode, code, message } = (error ?? {}) as {
      statusCode?: unknown;
      code?: unknown;
      message?: unknown;
    };
    if (typeof statusCode === 'number' && statusCode >= 400 && statusCode < 500) {
      return reply.code(statusCode).send({ error: 'invalid' });
    }
    // A database error's message can quote the row, so what someone wrote: its SQLSTATE is enough. Any other says
    // what broke (a missing voice, a full disk).
    request.log.error(typeof code === 'string' ? { code } : { message }, 'Request failed');
    return reply.code(500).send({ error: 'unexpected' });
  });

  // Fastify's own answers with the URL, and logs it: a creation's id, or whatever someone typed.
  app.setNotFoundHandler(async (_request, reply) =>
    commonHeaders(reply)
      .code(404)
      .header('content-type', 'text/plain; charset=utf-8')
      .send('Not found'),
  );

  // Liveness only; not logged, since probes run every few seconds.
  app.get('/healthz', { logLevel: 'silent' }, async () => ({ status: 'ok' }));

  void app.register(
    async (api) => {
      api.addHook('onRequest', async (_request, reply) => {
        unlisted(commonHeaders(reply))
          .header('cache-control', 'no-store')
          .header('content-security-policy', API_CSP);
      });

      const found = async (id: string) => {
        const creation = await creations.find(id);
        if (!creation) {
          throw new Refusal(404, 'notFound');
        }
        return creation;
      };

      // The first voice of each language is its default.
      api.get('/voices', async () =>
        voices.enabled.map(({ id, name, language }) => ({ id, name, language })),
      );

      api.post('/creations', async (request, reply) => {
        const body = createBody.safeParse(request.body);
        if (!body.success) {
          throw new Refusal(400, 'invalid');
        }
        const { text, language, voice: voiceId } = body.data;
        const voice = voices.pick(language, voiceId);
        if (!voice) {
          throw new Refusal(400, 'unknownVoice');
        }
        if (!isSpeakable(text)) {
          throw new Refusal(422, 'nothingToSay');
        }
        limit(request);
        const creation = await creations.create(text, voice);
        if (!creation) {
          throw new Refusal(422, 'nothingToSay');
        }
        return reply.code(201).send({ id: creation.id });
      });

      api.get<{ Params: { id: string } }>('/creations/:id', async (request) => {
        const { id, text, language, voice, durationMs } = await found(request.params.id);
        return { id, text, language, voice, durationMs };
      });

      api.get<{ Params: { id: string } }>('/creations/:id/audio.mp3', async (request, reply) => {
        const mp3 = await creations.audio(await found(request.params.id));
        void reply.headers({
          'content-type': 'audio/mpeg',
          'accept-ranges': 'bytes',
          'cache-control': 'public, max-age=31536000, immutable',
        });
        const range = byteRange(request.headers.range, mp3.length);
        if (range === null) {
          return reply.code(416).header('content-range', `bytes */${mp3.length}`).send();
        }
        if (range === undefined) {
          return reply.send(mp3);
        }
        return reply
          .code(206)
          .header('content-range', `bytes ${range.start}-${range.end}/${mp3.length}`)
          .send(mp3.subarray(range.start, range.end + 1));
      });

      api.setNotFoundHandler(async (_request, reply) =>
        reply.code(404).send({ error: 'notFound' }),
      );
    },
    { prefix: '/api' },
  );

  if (webRoot !== undefined) {
    servePages(app, { webRoot, origin, creations });
  }

  return app;
};
