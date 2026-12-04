import { expect, test } from '@playwright/test';
import { advance, enter, state, tapDisabled } from './fixtures.js';
import { Phase, UnitState, CommandResult } from '../../src/sim/SimPort.js';

test('AC-09 train by touch and update HUD synchronously', async ({ page }) => {
  await enter(page);
  expect((await state(page)).teams[0].gold).toBe(200);
  const train = page.getByTestId('train-0');
  await expect(train).toContainText('Stone Axe');
  await expect(train).toContainText('20');
  await expect(train).toHaveAccessibleName(/石斧战士/);
  await train.tap();
  const team = (await state(page)).teams[0];
  expect(team.gold).toBe(180);
  expect(team.queue).toHaveLength(1);
  expect(await page.getByTestId('hud-gold').textContent()).toBe('180');
  await advance(page, 60);
  expect((await state(page)).units.filter(u => u.team === 0 && !u.champion && u.state !== UnitState.Dying)).toHaveLength(1);
});

test('AC-10 evolve after meeting gold and XP requirements', async ({ page }) => {
  await enter(page);
  const first = await state(page);
  expect(first.teams[0].age).toBe(0);
  const evolve = page.getByTestId('evolve');
  await expect(evolve).toContainText('350');
  await expect(evolve).toContainText('600 XP');
  await tapDisabled(page, 'evolve');
  expect(await state(page)).toEqual(first);
  expect(await page.evaluate(() => window.__cw!.lastResult())).toBe(CommandResult.NotEnoughXp);
  await page.evaluate(() => window.__cw!.grant(350, 600));
  await advance(page, 1);
  const gold = (await state(page)).teams[0].gold;
  await evolve.tap();
  const upgrading = (await state(page)).teams[0];
  expect(upgrading.gold).toEqual(gold - 350);
  expect(upgrading.upgrading).toBe(true);
  await advance(page, 81);
  expect((await state(page)).teams[0].age).toBe(1);
  for (const [i, [name, cost]] of [['Shield Sword', '50'], ['Crossbowman', '65'], ['Knight', '150']].entries()) {
    await expect(page.getByTestId(`train-${i}`)).toContainText(name);
    await expect(page.getByTestId(`train-${i}`)).toContainText(cost);
  }
});

test('AC-11 build Rock Tower and show live upgrade price', async ({ page }) => {
  await enter(page);
  const turret = page.getByTestId('turret');
  await expect(turret).toContainText('Rock Tower');
  await expect(turret).toContainText('150');
  await turret.tap();
  const team = (await state(page)).teams[0];
  expect(team.gold).toBe(50);
  expect(team.turrets[0]).toMatchObject({ def: 0, level: 1 });
  await expect(turret).toContainText('Upgrade');
  await expect(turret).toContainText('113');
  await expect(turret).toHaveAttribute('aria-disabled', 'true');
});

test('AC-12 real time stops during pause and resumes at 20 Hz', async ({ page }) => {
  await enter(page, '/?seed=42&autostart=1&debug=1');
  await page.getByTestId('pause').tap();
  await expect(page.getByTestId('pause-overlay')).toBeVisible();
  const paused = (await state(page)).t;
  await page.waitForTimeout(2000);
  expect((await state(page)).t).toBe(paused);
  await page.getByTestId('resume').tap();
  await page.waitForTimeout(1000);
  const delta = (await state(page)).t - paused;
  expect(delta).toBeGreaterThanOrEqual(.5);
  expect(delta).toBeLessThanOrEqual(1.5);
});

test('AC-12 idle defeat and fresh replay', async ({ page }) => {
  await enter(page);
  await advance(page, 30000);
  await expect(page.getByTestId('result-overlay')).toBeVisible();
  await expect(page.getByTestId('result-overlay')).toContainText('Defeat');
  await page.getByTestId('play-again').tap();
  await expect(page.getByTestId('result-overlay')).toBeHidden();
  const replay = await state(page);
  expect(replay.t).toBe(0);
  expect(replay.phase).toBe(Phase.Running);
  expect(replay.teams[0].gold).toBe(200);
});

const buttons = ['train-0', 'train-1', 'train-2', 'evolve', 'turret', 'pause'];
for (const [width,height] of [[390,844],[844,390],[1280,720]]) {
  test(`AC-14 controls and safe area at ${width}×${height}`, async ({ page }) => {
    const inset = width === 844 ? 59 : 0, bottom = inset ? 21 : 0;
    await page.setViewportSize({ width, height });
    await enter(page);
    await page.addStyleTag({ content: `:root { --safe-left:${inset}px; --safe-right:${inset}px; --safe-bottom:${bottom}px }` });
    const rotate = page.getByTestId('rotate-prompt');
    if (height > width) {
      await expect(rotate).toBeVisible();
      await expect(rotate).toContainText('Rotate to landscape');
      for (const id of buttons) {
        await expect(page.getByTestId(id)).toBeHidden();
        expect(await page.getByTestId(id).boundingBox()).toBeNull();
      }
      return;
    }
    await expect(rotate).toBeHidden();
    const boxes = [];
    for (const id of buttons) {
      const box = (await page.getByTestId(id).boundingBox())!;
      expect(box.width).toBeGreaterThanOrEqual(48);
      expect(box.height).toBeGreaterThanOrEqual(48);
      expect(box.x).toBeGreaterThanOrEqual(inset);
      expect(box.y).toBeGreaterThanOrEqual(0);
      expect(box.x + box.width).toBeLessThanOrEqual(width - inset);
      expect(box.y + box.height).toBeLessThanOrEqual(height - bottom);
      for (const other of boxes) {
        expect(box.x >= other.x + other.width || box.y >= other.y + other.height ||
          other.x >= box.x + box.width || other.y >= box.y + box.height).toBe(true);
      }
      boxes.push(box);
    }
  });
}

test('AC-15 ten seconds of play use only local requests', async ({ page, baseURL }) => {
  const urls: string[] = [];
  page.on('request', req => urls.push(req.url()));
  await page.goto('/?seed=42&autostart=1');
  await page.getByTestId('train-0').tap();
  await page.waitForTimeout(10000);
  expect(await page.evaluate(() => window.__cw === undefined)).toBe(true);
  expect(urls.some(url => url.endsWith('.wasm'))).toBe(true);
  expect(urls.filter(url => !url.startsWith(baseURL + '/'))).toEqual([]);
});

test('AC-16 title to enabled train within three seconds', async ({ page }) => {
  await page.goto('/?seed=42');
  const title = page.getByTestId('title-overlay');
  await expect(title).toBeVisible();
  await expect(title).toContainText('Lanes — prototype');
  await page.getByTestId('start').tap();
  await expect(title).toBeHidden();
  const train = page.getByTestId('train-0');
  await expect(train).toBeEnabled(); // cw_check(Train) returns MatchNotRunning outside Running.
  const ms = await page.evaluate(() => performance.now());
  console.log(`AC-16 navigation to enabled train: ${Math.round(ms)} ms`);
  expect(ms).toBeLessThanOrEqual(3000);
});
