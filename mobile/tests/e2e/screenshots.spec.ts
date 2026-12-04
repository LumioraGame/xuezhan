import { expect, test } from '@playwright/test';
import { mkdir, readdir } from 'node:fs/promises';
import { advance, enter, state } from './fixtures.js';
import { Phase, UnitState } from '../../src/sim/SimPort.js';

test('AC-13 fixed match and portrait captures', async ({ page }) => {
  const dir = 'docs/screenshots';
  await mkdir(dir, { recursive: true });
  const names = [];
  for (const [width,height] of [[1280,720],[390,844],[844,390]]) {
    await page.setViewportSize({ width, height });
    await enter(page);
    if (width > height) {
      if (width === 844) await page.addStyleTag({ content: ':root { --safe-left:59px; --safe-right:59px; --safe-bottom:21px }' });
      for (const i of [0,1,0]) await page.getByTestId(`train-${i}`).tap();
      await advance(page, 400);
      for (let i = 0; i < 2; ++i) await page.getByTestId('train-0').tap();
      await advance(page, 200);
      const match = await state(page);
      expect(match.phase).toBe(Phase.Running);
      const counts = [0,1].map(team => match.units.filter(u => u.team === team && u.state !== UnitState.Dying).length);
      for (const n of counts) expect(n).toBeGreaterThanOrEqual(2);
      console.log(`${width}x${height}: Running, alive units ${counts.join(' / ')}`);
    } else {
      await expect(page.getByTestId('rotate-prompt')).toBeVisible();
    }
    const name = `m1-${width}x${height}.png`;
    names.push(name);
    const png = await page.screenshot({ path: `${dir}/${name}` });
    expect(png.toString('ascii',12,16)).toBe('IHDR');
    expect([png.readUInt32BE(16),png.readUInt32BE(20)]).toEqual([width,height]);
  }
  expect((await readdir(dir)).filter(name => name.endsWith('.png')).sort()).toEqual(names.sort());
});
