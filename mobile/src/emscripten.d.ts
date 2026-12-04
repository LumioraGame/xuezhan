declare module '*generated/cw_sim.mjs' {
  interface Module {
    cwrap(name: string, result: 'string', args: []): () => string;
    cwrap(name: 'cw_load', result: 'number', args: ['string']): (path: string) => number;
    _cw_new_match(seed: number, difficulty: number, mode: number): number;
    _cw_command(type: number, a: number, b: number, x: number): number;
    _cw_check(type: number, a: number, b: number, x: number): number;
    _cw_step(ticks: number): number;
    _cw_debug_grant(team: number, gold: number, xp: number): number;
  }
  export default function createModule(options?: { wasmBinary: Uint8Array }): Promise<Module>;
}
