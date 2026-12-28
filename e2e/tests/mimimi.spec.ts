import { type APIRequestContext, test as base, expect, type Page } from '@playwright/test';
import { randomInt } from 'node:crypto';

// Each test is a visitor of its own: the server limits how much each can create.
const test = base.extend({
  // oxlint-disable-next-line no-empty-pattern -- Playwright reads the fixtures it needs from this pattern
  extraHTTPHeaders: async ({}, use) => {
    await use({ 'x-forwarded-for': `10.${randomInt(256)}.${randomInt(256)}.${randomInt(256)}` });
  },
});

// The GIFs come from gifcept: tests don't.
test.beforeEach(async ({ page }) => {
  await page.route('https://gifcept.com/**', (route) =>
    route.fulfill({
      contentType: 'image/gif',
      body: Buffer.from('R0lGODlhAQABAAAAACwAAAAAAQABAAA=', 'base64'),
    }),
  );
  // No sound before the visitor taps something. Browsers have this rule, but for them Playwright's own look at the page
  // counts as a tap, so whether a creation speaks by itself would be down to timing.
  await page.addInitScript(() => {
    let tapped = false;
    addEventListener('pointerdown', () => (tapped = true), { capture: true });
    addEventListener('keydown', () => (tapped = true), { capture: true });
    const play = Object.getOwnPropertyDescriptor(HTMLMediaElement.prototype, 'play')
      ?.value as () => Promise<void>;
    HTMLMediaElement.prototype.play = async function playOnceTapped(this: HTMLMediaElement) {
      if (!tapped) {
        throw new DOMException('Not before a tap', 'NotAllowedError');
      }
      await play.call(this);
    };
  });
  page.on('pageerror', (error) => {
    throw error;
  });
});

/** The written mimimi, as a screen reader gets it. */
const written = (page: Page) => page.locator('.mimimi .visually-hidden');

/** Whether the page's player got a sound it can play, and how long it is. */
const duration = (page: Page) =>
  page.locator('audio').evaluate(async (audio: HTMLAudioElement) => {
    if (audio.readyState < 1) {
      await new Promise((resolve, reject) => {
        audio.addEventListener('loadedmetadata', resolve, { once: true });
        audio.addEventListener('error', () => reject(new Error(audio.error?.message)), {
          once: true,
        });
      });
    }
    return audio.duration;
  });

test('write it, hear it, and open its link somewhere else', async ({ page, browser, locale }) => {
  await page.goto('/');
  const spanish = locale === 'es-ES';
  const [said, mimimi] = spanish
    ? ['¡No me gusta que me hables así!', '¡Ni mi gisti qii mi hiblis isí!']
    : ["I don't want to clean my room!", "I din't wint ti cliin my riim!"];

  await page.getByRole('textbox').fill(said);
  // As it's typed.
  await expect(written(page)).toHaveText(mimimi);
  await page.getByRole('radio', { name: spanish ? 'Lola' : 'Kevin' }).check({ force: true });
  await page
    .getByRole('button', { name: spanish ? 'Dímelo en mimimi' : 'Say it in mimimi' })
    .click();

  await expect(page).toHaveURL(/\/m\/[1-9A-HJ-NP-Za-km-z]{11}$/u);
  await expect(page).toHaveTitle(`${mimimi} · Mimimi`);
  expect(await duration(page)).toBeGreaterThan(1);
  // Whoever made it hears it at once.
  await expect
    .poll(() => page.locator('audio').evaluate((audio: HTMLAudioElement) => audio.played.length))
    .toBe(1);

  // Someone else, with nothing but the link.
  const other = await (await browser.newContext()).newPage();
  await other.route('https://gifcept.com/**', (route) => route.abort());
  await other.goto(page.url());
  await expect(written(other)).toHaveText(mimimi);
  expect(await duration(other)).toBe(await duration(page));
  await other.context().close();
});

const make = async (request: APIRequestContext, text: string): Promise<string> => {
  const response = await request.post('/api/creations', { data: { text, language: 'es' } });
  expect(response.status()).toBe(201);
  const { id } = (await response.json()) as { id: string };
  return `/m/${id}`;
};

test('plays, moves its letters, and stops when told to', async ({ page, request }) => {
  await page.goto(await make(request, 'Tienes que recoger tu cuarto, ahora mismo, y la cocina'));
  // By its class: its name depends on the browser's language, and on whether it's playing.
  const button = page.locator('.play');
  // Whoever opens a link has to ask for the sound.
  await expect(button).toHaveText(/Escuchar|Listen/u);
  await button.click();
  await expect(button).toHaveText(/Parar|Stop/u);
  await expect(page.locator('.jumping')).toHaveCount(1);
  await button.click();
  await expect(button).toHaveText(/Escuchar|Listen/u);
  await expect(page.locator('.jumping')).toHaveCount(0);
});

test('stopped before it starts, says nothing is wrong', async ({ page, request }) => {
  await page.goto(await make(request, 'Tienes que recoger tu cuarto'));
  const button = page.locator('.play');
  await expect(button).toHaveText(/Escuchar|Listen/u);
  // Both taps at once: the sound can't have started in between.
  await button.dblclick();
  await expect(button).toHaveText(/Escuchar|Listen|Parar|Stop/u);
  await expect(page.locator('.listen .error')).toHaveText('');
});

test('says a classic at a tap, and the choir sings along until it ends', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('.face')).toBeVisible();
  await expect(page.locator('.choir.aloud')).toHaveCount(0);
  // Any of them: they're others each time.
  const classic = page.locator('.classics li button').first();
  const said = await classic.locator('.what').innerText();
  await classic.click();
  await expect(page).toHaveURL(/\/m\//u);
  await expect(written(page)).toHaveText(/^[^aeouáéóú]+$/iu);
  await page.locator('.listen summary').click();
  await expect(page.locator('.listen details p')).toHaveText(said);
  await expect(page.locator('.choir.aloud')).toHaveCount(1);
  await expect(page.locator('.choir.aloud')).toHaveCount(0);
});

test('has other classics, and gets back to the first ones', async ({ page, locale }) => {
  await page.goto('/');
  const classics = page.locator('.classics .what');
  const more = page.getByRole('button', {
    name: locale === 'es-ES' ? 'Otros' : 'More',
    exact: true,
  });
  const first = await classics.allInnerTexts();
  const seen = new Set(first);
  for (let hand = 1; hand < 4; hand += 1) {
    await more.click();
    for (const said of await classics.allInnerTexts()) {
      seen.add(said);
    }
  }
  expect(seen.size).toBe(16);
  await more.click();
  await expect(classics).toHaveText(first);
});

test('does without the GIF if it is gone', async ({ page }) => {
  await page.route('https://gifcept.com/**', (route) => route.abort());
  await page.goto('/');
  await expect(page.getByRole('textbox')).toBeVisible();
  await expect(page.locator('.face')).toHaveCount(0);
});

test('is ready to play again when it ends', async ({ page, request }) => {
  await page.goto(await make(request, 'Hola'));
  const button = page.locator('.play');
  for (let times = 0; times < 2; times += 1) {
    await button.click();
    await expect(button).toHaveText(/Parar|Stop/u);
    await expect(button).toHaveText(/Escuchar|Listen/u);
    await expect(page.locator('.jumping')).toHaveCount(0);
  }
});

test("is in the browser's language, or in the one picked", async ({ page, locale }) => {
  const spanish = { name: 'Español', label: 'Lo que te han dicho' };
  const english = { name: 'English', label: 'What they said to you' };
  const [mine, other] = locale === 'es-ES' ? [spanish, english] : [english, spanish];
  const change = page.getByRole('banner').getByRole('button');
  await page.goto('/');
  await page.getByLabel(mine.label).fill('Hola');
  await change.click();
  // What was typed is still there.
  await expect(page.getByLabel(other.label)).toHaveValue('Hola');
  await expect(change).toHaveText(mine.name);
  await page.reload();
  await expect(page.getByLabel(other.label)).toBeVisible();
});

test('says what is wrong, and where there is nothing', async ({ page, locale }) => {
  await page.goto('/');
  const spanish = locale === 'es-ES';
  await page.getByRole('textbox').fill('¿¡...!?');
  await page.keyboard.press('Enter');
  await expect(page.getByRole('alert')).toHaveText(
    spanish ? /no hay nada que decir/u : /nothing to say/u,
  );
  await page.getByRole('textbox').fill('a'.repeat(281));
  await expect(page.getByRole('button', { name: /mimimi/u })).toBeDisabled();

  const missing = await page.goto('/m/abcdefghijk');
  expect(missing?.status()).toBe(404);
  await expect(page.getByRole('status')).toHaveText(spanish ? /no hay nada/u : /nothing here/u);
});
