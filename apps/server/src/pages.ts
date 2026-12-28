import type { FastifyInstance } from 'fastify';

import { type Language, preferredLanguage } from '@mimimi/domain/languages';
import { toMimimi } from '@mimimi/domain/text';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { extname, join, relative, sep } from 'node:path';

import type { Creations } from './creations.js';
import type { Creation } from './store.js';

import { commonHeaders, PAGE_CSP, unlisted } from './security.js';

const TYPES: Readonly<Record<string, string>> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.txt': 'text/plain; charset=utf-8',
  '.woff2': 'font/woff2',
};

interface File {
  body: Buffer;
  type: string;
  immutable: boolean;
}

/** The built web app, read into memory at start: a few small files. */
const walk = (root: string, dir = root): Array<[string, File]> =>
  readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) {
      return walk(root, path);
    }
    const url = `/${relative(root, path).split(sep).join('/')}`;
    const file: File = {
      body: readFileSync(path),
      type: TYPES[extname(name)] ?? 'application/octet-stream',
      // Vite fingerprints everything under /assets.
      immutable: url.startsWith('/assets/'),
    };
    return [[url, file]];
  });

const ESCAPES: Readonly<Record<string, string>> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
const escapeHtml = (text: string): string =>
  text.replace(/[&<>"']/gu, (char) => ESCAPES[char] ?? '');

/** Where apps/web/index.html wants the head's title and link preview. */
const HEAD_MARK = '<!-- head -->';

const HOME: Record<Language, string> = {
  es: 'Escribe lo que te han dicho y te lo devuelve en mimimi, escrito y hablado.',
  en: 'Type what they said to you and get it back in mimimi, written and spoken.',
};
const LISTEN: Record<Language, string> = {
  es: 'Dale al play para escucharlo.',
  en: 'Press play to hear it.',
};

/** Who doesn't say (WhatsApp's previews, crawlers) gets Spanish; who asks for neither gets English, as on the page. */
const languageOf = (acceptLanguage: string | undefined): Language => {
  if (!acceptLanguage) {
    return 'es';
  }
  const tags = acceptLanguage
    .split(',')
    .map((entry) => {
      const [tag = '', ...parameters] = entry.split(';').map((part) => part.trim());
      const q = parameters.find((parameter) => parameter.startsWith('q='));
      return { tag, weight: q ? Number(q.slice(2)) || 0 : 1 };
    })
    .filter(({ weight }) => weight > 0)
    .sort((a, b) => b.weight - a.weight);
  return preferredLanguage(tags.map(({ tag }) => tag)) ?? 'en';
};

/** The title, and what WhatsApp and the rest show under a link: they don't run the page's scripts. */
const headOf = (origin: string, language: Language, creation?: Creation): string => {
  const title = creation ? toMimimi(creation.text) : 'Mimimi';
  const description = creation ? LISTEN[creation.language] : HOME[language];
  const url = creation ? `${origin}/m/${creation.id}` : `${origin}/`;
  const tags: Array<[string, string]> = [
    ['og:type', 'website'],
    ['og:site_name', 'Mimimi'],
    ['og:title', title],
    ['og:description', description],
    ['og:url', url],
    ['og:image', `${origin}/og.png`],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
    ...(creation
      ? [
          ['og:audio', `${origin}/api/creations/${creation.id}/audio.mp3`] as [string, string],
          ['og:audio:type', 'audio/mpeg'] as [string, string],
        ]
      : []),
  ];
  return [
    `<title>${escapeHtml(creation ? `${title} · Mimimi` : title)}</title>`,
    `<meta name="description" content="${escapeHtml(description)}" />`,
    ...tags.map(([name, value]) => `<meta property="${name}" content="${escapeHtml(value)}" />`),
    '<meta name="twitter:card" content="summary_large_image" />',
  ].join('\n    ');
};

export const servePages = (
  app: FastifyInstance,
  { webRoot, origin, creations }: { webRoot: string; origin: string; creations: Creations },
): void => {
  const files = new Map(walk(webRoot));
  const index = files.get('/index.html')?.body.toString('utf8');
  if (!index?.includes(HEAD_MARK)) {
    throw new Error(
      `No index.html with ${HEAD_MARK} in ${webRoot}: build the web app (pnpm build)`,
    );
  }
  files.delete('/index.html');
  // A function, so that a `$&` in someone's text is text.
  const page = (language: Language, creation?: Creation): string =>
    index.replace(HEAD_MARK, () => headOf(origin, language, creation));

  const html = {
    'content-type': 'text/html; charset=utf-8',
    'cache-control': 'no-cache',
    vary: 'Accept-Language',
  };

  app.get('/', async (request, reply) =>
    commonHeaders(reply)
      .headers(html)
      .header('content-security-policy', PAGE_CSP)
      .send(page(languageOf(request.headers['accept-language']))),
  );

  app.get<{ Params: { id: string } }>('/m/:id', async (request, reply) => {
    const creation = await creations.find(request.params.id);
    return unlisted(commonHeaders(reply))
      .headers(html)
      .header('content-security-policy', PAGE_CSP)
      .code(creation ? 200 : 404)
      .send(page(languageOf(request.headers['accept-language']), creation));
  });

  app.get('/*', async (request, reply) => {
    commonHeaders(reply);
    const file = files.get(request.url.split('?')[0] ?? '/');
    if (!file) {
      return reply.code(404).header('content-type', 'text/plain; charset=utf-8').send('Not found');
    }
    return reply
      .header('content-type', file.type)
      .header('cache-control', file.immutable ? 'public, max-age=31536000, immutable' : 'no-cache')
      .send(file.body);
  });
};
