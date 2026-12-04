import { readFileSync } from 'node:fs';
import { beforeAll, expect, it } from 'vitest';
import type { StaticData, UnitDef, TurretDef, AgeDef } from '../../src/sim/SimPort.js';
import createModule from '../../src/generated/cw_sim.mjs';

function rows<T>(name: string): T[] {
  return JSON.parse(readFileSync(new URL(`../../../Content/Data/${name}.json`, import.meta.url), 'utf8'));
}
let data: StaticData;
beforeAll(async () => {
  const wasmBinary = readFileSync(new URL('../../src/generated/cw_sim.wasm', import.meta.url));
  const bridge = await createModule({ wasmBinary });
  expect(bridge.cwrap('cw_load', 'number', ['string'])('/data')).toBe(0);
  data = JSON.parse(bridge.cwrap('cw_static_json', 'string', [])());
});

it.each(rows<AgeDef>('Ages'))('age $Index exposes its real train slots, requirements and turret costs', age => {
  const units = rows<UnitDef>('Units').filter(unit => unit.Age === age.Index);
  const turrets = rows<TurretDef>('Turrets').filter(turret => turret.Age === age.Index);
  const actual = data.ages[age.Index];
  expect(actual).toMatchObject({ Name: age.Name, GoldToEnter: age.GoldToEnter, XpToEnter: age.XpToEnter });
  const slots = actual.trainSlots.map(def => data.units[def]);
  expect(slots).toHaveLength(3);
  expect(slots.map(({ Name, Role, Cost, TrainTime }) => ({ Name, Role, Cost, TrainTime })))
    .toEqual(units.map(({ Name, Role, Cost, TrainTime }) => ({ Name, Role, Cost, TrainTime })));
  expect(data.turrets.filter(turret => turret.Age === age.Index).map(({ Name, Cost }) => ({ Name, Cost })))
    .toEqual(turrets.map(({ Name, Cost }) => ({ Name, Cost })));
});
