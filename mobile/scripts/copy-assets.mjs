import { copyFile, mkdir } from 'node:fs/promises';

await mkdir('dist/generated', { recursive: true });
for (const name of ['index.html', 'style.css', 'generated/cw_sim.mjs', 'generated/cw_sim.wasm']) {
  await copyFile(`src/${name}`, `dist/${name}`);
}
