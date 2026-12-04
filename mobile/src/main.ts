import { createHud, testId } from './hud.js';
import { drawLane } from './lane.js';
import { CommandResult, Phase, type SimPort } from './sim/SimPort.js';
import { loadSim } from './sim/wasmSim.js';

export const GAME_TITLE = 'Lanes — prototype';
document.title = GAME_TITLE;
document.querySelector('h1')!.textContent = GAME_TITLE;
const flags = new URLSearchParams(location.search);
const flag = (name: string) => flags.get(name) === '1';

function play(sim: SimPort) {
  const manual = flag('manual'), debug = manual || flag('debug');
  const seed = flags.has('seed') ? Number(flags.get('seed')) >>> 0 : crypto.getRandomValues(new Uint32Array(1))[0];
  const level = Number(flags.get('difficulty') ?? 1);
  const difficulty = [0,1,2].includes(level) ? level : 1;
  const mode = Number(flag('demo'));
  const data = sim.staticData();
  const canvas = document.querySelector('canvas')!;
  const title = testId('title-overlay'), pause = testId('pause-overlay'), result = testId('result-overlay');
  const fps = document.querySelector<HTMLOutputElement>('#fps')!;
  const portrait = matchMedia('(orientation: portrait)');
  let started = flag('autostart'), paused = false;
  let last: CommandResult | null = null;
  let previous = 0, accumulator = 0, frameCount = 0, sampleStart = 0;
  sim.newMatch(seed, difficulty, mode);
  let state = sim.state();

  const hud = createHud(sim, (type, a, b) => {
    if (!started || paused || state.phase !== Phase.Running) return;
    last = sim.command(type, a, b);
    render();
  });
  function render() {
    state = sim.state();
    hud(state);
    drawLane(canvas, data, state);
    title.hidden = started;
    pause.hidden = !paused;
    result.hidden = state.phase !== Phase.Ended;
    if (!result.hidden) {
      document.getElementById('result')!.textContent = ['Victory', 'Defeat'][state.winner] ?? 'Draw';
    }
    document.getElementById('game')!.inert = !started || paused || !result.hidden;
  }
  function resetClock() { previous = 0; accumulator = 0; }
  function advance(ticks: number) {
    if (started && !paused && Number.isSafeInteger(ticks) && ticks >= 0 && ticks <= 0x7fffffff) {
      sim.step(ticks);
      render();
    }
  }
  const start = testId<HTMLButtonElement>('start');
  start.disabled = false;
  start.onclick = () => { started = true; resetClock(); render(); };
  testId('pause').onclick = () => { paused = true; resetClock(); render(); testId('resume').focus(); };
  testId('resume').onclick = () => { paused = false; resetClock(); render(); testId('pause').focus(); };
  testId('play-again').onclick = () => {
    sim.newMatch(seed, difficulty, mode);
    last = null;
    resetClock();
    render();
  };
  new ResizeObserver(() => drawLane(canvas, data, state)).observe(canvas);
  document.addEventListener('visibilitychange', resetClock);
  portrait.addEventListener('change', resetClock);
  if (debug) {
    window.__cw = {
      state: () => sim.state(), advance, lastResult: () => last,
      grant(gold, xp) { sim.debugGrant(0, gold, xp); render(); },
    };
    fps.hidden = manual;
  }
  function frame(now: number) {
    if (started && !paused && !portrait.matches && state.phase === Phase.Running) {
      if (previous) accumulator = Math.min(250, accumulator + now - previous);
      const ticks = Math.floor(accumulator / 50);
      if (ticks) {
        accumulator -= ticks * 50;
        advance(ticks);
      }
      if (debug) {
        frameCount++;
        if (now - sampleStart >= 500) {
          fps.value = `${Math.round(frameCount * 1000 / (now - sampleStart))} FPS`;
          sampleStart = now;
          frameCount = 0;
        }
      }
    }
    previous = now;
    requestAnimationFrame(frame);
  }
  render();
  if (!manual) requestAnimationFrame(frame);
}

loadSim().then(play).catch((error: Error) => {
  document.querySelector('.overlay p')!.textContent = `Could not load the rules core. ${error.message}`;
});
