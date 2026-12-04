import { UnitState, type StateV1, type StaticData } from './sim/SimPort.js';

const sides = ['#2f7df6', '#f28c28'];
const eras = [
  ['#f3e6cf', '#dcc6a2', '#c7a77b', '#bc9868', '#a9875c', '#6e5236'],
  ['#efe4dc', '#d2bcbe', '#ae8c95', '#a07d70', '#8f6e62', '#8a2f55'],
  ['#e8e3dc', '#c6c0b7', '#a0998f', '#8c8479', '#7c746a', '#3f3a36'],
  ['#e3eeec', '#bcd3cf', '#90b5b0', '#7fa09a', '#6f8f8a', '#1f7a74'],
  ['#ede9f7', '#d2c9ee', '#afa4dc', '#9a90c6', '#8a80b8', '#6a4fd6'],
];

function polygon(ctx: CanvasRenderingContext2D, color: string, points: number[][]) {
  ctx.beginPath();
  for (const [i, [x, y]] of points.entries()) {
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fillStyle = color;
  ctx.fill();
}

function scenery(ctx: CanvasRenderingContext2D, w: number, h: number, palette: string[]) {
  ctx.fillStyle = palette[0];
  ctx.fillRect(0, 0, w, h);
  ctx.beginPath();
  ctx.arc(w * .72, h * .23, Math.min(w * .07, h * .11), 0, 2 * Math.PI);
  ctx.fillStyle = '#fff6df';
  ctx.fill();

  // Three folded ridgelines, with the straight lane cut through the foreground.
  const ridge = (color: string, peaks: number[][]) =>
    polygon(ctx, color, [[0,h], ...peaks.map(([x,y]) => [x*w,y*h]), [w,h]]);
  ridge(palette[1], [[0,.45],[.08,.39],[.15,.45],[.26,.23],[.29,.26],[.34,.17],
    [.48,.48],[.55,.36],[.61,.46],[.75,.3],[.8,.34],[.9,.22],[1,.42]]);
  polygon(ctx, '#fff9ee40', [[.34*w,.17*h],[.48*w,.48*h],[.41*w,.47*h]]);
  polygon(ctx, '#fff9ee42', [[.9*w,.22*h],[w,.42*h],[.95*w,.39*h]]);
  ridge(palette[2], [[0,.51],[.12,.45],[.24,.54],[.35,.43],[.44,.48],[.54,.41],
    [.66,.52],[.75,.47],[.86,.52],[.95,.4],[1,.44]]);
  ridge(palette[3], [[0,.59],[.11,.63],[.23,.58],[.36,.62],[.53,.57],[.69,.62],
    [.8,.57],[.94,.6],[1,.55]]);
  ctx.fillStyle = palette[4];
  ctx.fillRect(0, .72*h, w, h);
  polygon(ctx, '#f0d7ab', [[0,.69*h],[w,.69*h],[w,.79*h],[0,.79*h]]);
  ctx.fillStyle = '#745e4938';
  ctx.fillRect(0,.79*h,w,3);
  // A dotted centre seam helps track movement along the lane.
  ctx.fillStyle = '#a784584f';
  for (let x = 8; x < w; x += 24) ctx.fillRect(x,.745*h,7,1);
}

function base(ctx: CanvasRenderingContext2D, x: number, floor: number, size: number,
              team: number, health: number, tower: boolean) {
  ctx.save();
  ctx.translate(x, floor);
  ctx.scale(team === 0 ? size : -size, size);
  const color = sides[team];
  polygon(ctx, '#5d493b38', [[-.7,.05],[.43,.05],[.69,.13],[-.46,.13]]);
  polygon(ctx, '#78634d', [[-.54,0],[-.49,-.62],[-.33,-.74],[.35,-.69],[.47,0]]);
  polygon(ctx, '#b49a78', [[-.49,-.62],[-.33,-.74],[.35,-.69],[.23,-.53]]);
  polygon(ctx, '#978067', [[-.49,-.62],[.23,-.53],[.31,0],[-.54,0]]);
  polygon(ctx, '#594c40', [[-.19,0],[-.17,-.29],[-.05,-.37],[.06,-.28],[.09,0]]);
  polygon(ctx, color, [[.23,-.53],[.35,-.63],[.44,-.12],[.3,-.08]]);
  ctx.fillStyle = '#5c5045';
  ctx.fillRect(-.15,-1.14,.033,.48);
  polygon(ctx, color, [[-.12,-1.14],[.3,-1.07],[.17,-.98],[.29,-.94],[-.12,-.96]]);
  if (tower) {
    ctx.fillStyle = '#645243';
    ctx.fillRect(.39,-.43,.22,.43);
    ctx.fillStyle = color;
    ctx.fillRect(.36,-.48,.28,.08);
  }
  ctx.fillStyle = '#655645';
  ctx.fillRect(-.52,-1.32,1.04,.07);
  ctx.fillStyle = color;
  ctx.fillRect(-.52,-1.32,1.04 * Math.max(0,health),.07);
  ctx.restore();
}

export function drawLane(canvas: HTMLCanvasElement, data: StaticData, state: StateV1) {
  const w = canvas.clientWidth, h = canvas.clientHeight;
  if (!w || !h) return;
  const scale = window.devicePixelRatio || 1;
  const pixelWidth = Math.round(w * scale), pixelHeight = Math.round(h * scale);
  if (canvas.width !== pixelWidth || canvas.height !== pixelHeight) {
    canvas.width = pixelWidth;
    canvas.height = pixelHeight;
  }
  const ctx = canvas.getContext('2d')!;
  ctx.setTransform(pixelWidth / w, 0, 0, pixelHeight / h, 0, 0);
  scenery(ctx, w, h, eras[state.teams[0].age]);

  const baseSize = Math.min(h * .27, Math.max(48, w * .071));
  const inset = baseSize * .74;
  const worldScale = (w - 2 * inset) / data.rules.LaneLength;
  const mapX = (worldX: number) => inset + worldScale * worldX;
  const floor = h * .75;
  state.teams.forEach((team, i) =>
    base(ctx, mapX(i * data.rules.LaneLength), floor, baseSize, i, team.baseHp / team.baseMaxHp, team.turrets[0].def >= 0));

  const size = window.innerHeight <= 500 ? 16 : 24;
  const rowGap = Math.max(size * .65, data.rules.RowSpacing * worldScale);
  for (const u of [...state.units].sort((a,b) => b.row - a.row)) {
    if (u.state === UnitState.Dying) continue;
    const unit = data.units[u.def];
    const x = mapX(u.x), y = floor - (u.row - (data.rules.LaneRows - 1) / 2) * rowGap;
    const width = (unit.Role === 'Heavy' ? 1.7 : 1) * size;
    const height = Math.max(12,(unit.Role === 'Heavy' ? .75 : 1) * size);
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = '#55453144';
    ctx.beginPath();
    ctx.ellipse(2,1,width * .57,3,0,0,2*Math.PI);
    ctx.fill();
    ctx.beginPath();
    if (unit.Role === 'Ranged') {
      ctx.moveTo(0,-height); ctx.lineTo(width/2,0); ctx.lineTo(-width/2,0); ctx.closePath();
    } else {
      ctx.rect(-width/2,-height,width,height);
    }
    ctx.fillStyle = sides[u.team];
    ctx.fill();
    ctx.strokeStyle = u.champion ? '#fff3ca' : '#4b4133';
    ctx.lineWidth = u.champion ? 2.5 : 1;
    ctx.stroke();
    ctx.save();
    ctx.clip();
    ctx.fillStyle = eras[unit.Age][5];
    ctx.fillRect(-width/2,-height,width,height/3);
    ctx.restore();
    const direction = u.team === 0 ? 1 : -1;
    polygon(ctx,'#fff9ee', [[-2*direction,-height*.53],[3*direction,-height*.38],[-2*direction,-height*.23]]);
    ctx.fillStyle = '#5c5045';
    ctx.fillRect(-width/2,-height-6,width,3);
    ctx.fillStyle = sides[u.team];
    ctx.fillRect(-width/2,-height-6,width*u.hp,3);
    ctx.restore();
  }
  for (const p of state.projectiles) {
    const x = mapX(p.x);
    ctx.fillStyle = sides[p.team];
    ctx.fillRect(x - 4, floor - size, 8, 3);
  }
}
