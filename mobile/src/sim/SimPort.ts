// Numeric order is the C ABI in Source/CivWar/Sim/SimState.h.
export enum CommandType {
  Train, CancelTrain, UpgradeAge, BuyTurretSlot, BuildTurret, UpgradeTurret,
  SellTurret, CastSkill, UpgradeEconomy, SetStance, ChooseDoctrine,
  ChampionMove, ChampionAbility, LastStand, Count,
}
export enum CommandResult {
  Ok, MatchNotRunning, InvalidTeam, InvalidParam, NotEnoughGold, NotEnoughXp,
  QueueFull, LockedByAge, AgeMax, AgeNotImplemented, Upgrading, SlotLocked,
  SlotOccupied, SlotEmpty, NoMoreSlots, MaxLevel, OnCooldown, BadTarget,
  NoOffer, ChampionDead, NoChampion, Unavailable, AlreadyUsed,
}
export enum Phase { NotStarted, Running, Ended }
export enum UnitState { Walking, Blocked, Attacking, Dying }

interface Named { Name: string; DisplayName: string }
export interface UnitDef extends Named {
  Age: number; Role: 'Melee' | 'Ranged' | 'Heavy'; Cost: number; TrainTime: number; IsChampion: boolean;
}
export interface AgeDef extends Named {
  Index: number; GoldToEnter: number; XpToEnter: number; trainSlots: number[];
}
export interface TurretDef extends Named { Age: number; Cost: number; MaxLevel: number }
export interface StaticData {
  rules: { LaneLength: number; RowSpacing: number; LaneRows: number; BaseHalfWidth: number; StartGold: number; QueueCapacity: number };
  units: UnitDef[];
  ages: AgeDef[];
  turrets: TurretDef[];
  skills: (Named & { Age: number; Cost: number })[];
}
export interface Team {
  gold: number; xp: number; age: number; upgrading: boolean; upgradeLeft: number;
  baseHp: number; baseMaxHp: number; skillCooldown: number; economyLevel: number;
  queue: { def: number; progress: number; total: number }[];
  turrets: { unlocked: boolean; def: number; level: number; upgradeCost: number }[];
  offer: number[]; pendingPicks: number;
}
export interface StateV1 {
  v: 1; t: number; phase: Phase; winner: number; endReason: number; suddenDeath: boolean;
  teams: [Team, Team];
  units: { id: number; team: number; def: number; row: number; x: number; hp: number;
    state: UnitState; champion: boolean; rank: number; attackSeq: number; hitSeq: number }[];
  projectiles: { id: number; team: number; x: number }[];
}
export interface SimPort {
  newMatch(seed: number, difficulty: number, mode: number): void;
  command(type: CommandType, a?: number, b?: number, x?: number): CommandResult;
  check(type: CommandType, a?: number, b?: number, x?: number): CommandResult;
  step(ticks: number): Phase;
  state(): StateV1;
  staticData(): StaticData;
  stateHash(): string;
  debugGrant(team: number, gold: number, xp: number): void;
}
export interface DebugHooks {
  state(): StateV1;
  advance(ticks: number): void;
  grant(gold: number, xp: number): void;
  lastResult(): CommandResult | null;
}
declare global { interface Window { __cw?: DebugHooks } }
