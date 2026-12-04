import { CommandResult, CommandType, type SimPort, type StateV1 } from './sim/SimPort.js';

export function testId<T extends HTMLElement = HTMLElement>(id: string): T {
  return document.querySelector<T>(`[data-testid="${id}"]`)!;
}

export const prettify = (name: string) => name.replace(/([a-z])([A-Z])/g, '$1 $2');
const byId = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const reasons: Partial<Record<CommandResult, string>> = {
  [CommandResult.NotEnoughGold]: 'Need gold',
  [CommandResult.NotEnoughXp]: 'Need XP',
  [CommandResult.QueueFull]: 'Queue full',
  [CommandResult.AgeMax]: 'Final era',
  [CommandResult.MaxLevel]: 'Max level',
  [CommandResult.Upgrading]: 'Evolving',
};

export function createHud(sim: SimPort, issue: (type: CommandType, a: number, b: number) => void) {
  const data = sim.staticData();
  const gold = testId('hud-gold');
  const era = byId('era'), xp = byId('xp'), timer = byId('timer'), queue = byId('queue');
  const xpMeter = byId<HTMLProgressElement>('xp-meter');
  const baseHp = [byId('own-hp'), byId('enemy-hp')];
  const baseMeter = [byId<HTMLMeterElement>('own-meter'), byId<HTMLMeterElement>('enemy-meter')];

  function action(id: string, type: CommandType, a = 0) {
    const button = testId<HTMLButtonElement>(id);
    let b = 0;
    button.onclick = () => issue(type, a, b);
    const name = document.createElement('strong');
    const cost = document.createElement('span');
    cost.className = 'cost';
    const reason = document.createElement('span');
    reason.className = 'reason';
    button.append(name, cost, reason);
    return (label: string, price: string, displayName: string, arg = 0, xpCost = 0) => {
      b = arg;
      const result = sim.check(type, a, b);
      const why = result === CommandResult.Ok ? '' : reasons[result] ?? prettify(CommandResult[result]);
      name.textContent = label;
      cost.textContent = xpCost ? `${price} · ${xpCost} XP` : price;
      cost.hidden = !price;
      reason.textContent = why;
      reason.hidden = !why;
      button.setAttribute('aria-disabled', String(result !== CommandResult.Ok));
      button.setAttribute('aria-label', [label, displayName, price && `${price} gold`, xpCost ? `${xpCost} XP` : '', why].filter(Boolean).join(', '));
    };
  }
  const trains = [0,1,2].map(i => action(`train-${i}`, CommandType.Train, i));
  const evolve = action('evolve', CommandType.UpgradeAge);
  // Both actions occupy slot zero. Rebind only when the slot changes occupancy.
  const turretButton = testId('turret');
  let occupied: boolean | undefined;
  let turret: ReturnType<typeof action>;
  return (state: StateV1) => {
    const team = state.teams[0];
    const age = data.ages[team.age], next = data.ages[team.age + 1];
    gold.textContent = String(Math.floor(team.gold));
    era.textContent = `${prettify(age.Name)} era`;
    xp.textContent = `${Math.floor(team.xp)} XP`;
    xpMeter.max = next?.XpToEnter ?? 1;
    xpMeter.value = next ? team.xp : 1;
    timer.textContent = `${Math.floor(state.t / 60)}:${String(Math.floor(state.t % 60)).padStart(2, '0')}`;
    queue.textContent = `Queue ${team.queue.length}/${data.rules.QueueCapacity}`;
    state.teams.forEach((side, i) => {
      baseHp[i].textContent = String(Math.ceil(side.baseHp));
      baseMeter[i].max = side.baseMaxHp;
      baseMeter[i].value = side.baseHp;
    });
    age.trainSlots.forEach((def, i) => {
      const unit = data.units[def];
      trains[i](prettify(unit.Name), String(unit.Cost), unit.DisplayName);
    });
    evolve('Evolve', next ? String(next.GoldToEnter) : '', next?.DisplayName ?? '', 0, next?.XpToEnter);
    const slot = team.turrets[0];
    const built = slot.def >= 0;
    if (occupied !== built) {
      turretButton.replaceChildren();
      turret = action('turret', built ? CommandType.UpgradeTurret : CommandType.BuildTurret);
      occupied = built;
    }
    if (built) {
      turret('Upgrade', slot.upgradeCost >= 0 ? String(slot.upgradeCost) : '', data.turrets[slot.def].DisplayName);
    } else {
      const choices = data.turrets.map((def, index) => ({ def, index })).filter(({ def }) => def.Age <= age.Index);
      choices.sort((a,b) => b.def.Age - a.def.Age || a.def.Cost - b.def.Cost);
      const { def, index } = choices[0];
      turret(prettify(def.Name), String(def.Cost), def.DisplayName, index);
    }
  };
}
