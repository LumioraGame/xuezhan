import createModule from '../generated/cw_sim.mjs';
import type { SimPort, StaticData } from './SimPort.js';

export async function loadSim(): Promise<SimPort> {
  const module = await createModule();
  const lastError = module.cwrap('cw_last_error', 'string', []);
  const load = module.cwrap('cw_load', 'number', ['string']);
  if (load('/data') !== 0) throw new Error(lastError());
  const readState = module.cwrap('cw_state_json', 'string', []);
  const data: StaticData = JSON.parse(module.cwrap('cw_static_json', 'string', [])());
  return {
    newMatch(seed, difficulty, mode) {
      if (module._cw_new_match(seed, difficulty, mode) !== 0) throw new Error(lastError());
    },
    command: (type, a = 0, b = 0, x = 0) => module._cw_command(type, a, b, x),
    check: (type, a = 0, b = 0, x = 0) => module._cw_check(type, a, b, x),
    step: ticks => module._cw_step(ticks),
    state: () => JSON.parse(readState()),
    staticData: () => data,
    stateHash: module.cwrap('cw_state_hash', 'string', []),
    debugGrant(team, gold, xp) {
      if (module._cw_debug_grant(team, gold, xp) !== 0) throw new Error('Invalid grant');
    },
  };
}
