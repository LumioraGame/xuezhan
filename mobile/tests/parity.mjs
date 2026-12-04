import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import createModule from '../src/generated/cw_sim.mjs';

const native = execFileSync('.build/native/parity_dump', ['../Content/Data'], { encoding: 'utf8' })
  .trim().split('\n').map(line => JSON.parse(line));
const bridge = await createModule();
const load = bridge.cwrap('cw_load', 'number', ['string']);
const state = bridge.cwrap('cw_state_json', 'string', []);
const hash = bridge.cwrap('cw_state_hash', 'string', []);
assert.equal(load('/data'), 0);
assert.equal(native.length, 20);
console.log('seed | native winner t hash | wasm winner t hash');
for (let seed = 1; seed <= 20; seed++) {
  assert.equal(bridge._cw_new_match(seed, 1, 1), 0);
  assert.equal(bridge._cw_step(36000), 2);
  const { winner, t } = JSON.parse(state());
  const wasm = { seed, winner, t, hash: hash() };
  const row = native[seed - 1];
  console.log(`${seed} | ${row.winner} ${row.t} ${row.hash} | ${winner} ${t} ${wasm.hash}`);
  assert.match(wasm.hash, /^[0-9a-f]{16}$/);
  assert.deepEqual(wasm, row);
}
console.log('20/20 identical');
