import { expect, type Page } from '@playwright/test';

export const manual = '/?seed=42&manual=1&autostart=1';
export const state = (page: Page) => page.evaluate(() => window.__cw!.state());
export const advance = (page: Page, ticks: number) => page.evaluate(n => window.__cw!.advance(n), ticks);
export async function enter(page: Page, url = manual) {
  await page.goto(url);
  await page.waitForFunction(() => !!window.__cw);
}
export async function tapDisabled(page: Page, id: string) {
  // A real tap must reach the application; Playwright normally filters out aria-disabled controls.
  const button = page.getByTestId(id);
  await expect(button).toHaveAttribute('aria-disabled', 'true');
  const box = (await button.boundingBox())!;
  await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
}
