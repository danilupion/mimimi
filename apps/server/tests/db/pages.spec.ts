import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import { harness } from './harness.js';

let webRoot: string;
let server: Awaited<ReturnType<typeof harness>>;
beforeAll(async () => {
  webRoot = await mkdtemp(join(tmpdir(), 'mimimi-web-'));
  await mkdir(join(webRoot, 'assets'));
  await writeFile(join(webRoot, 'index.html'), '<head><!-- head --></head>');
  await writeFile(join(webRoot, 'assets/app-1a2b.js'), 'js');
});
afterEach(async () => {
  await server.close();
});
afterAll(async () => {
  await rm(webRoot, { recursive: true });
});

describe('the pages', () => {
  it('preview a creation: its mimimi, its link, its sound, escaped', async () => {
    server = await harness({ webRoot });
    const text = `<script>alert("hola")</script> & $& $1`;
    const { id } = (await server.create({ text, language: 'es' })).json<{ id: string }>();
    const page = await server.app.inject(`/m/${id}`);
    expect(page.statusCode).toBe(200);
    expect(page.headers['x-robots-tag']).toBe('noindex, nofollow');
    expect(page.headers['content-security-policy']).toContain("script-src 'self'");
    expect(page.body).not.toContain('<script>');
    expect(page.body).toContain(
      '<meta property="og:title" content="&lt;script&gt;ilirt(&quot;hili&quot;)&lt;/script&gt; &amp; $&amp; $1" />',
    );
    expect(page.body).toContain(
      `<meta property="og:url" content="https://mimimi.example.test/m/${id}" />`,
    );
    expect(page.body).toContain(
      `content="https://mimimi.example.test/api/creations/${id}/audio.mp3"`,
    );
  });

  it.each([
    ['es-ES,es;q=0.9,en;q=0.8', 'Escribe lo que'],
    ['en-GB,en;q=0.9,es;q=0.8', 'Type what they'],
    ['es;q=0.2, en;q=0.7', 'Type what they'],
    ['es;q=0, fr', 'Type what they'],
    // A link preview.
    [undefined, 'Escribe lo que'],
  ])('describe the site in the language asked for: %s', async (language, description) => {
    server = await harness({ webRoot });
    const home = await server.app.inject({
      url: '/',
      headers: language ? { 'accept-language': language } : {},
    });
    expect(home.body).toContain(`<meta property="og:description" content="${description}`);
    expect(home.headers.vary).toContain('Accept-Language');
  });

  it('serve the home page, assets, and 404s', async () => {
    server = await harness({ webRoot });
    const home = await server.app.inject('/');
    expect(home.body).toContain('<title>Mimimi</title>');
    expect(home.headers['x-robots-tag']).toBeUndefined();
    const asset = await server.app.inject('/assets/app-1a2b.js');
    expect(asset.headers['cache-control']).toContain('immutable');
    expect((await server.app.inject('/m/abcdefghijk')).statusCode).toBe(404);
    expect((await server.app.inject('/index.html')).statusCode).toBe(404);
    expect((await server.app.inject('/../package.json')).statusCode).toBe(404);
  });
});
