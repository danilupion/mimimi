// Renders the link preview's image and the touch icon into apps/web/public. Run after changing their sources:
// pnpm --filter @mimimi/e2e images
import { chromium } from '@playwright/test';
import { fileURLToPath } from 'node:url';

const web = (path: string): string =>
  fileURLToPath(new URL(`../apps/web/${path}`, import.meta.url));

const browser = await chromium.launch();
const shoot = async (source: string, output: string, width: number, height: number) => {
  const page = await browser.newPage({ viewport: { width, height } });
  await page.goto(`file://${web(source)}`);
  await page.evaluate(async () => {
    await document.fonts.ready;
  });
  await page.screenshot({ path: web(`public/${output}`) });
  await page.close();
};
await shoot('og.html', 'og.png', 1200, 630);
await shoot('public/favicon.svg', 'apple-touch-icon.png', 180, 180);
await browser.close();
