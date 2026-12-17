/**
 * Vẽ mô hình "Fantasy Toy" (nhựa vinyl bóng, đầu to, đế trưng bày) bằng Canvas 2D.
 * Thuần Canvas, không phụ thuộc Phaser. Mỗi hàm vẽ quanh gốc (0,0) của chính bộ phận đó.
 */
import type { OmegaMode } from '../../engine/types/battle.types';
import type { HeroVisualMetadata } from '../types/visual.types';
import type { ToyPersonality } from './toyPersonality';

type Ctx = CanvasRenderingContext2D;
type Pt = [number, number];

const INK = '#2a1b3d';

function mix(hex: string, target: number, t: number): string {
  const n = Number.parseInt(hex.replace('#', ''), 16);
  const ch = [n >> 16, (n >> 8) & 255, n & 255].map((c) => Math.round(c + (target - c) * t));
  return `rgb(${ch[0]},${ch[1]},${ch[2]})`;
}
const light = (c: string, t = 0.4) => mix(c, 255, t);
const dark = (c: string, t = 0.35) => mix(c, 0, t);

/** Chất liệu nhựa: sáng góc trên trái, tối góc dưới phải. */
function plastic(ctx: Ctx, c: string, x: number, y: number, r: number): CanvasGradient {
  const g = ctx.createRadialGradient(x - r * 0.45, y - r * 0.55, r * 0.08, x, y, r * 1.25);
  g.addColorStop(0, light(c, 0.45));
  g.addColorStop(0.45, c);
  g.addColorStop(1, dark(c, 0.38));
  return g;
}

function paint(ctx: Ctx, fill: string | CanvasGradient, line = 1.5): void {
  ctx.fillStyle = fill;
  ctx.fill();
  if (line > 0) {
    ctx.lineWidth = line;
    ctx.strokeStyle = INK;
    ctx.stroke();
  }
}

function oval(ctx: Ctx, x: number, y: number, rx: number, ry: number, fill: string | CanvasGradient, line = 1.5, rot = 0): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, rot, 0, Math.PI * 2);
  paint(ctx, fill, line);
}

function ball(ctx: Ctx, x: number, y: number, r: number, c: string, line = 1.4): void {
  oval(ctx, x, y, r, r, plastic(ctx, c, x, y, r), line);
  gloss(ctx, x - r * 0.35, y - r * 0.4, r * 0.28, r * 0.18);
}

function poly(ctx: Ctx, pts: Pt[], fill: string | CanvasGradient, line = 1.5): void {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)));
  ctx.closePath();
  paint(ctx, fill, line);
}

function box(ctx: Ctx, x: number, y: number, w: number, h: number, r: number, c: string, line = 1.4): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  paint(ctx, plastic(ctx, c, x + w / 2, y + h / 2, Math.max(w, h) / 2), line);
}

function curve(ctx: Ctx, from: Pt, cp: Pt, to: Pt, color: string, width: number): void {
  ctx.beginPath();
  ctx.moveTo(...from);
  ctx.quadraticCurveTo(cp[0], cp[1], to[0], to[1]);
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke();
}

function gloss(ctx: Ctx, x: number, y: number, rx: number, ry: number, alpha = 0.75): void {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, -0.5, 0, Math.PI * 2);
  ctx.fillStyle = `rgba(255,255,255,${alpha})`;
  ctx.fill();
}

function star(ctx: Ctx, x: number, y: number, r: number, fill: string, line = 1, points = 5, inner = 0.45): void {
  const pts: Pt[] = [];
  for (let i = 0; i < points * 2; i++) {
    const a = -Math.PI / 2 + (i * Math.PI) / points;
    const d = i % 2 ? r * inner : r;
    pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d]);
  }
  poly(ctx, pts, fill, line);
}

function heart(ctx: Ctx, x: number, y: number, s: number, fill: string, line = 1.1): void {
  ctx.beginPath();
  ctx.moveTo(x, y + s);
  ctx.bezierCurveTo(x - s * 1.6, y - s * 0.2, x - s * 0.6, y - s * 1.4, x, y - s * 0.4);
  ctx.bezierCurveTo(x + s * 0.6, y - s * 1.4, x + s * 1.6, y - s * 0.2, x, y + s);
  paint(ctx, fill, line);
}

/* ------------------------------------------------------------------ Đế đồ chơi */
export function paintBase(ctx: Ctx, m: HeroVisualMetadata): void {
  const side = ctx.createLinearGradient(-21, 0, 21, 0);
  side.addColorStop(0, dark(m.secondaryColor, 0.25));
  side.addColorStop(0.35, light(m.secondaryColor, 0.3));
  side.addColorStop(1, dark(m.secondaryColor, 0.5));
  ctx.beginPath();
  ctx.ellipse(0, 3, 21, 6.5, 0, 0, Math.PI);
  ctx.lineTo(-21, -1);
  ctx.ellipse(0, -1, 21, 6.5, 0, Math.PI, Math.PI * 2);
  ctx.closePath();
  paint(ctx, side);
  oval(ctx, 0, -1, 21, 6.5, plastic(ctx, dark(m.primaryColor, 0.05), 0, -1, 21));
  ctx.beginPath();
  ctx.ellipse(0, -1, 16, 4.4, 0, 0, Math.PI * 2);
  ctx.strokeStyle = m.trimColor;
  ctx.lineWidth = 1;
  ctx.stroke();
  // Ngọc rune ở mặt trước đế
  poly(ctx, [[0, 2.5], [3, 5.8], [0, 9], [-3, 5.8]], light(m.trimColor, 0.15), 1);
  for (const x of [-12, 12]) oval(ctx, x, 6, 1.2, 1.2, '#fde68a', 0.6);
}

/* ------------------------------------------------------------------ Sau lưng */
export function paintBack(ctx: Ctx, m: HeroVisualMetadata, mode?: OmegaMode): void {
  const hair = m.hairColor;
  const lock = (pts: () => void) => {
    ctx.beginPath();
    pts();
    ctx.closePath();
    paint(ctx, plastic(ctx, hair, 0, -12, 24), 1.6);
  };

  switch (m.backAccessory) {
    case 'angel_wings':
      for (const d of [-1, 1]) {
        for (const [len, y] of [[27, -12], [24, -5], [19, 1]] as Pt[]) {
          oval(ctx, d * len * 0.62, y, len * 0.42, 4.6, plastic(ctx, '#eef2ff', d * 15, y, 14), 1.2, d * -0.38);
        }
      }
      break;
    case 'commander_cape':
    case 'desert_cloak':
      ctx.beginPath();
      ctx.moveTo(-10, -9);
      ctx.quadraticCurveTo(-22, 4, -23, 14);
      ctx.quadraticCurveTo(-11, 9, -2, 14);
      ctx.quadraticCurveTo(10, 9, 19, 13);
      ctx.lineTo(10, -9);
      ctx.closePath();
      paint(ctx, plastic(ctx, m.secondaryColor, -8, 0, 24));
      break;
    case 'broom_cape':
      curve(ctx, [-22, 10], [-4, 2], [19, -11], '#92400e', 3.4);
      poly(ctx, [[-17, 6], [-28, 5], [-27, 11], [-22, 16]], plastic(ctx, '#fbbf24', -22, 10, 8));
      break;
    case 'laser_pack':
    case 'mecha_thrusters': {
      const c = mode === 'DEFENSE' ? '#0ea5e9' : '#64748b';
      for (const x of [-21, 12]) {
        box(ctx, x, -11, 9, 18, 4, c);
        ball(ctx, x + 4.5, 9, 3, m.weaponAccent, 1);
      }
      break;
    }
    case 'wind_ribbons':
      for (const d of [-1, 1]) {
        curve(ctx, [d * 6, -4], [d * 25, -14], [d * 24, 6], light(m.secondaryColor, 0.35), 3.5);
      }
      break;
    case 'soul_threads':
      for (const x of [-19, -13, 13, 19]) curve(ctx, [x, -34], [x * 0.7, -12], [x * 0.55, 6], '#d8b4fe', 0.8);
      break;
    case 'music_aura':
      curve(ctx, [-24, 4], [-27, -18], [-12, -30], light(m.trimColor, 0.2), 1.6);
      curve(ctx, [24, 4], [27, -18], [12, -30], light(m.trimColor, 0.2), 1.6);
      break;
    case 'scarf':
      ctx.beginPath();
      ctx.moveTo(-4, -8);
      ctx.quadraticCurveTo(-18, -13, -26, -4);
      ctx.lineTo(-20, -2);
      ctx.lineTo(-24, 5);
      ctx.quadraticCurveTo(-13, 3, -4, -2);
      ctx.closePath();
      paint(ctx, plastic(ctx, m.trimColor, -14, -5, 14));
      break;
    default:
      break;
  }

  // Khối tóc phía sau (tạo silhouette riêng cho từng người)
  switch (m.hairStyle) {
    case 'ponytail':
      lock(() => {
        ctx.moveTo(-6, -30);
        ctx.bezierCurveTo(-27, -36, -29, -8, -22, -1);
        ctx.quadraticCurveTo(-18, -12, -10, -18);
      });
      break;
    case 'twin_tails':
      for (const d of [-1, 1]) {
        lock(() => {
          ctx.moveTo(d * 9, -28);
          ctx.bezierCurveTo(d * 29, -30, d * 27, -6, d * 18, 4);
          ctx.quadraticCurveTo(d * 20, -10, d * 10, -17);
        });
        ball(ctx, d * 15, -26, 3, m.trimColor, 1);
      }
      break;
    case 'flowing_long':
    case 'angelic_long':
    case 'cat_witch_waves':
    case 'martial_ribbon':
    case 'wild_desert':
      lock(() => {
        ctx.moveTo(-15, -26);
        ctx.quadraticCurveTo(-25, -6, -19, 4);
        ctx.quadraticCurveTo(-13, -1, -9, 3);
        ctx.quadraticCurveTo(0, -3, 9, 3);
        ctx.quadraticCurveTo(13, -1, 19, 4);
        ctx.quadraticCurveTo(25, -6, 15, -26);
      });
      break;
    case 'idol_curls':
    case 'gothic_ringlets':
      for (const d of [-1, 1]) {
        [[17, -15, 7], [19, -6, 5.8], [17, 1, 4.4]].forEach(([x, y, r]) => ball(ctx, d * x, y, r, hair));
      }
      break;
    case 'choir_braid':
      [[-17, -13, 6], [-20, -4, 5], [-20, 4, 4]].forEach(([x, y, r]) => ball(ctx, x, y, r, hair));
      ball(ctx, -20, 9, 2.4, m.trimColor, 1);
      break;
    case 'nurse_bun':
      for (const d of [-1, 1]) ball(ctx, d * 14, -27, 6, hair);
      break;
    case 'bob_stylish':
      oval(ctx, 0, -15, 19, 15, plastic(ctx, hair, 0, -15, 19));
      break;
    default:
      break;
  }
}

/* ------------------------------------------------------------------ Thân */
export function paintBody(ctx: Ctx, m: HeroVisualMetadata, mode?: OmegaMode): void {
  const heavy = m.bodySilhouette === 'armored' || m.bodySilhouette === 'mecha';
  const long = m.bodySilhouette === 'robe' || m.bodySilhouette === 'noble';
  const w = heavy ? 12 : 9;

  // Giày tròn mũm mĩm
  for (const d of [-1, 1]) {
    box(ctx, d * 5 - 3, 3, 6, 9, 2.5, dark(m.primaryColor, 0.1));
    oval(ctx, d * 5.8, 12, heavy ? 6 : 5.2, 3.6, plastic(ctx, m.secondaryColor, d * 5.8, 12, 6));
    gloss(ctx, d * 5.8 - 1.8, 10.6, 1.6, 0.9);
  }

  // Thân áo hình chuông
  const hem = long ? w + 6 : w + 2.5;
  ctx.beginPath();
  ctx.moveTo(-w + 2, -8);
  ctx.lineTo(w - 2, -8);
  ctx.quadraticCurveTo(w + 1, -2, hem, long ? 9 : 6);
  ctx.quadraticCurveTo(0, long ? 13 : 9, -hem, long ? 9 : 6);
  ctx.quadraticCurveTo(-w - 1, -2, -w + 2, -8);
  paint(ctx, plastic(ctx, m.primaryColor, 0, 0, 15), 1.7);

  poly(ctx, [[-5, -7.5], [5, -7.5], [3.2, long ? 9.5 : 6], [-3.2, long ? 9.5 : 6]], plastic(ctx, m.secondaryColor, 0, 0, 9), 1);
  box(ctx, -w, 2, w * 2, 3, 1.5, dark(m.secondaryColor, 0.45), 1);
  curve(ctx, [-6, -7], [0, 1], [6, -7], m.trimColor, 2);

  if (heavy) {
    for (const d of [-1, 1]) ball(ctx, d * (w - 0.5), -5.5, 5, m.secondaryColor);
  }
  const gem = mode === 'DEFENSE' ? '#38bdf8' : light(m.trimColor, 0.1);
  if (m.gender === 'mecha') ball(ctx, 0, 0, 4, gem);
  else poly(ctx, [[0, -4], [2.8, -1], [0, 2.5], [-2.8, -1]], gem, 1);

  // Tay trái: khớp tròn + găng
  const arm = -w - 2.5;
  oval(ctx, -w - 0.5, -2.5, 3, 4.6, plastic(ctx, m.primaryColor, -w, -2, 5), 1.3, 0.5);
  ball(ctx, arm, 2, 3.5, m.skinTone);
  gloss(ctx, -w * 0.55, -4, 1.6, 2.6, 0.35);
}

/* ------------------------------------------------------------------ Đầu */
function paintEyes(ctx: Ctx, m: HeroVisualMetadata, t: ToyPersonality): void {
  const eye = (x: number) => {
    const iris = ctx.createLinearGradient(0, -3, 0, 7);
    iris.addColorStop(0, dark(m.eyeColor, 0.75));
    iris.addColorStop(0.55, m.eyeColor);
    iris.addColorStop(1, light(m.eyeColor, 0.55));
    const ry = t.eyes === 'sleepy' ? 3.4 : 5;
    const y = t.eyes === 'sleepy' ? 3.4 : 2;
    oval(ctx, x, y, 3.8, ry, iris, 1.2);
    if (t.eyes === 'star') star(ctx, x - 0.2, y - 0.4, 2.8, '#ffffff', 0, 4, 0.35);
    else oval(ctx, x - 1.2, y - ry * 0.4, 1.4, 1.5, '#ffffff', 0);
    oval(ctx, x + 1.4, y + ry * 0.45, 0.7, 0.7, '#ffffff', 0);
    curve(ctx, [x - 4.6, y - ry * 0.55], [x, y - ry - 2], [x + 4.6, y - ry * 0.55], INK, 1.8);
  };
  const closed = (x: number) => curve(ctx, [x - 3.8, 3.5], [x, -2], [x + 3.8, 3.5], INK, 2);

  if (t.eyes === 'happy') {
    closed(-6.5);
    closed(6.5);
  } else {
    eye(-6.5);
    if (t.eyes === 'wink') closed(6.5);
    else eye(6.5);
  }
}

function paintFace(ctx: Ctx, m: HeroVisualMetadata, t: ToyPersonality): void {
  for (const x of [-10, 10]) oval(ctx, x, 6.8, 3, 1.7, 'rgba(244,91,120,0.38)', 0);
  paintEyes(ctx, m, t);

  const brow = dark(m.hairColor, 0.25);
  const shape: Record<string, [number, number, number]> = {
    // [đầu ngoài, điểm giữa, đầu trong]
    soft: [-5, -6.8, -5.4], fierce: [-7.2, -5.6, -3.4], flat: [-5, -5, -5],
    raised: [-5.4, -8.2, -6.4], worried: [-4, -5.4, -6.8], none: [0, 0, 0],
  };
  if (t.brows !== 'none') {
    const [o, c, i] = shape[t.brows];
    for (const d of [-1, 1]) curve(ctx, [d * 10, o], [d * 6.5, c], [d * 3, i], brow, 1.6);
  }

  const lip = '#8a2c3e';
  switch (t.mouth) {
    case 'smile': curve(ctx, [-3, 7.6], [0, 11], [3, 7.6], lip, 1.4); break;
    case 'smirk': curve(ctx, [-2.5, 9], [1.5, 10.4], [4, 7], lip, 1.4); break;
    case 'grin':
      ctx.beginPath();
      ctx.moveTo(-4, 7.4);
      ctx.quadraticCurveTo(0, 14, 4, 7.4);
      ctx.closePath();
      paint(ctx, '#7f1d35', 1.1);
      box(ctx, -3, 7.6, 6, 1.6, 0.6, '#ffffff', 0);
      break;
    case 'open':
      oval(ctx, 0, 9.3, 2.5, 2.8, '#7f1d35', 1.1);
      oval(ctx, 0, 10.6, 1.5, 0.9, '#fb7185', 0);
      break;
    case 'cat':
      curve(ctx, [-4, 8], [-2, 10.8], [0, 8], lip, 1.3);
      curve(ctx, [0, 8], [2, 10.8], [4, 8], lip, 1.3);
      break;
    case 'flat': curve(ctx, [-2.6, 9], [0, 9], [2.6, 9], lip, 1.4); break;
    case 'pout': oval(ctx, 0, 9, 1.8, 1.5, '#e0566f', 0.9); break;
    case 'frown': curve(ctx, [-3, 10], [0, 7.4], [3, 10], lip, 1.5); break;
    case 'tiny': curve(ctx, [-1.4, 8.6], [0, 9.8], [1.4, 8.6], lip, 1.2); break;
    default: break;
  }

  switch (t.mark) {
    case 'bandage':
      ctx.save();
      ctx.translate(9.5, 6.5);
      ctx.rotate(-0.4);
      box(ctx, -3.8, -1.6, 7.6, 3.2, 1.2, '#f5deb3', 0.8);
      ctx.restore();
      break;
    case 'scar':
      curve(ctx, [-11.5, -3], [-9, 3], [-10.5, 8], '#b4533f', 1.3);
      break;
    case 'beautyMark': oval(ctx, 8.5, 8.8, 0.8, 0.8, INK, 0); break;
    case 'tear':
      poly(ctx, [[-10, 5], [-8.4, 8.4], [-10, 10], [-11.6, 8.4]], '#a5f3fc', 0.7);
      break;
    case 'fang': poly(ctx, [[1.6, 9], [3.4, 8.6], [2.6, 11]], '#ffffff', 0.6); break;
    case 'freckles':
      for (const x of [-11, -9, -7, 7, 9, 11]) oval(ctx, x, x % 2 ? 5.4 : 6.2, 0.5, 0.5, '#a0522d', 0);
      break;
    default: break;
  }
}

function paintHeadgear(ctx: Ctx, m: HeroVisualMetadata): void {
  switch (m.headgear) {
    case 'hair_ribbon':
    case 'sakura_ribbon':
      for (const d of [-1, 1]) {
        oval(ctx, 9 + d * 5, -15 - d * 2.5, 5, 3, plastic(ctx, m.trimColor, 9 + d * 5, -15, 5), 1.2, -0.45);
      }
      ball(ctx, 9, -15, 2.4, '#fde047', 1);
      break;
    case 'rose_clip':
      ball(ctx, -11, -12, 4.6, '#e11d48');
      curve(ctx, [-13, -12], [-10, -16], [-9, -11], '#fecdd3', 1);
      break;
    case 'fashion_beret':
      oval(ctx, -3, -17, 15, 6.5, plastic(ctx, '#be123c', -3, -17, 15), 1.5, -0.18);
      ball(ctx, -5, -23.5, 2.2, m.trimColor, 1);
      break;
    case 'goggles':
      box(ctx, -15, -13.5, 30, 3, 1, '#4b2e1e', 1);
      for (const x of [-7, 7]) {
        ball(ctx, x, -13, 5.2, '#fbbf24');
        ball(ctx, x, -13, 3.2, '#7dd3fc', 0.8);
      }
      break;
    case 'witch_hat_cat':
      oval(ctx, 0, -13, 23, 5.5, plastic(ctx, m.primaryColor, 0, -13, 22));
      ctx.beginPath();
      ctx.moveTo(-11, -15);
      ctx.quadraticCurveTo(-4, -28, 4, -34);
      ctx.quadraticCurveTo(13, -34, 16, -28);
      ctx.quadraticCurveTo(8, -28, 11, -15);
      ctx.closePath();
      paint(ctx, plastic(ctx, m.primaryColor, 0, -22, 15));
      box(ctx, -11, -18, 22, 3.6, 1.5, m.secondaryColor, 1);
      star(ctx, 0, -16.2, 3.6, '#fde047');
      break;
    case 'star_hairpin':
      star(ctx, 11, -13, 6, '#fde047', 1.2);
      break;
    case 'wind_wreath':
      for (let i = -3; i <= 3; i++) {
        oval(ctx, i * 4.3, -14.5 + i * i * 0.45, 3.4, 1.8, '#5eead4', 0.9, i * 0.25 - 0.5);
      }
      ball(ctx, 0, -15.5, 2.3, '#f9a8d4', 0.9);
      break;
    case 'officer_cap':
      poly(ctx, [[-14, -13], [-12, -22], [0, -25], [12, -22], [14, -13]], plastic(ctx, m.primaryColor, 0, -18, 14));
      box(ctx, -14, -14.5, 28, 3.6, 1.6, '#0f172a', 1.2);
      star(ctx, 0, -18.5, 3.2, m.trimColor);
      break;
    case 'nurse_cap':
      poly(ctx, [[-10, -15], [-8, -24], [8, -24], [10, -15]], plastic(ctx, '#f8fafc', 0, -19, 11));
      heart(ctx, 0, -19.5, 3, '#10b981', 0.6);
      break;
    case 'choir_veil':
      curve(ctx, [-15, -10], [0, -22], [15, -10], '#fde047', 3);
      ball(ctx, 0, -16.5, 2.6, '#c084fc', 1);
      break;
    case 'angel_halo':
      ctx.beginPath();
      ctx.ellipse(0, -23, 11, 3.2, 0, 0, Math.PI * 2);
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 3.6;
      ctx.stroke();
      ctx.strokeStyle = '#fde68a';
      ctx.lineWidth = 2;
      ctx.stroke();
      break;
    case 'martial_headband':
      curve(ctx, [-15.5, -7], [0, -12], [15.5, -7], '#ef4444', 4);
      curve(ctx, [-15, -7], [-23, -8], [-24, 0], '#ef4444', 2.6);
      break;
    case 'gothic_bonnet':
      ctx.beginPath();
      ctx.ellipse(0, -5, 17.5, 14, 0, Math.PI * 0.95, Math.PI * 2.05);
      ctx.strokeStyle = m.trimColor;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      for (const x of [-15, 15]) ball(ctx, x, -9, 3.4, '#7e22ce', 1);
      break;
    case 'mecha_antenna':
      for (const d of [-1, 1]) {
        curve(ctx, [d * 11, -12], [d * 14, -20], [d * 17, -25], '#475569', 2.4);
        ball(ctx, d * 17, -25, 2.8, '#22d3ee', 1);
      }
      break;
    default:
      break;
  }
}

export function paintHead(ctx: Ctx, m: HeroVisualMetadata, t: ToyPersonality, mode?: OmegaMode): void {
  if (m.gender === 'mecha') {
    const defense = mode === 'DEFENSE';
    const led = defense ? '#38bdf8' : '#fb7185';
    for (const d of [-1, 1]) ball(ctx, d * 16, 1, 4.5, m.secondaryColor);
    box(ctx, -16, -14, 32, 28, 11, '#94a3b8', 1.7);
    box(ctx, -12, -6, 24, 15, 6, '#0f172a', 1.2);
    // Mặt LED: chiến đấu "> <", phòng thủ "^ ^"
    for (const d of [-1, 1]) {
      if (defense) curve(ctx, [d * 9, 3], [d * 6, -3], [d * 3, 3], led, 2.2);
      else {
        curve(ctx, [d * 9, -2], [d * 6, 0], [d * 3, 1], led, 2.2);
        curve(ctx, [d * 3, 1], [d * 6, 2], [d * 9, 4], led, 2.2);
      }
    }
    curve(ctx, [-3, 6], [0, defense ? 8 : 5], [3, 6], led, 1.4);
    poly(ctx, [[-6, -13], [0, -20], [6, -13], [0, -9]], plastic(ctx, m.hairColor, 0, -14, 7));
    gloss(ctx, -9, -10, 4.5, 2.4);
    paintHeadgear(ctx, m);
    return;
  }

  for (const d of [-1, 1]) oval(ctx, d * 16, 3, 2.8, 3.8, plastic(ctx, m.skinTone, d * 16, 3, 4), 1.3);
  const skin = ctx.createRadialGradient(-5, -3, 2, 0, 2, 20);
  skin.addColorStop(0, light(m.skinTone, 0.5));
  skin.addColorStop(0.65, m.skinTone);
  skin.addColorStop(1, mix(m.skinTone, 110, 0.22));
  oval(ctx, 0, 1, 16.5, 14.5, skin, 1.7);
  paintFace(ctx, m, t);

  // Mái tóc dạng khối nhựa
  const spiky = ['spiky_short', 'messy_genius', 'headband_spiky', 'wild_desert'].includes(m.hairStyle);
  ctx.beginPath();
  ctx.moveTo(-17, 2);
  if (spiky) {
    for (const [x, y] of [[-20, -8], [-14, -10], [-15, -20], [-6, -16], [-2, -24], [5, -17], [13, -21], [13, -12], [20, -10]]) {
      ctx.lineTo(x, y);
    }
    ctx.lineTo(17, 2);
  } else {
    ctx.bezierCurveTo(-20, -24, 20, -24, 17, 2);
  }
  // Viền mái: mỗi kiểu một đường cắt
  if (['bob_stylish', 'nurse_bun', 'gothic_ringlets'].includes(m.hairStyle)) {
    ctx.quadraticCurveTo(13, -6, 8, -7);
    ctx.quadraticCurveTo(0, -5, -8, -7);
    ctx.quadraticCurveTo(-13, -6, -17, 2);
  } else if (['commander_swept', 'neat_officer', 'tech_short'].includes(m.hairStyle)) {
    ctx.quadraticCurveTo(14, -10, 8, -10);
    ctx.quadraticCurveTo(-2, -4, -12, -5);
    ctx.quadraticCurveTo(-15, -4, -17, 2);
  } else {
    ctx.quadraticCurveTo(12, -4, 9, -10);
    ctx.quadraticCurveTo(7, -4, 3, -5);
    ctx.lineTo(1, -10);
    ctx.quadraticCurveTo(-3, -4, -8, -4);
    ctx.lineTo(-9, -9);
    ctx.quadraticCurveTo(-13, -5, -17, 2);
  }
  ctx.closePath();
  paint(ctx, plastic(ctx, m.hairColor, 0, -10, 19), 1.7);
  curve(ctx, [-11, -12], [-4, -18], [5, -16], light(m.hairHighlight, 0.15), 2.4);
  gloss(ctx, 9, -13, 2.2, 1.1, 0.85);

  paintHeadgear(ctx, m);
}

/* ------------------------------------------------------------------ Vũ khí (gốc = bàn tay) */
export function paintWeapon(ctx: Ctx, m: HeroVisualMetadata, mode?: OmegaMode): void {
  const a = m.weaponPrimary;
  const b = m.weaponAccent;
  const hand = () => ball(ctx, 0, 1, 3.6, m.skinTone);
  const blade = (w: number, h: number) => {
    poly(ctx, [[0, -h], [w, -h + 9], [w * 0.75, -3], [-w * 0.75, -3], [-w, -h + 9]], plastic(ctx, a, 0, -h / 2, h / 2));
    curve(ctx, [0, -h + 4], [0, -h / 2], [0, -5], b, 1.6);
    box(ctx, -w - 2.5, -4, w * 2 + 5, 4, 2, '#fbbf24', 1.2);
    box(ctx, -2, 0, 4, 9, 1.5, '#4b2e1e', 1);
    ball(ctx, 0, -2, 2.2, b, 0.8);
  };
  const gun = (x: number, len: number) => {
    box(ctx, x - 2, -2, 4.5, 8, 1.5, '#4b2e1e');
    box(ctx, x - 3, -7, len, 6.5, 3, a);
    ball(ctx, x + len - 3, -3.8, 3.4, b, 1.1);
    ball(ctx, x + 2, -4, 1.8, '#fbbf24', 0.8);
  };

  switch (m.weaponKind) {
    case 'single_sword': blade(4.5, 27); break;
    case 'greatsword': blade(7.5, 34); break;
    case 'dual_scimitars':
      for (const [x, d] of [[0, 1], [-24, -1]]) {
        ctx.beginPath();
        ctx.moveTo(x - d * 2, 0);
        ctx.quadraticCurveTo(x + d * 2, -18, x + d * 11, -25);
        ctx.quadraticCurveTo(x + d * 9, -10, x + d * 3, 0);
        ctx.closePath();
        paint(ctx, plastic(ctx, a, x, -10, 14));
        box(ctx, x - 4, -1, 8, 3, 1.5, b, 1);
      }
      break;
    case 'revolver': gun(0, 15); break;
    case 'dual_pistols':
      gun(-25, 12);
      gun(0, 13);
      break;
    case 'shotgun':
      box(ctx, -1, -10, 17, 3.5, 1.5, a);
      gun(0, 18);
      break;
    case 'sniper_rifle':
      gun(-2, 24);
      box(ctx, 3, -12, 11, 4.5, 2, '#475569', 1.1);
      ball(ctx, 14, -9.8, 2.3, b, 0.9);
      break;
    case 'laser_cannon':
    case 'mecha_cannon':
      if (mode === 'DEFENSE') {
        poly(ctx, [[-6, -15], [10, -15], [11, 4], [2, 12], [-7, 4]], plastic(ctx, '#0ea5e9', 2, -4, 14), 1.8);
        ball(ctx, 2, -3, 4.5, '#a5f3fc');
      } else {
        box(ctx, -5, -10, 20, 13, 5, a);
        ball(ctx, 15, -3.5, 5.5, b);
        ball(ctx, 15, -3.5, 2, '#ffffff', 0);
      }
      break;
    case 'holy_staff':
      box(ctx, -1.8, -24, 3.6, 37, 1.6, '#fbbf24', 1.1);
      for (const d of [-1, 1]) oval(ctx, d * 6, -25, 5, 2.4, '#f8fafc', 1, d * -0.5);
      star(ctx, 0, -29, 7, '#fde047', 1.2, 4, 0.4);
      ball(ctx, 0, -29, 2.6, '#38bdf8', 0.8);
      break;
    case 'grimoire_broom':
    case 'magic_tome_t':
      box(ctx, -5, -15, 15, 18, 2.5, m.weaponKind === 'magic_tome_t' ? m.secondaryColor : a);
      box(ctx, 7, -14, 3, 16, 1, '#fef3c7', 0.8);
      star(ctx, 2, -6, 4.6, b, 0.9, m.weaponKind === 'magic_tome_t' ? 4 : 5);
      break;
    case 'crystal_syringe':
      box(ctx, -3.8, -18, 7.6, 17, 3, '#d1fae5');
      box(ctx, -2.4, -11, 4.8, 8, 1.5, b, 0);
      curve(ctx, [0, -18], [0, -22], [0, -26], '#94a3b8', 1.8);
      box(ctx, -5, -2, 10, 3, 1.4, '#94a3b8', 1);
      break;
    case 'wrench_drone':
      box(ctx, -2.2, -16, 4.4, 24, 2, '#94a3b8');
      ball(ctx, 0, -18, 6.5, a);
      poly(ctx, [[-2.6, -26], [2.6, -26], [0, -18]], INK, 0);
      break;
    case 'wind_chimes':
      curve(ctx, [0, 3], [1, -12], [0, -19], '#a16207', 2.2);
      ctx.beginPath();
      ctx.arc(2, -19, 6, 0, Math.PI * 2);
      ctx.strokeStyle = b;
      ctx.lineWidth = 2.6;
      ctx.stroke();
      for (const [x, y] of [[-3, -9], [2, -7], [7, -10]]) box(ctx, x - 1.3, y - 3, 2.6, 8, 1.2, a, 0.8);
      break;
    case 'music_crest':
      box(ctx, -1.5, -8, 3, 14, 1.4, '#94a3b8', 1);
      ball(ctx, 0, -14, 7, a);
      ball(ctx, 0, -14, 3, b, 0.8);
      break;
    case 'combat_gauntlets':
    case 'martial_fists':
      ball(ctx, 2, -1, 7, a, 1.6);
      box(ctx, -5, 2, 9, 5, 2, b, 1.2);
      for (const x of [0, 3.5, 7]) curve(ctx, [x, -6], [x + 1, -4], [x, -1.5], INK, 0.9);
      return;
    case 'soul_doll':
      // Cuộn chỉ linh hồn + kim khâu
      box(ctx, -6, -9, 12, 9, 3, b);
      for (const y of [-7, -4.5, -2]) curve(ctx, [-6, y], [0, y + 1.5], [6, y], '#581c87', 0.9);
      curve(ctx, [-8, 2], [2, -12], [10, -24], '#e2e8f0', 1.8);
      break;
    default:
      break;
  }
  hand();
}

/* ------------------------------------------------------------------ Linh thú / bảo vật bạn đồng hành */
export function paintCompanion(ctx: Ctx, m: HeroVisualMetadata, t: ToyPersonality, mode?: OmegaMode): void {
  const eyes = (y: number, gap = 2.4) => {
    for (const x of [-gap, gap]) oval(ctx, x, y, 0.9, 1.2, INK, 0);
  };
  switch (t.companion) {
    case 'butterfly':
      for (const d of [-1, 1]) {
        oval(ctx, d * 4.5, -2.5, 5, 3.8, plastic(ctx, m.trimColor, d * 4.5, -2.5, 5), 1.1, d * -0.5);
        oval(ctx, d * 3.5, 3, 3.2, 2.6, plastic(ctx, '#38bdf8', d * 3.5, 3, 3), 1, d * 0.5);
      }
      oval(ctx, 0, 0, 1.3, 5, INK, 0);
      break;
    case 'rose':
      poly(ctx, [[-1, 4], [-8, 6], [-4, 1]], '#16a34a', 1);
      ball(ctx, 0, 0, 6, '#9333ea');
      curve(ctx, [-3, 0], [1, -5], [3, 1], '#f5d0fe', 1.1);
      break;
    case 'diamond':
      poly(ctx, [[-4, -5], [4, -5], [7.5, -1], [0, 8], [-7.5, -1]], plastic(ctx, '#7dd3fc', 0, 0, 8));
      curve(ctx, [-6, -1], [0, -1], [6, -1], '#ffffff', 0.9);
      break;
    case 'comet':
      poly(ctx, [[-13, 8], [-3, -3], [2, 2]], light(m.secondaryColor, 0.3), 0);
      star(ctx, 2, -1, 6.5, '#e0f2fe', 1.2);
      eyes(-1, 1.6);
      break;
    case 'leafSpirit':
      ball(ctx, 0, 1, 6, '#ccfbf1');
      oval(ctx, 2, -6.5, 4, 2, '#22c55e', 1, -0.7);
      eyes(1);
      break;
    case 'gearBot':
      star(ctx, 0, 0, 9, '#d97706', 1.1, 8, 0.74);
      ball(ctx, 0, 0, 5.4, '#e2e8f0');
      ball(ctx, 0, 0, 2.4, '#38bdf8', 0.8);
      break;
    case 'cat':
      for (const d of [-1, 1]) poly(ctx, [[d * 2, -4], [d * 7, -9], [d * 6, -1]], plastic(ctx, '#3b2a55', d * 4, -4, 5));
      ball(ctx, 0, 0, 6.8, '#3b2a55');
      for (const x of [-2.6, 2.6]) oval(ctx, x, 0, 1.5, 1.8, '#fde047', 0);
      curve(ctx, [-1.5, 3], [0, 4.5], [1.5, 3], '#f9a8d4', 1);
      break;
    case 'starNote':
      star(ctx, 0, 0, 8, '#fde047', 1.2);
      eyes(0, 1.8);
      break;
    case 'dragon':
      for (const d of [-1, 1]) poly(ctx, [[d * 4, 0], [d * 12, -7], [d * 10, 3]], '#fb923c', 1.1);
      ball(ctx, 0, 0, 6.5, '#dc2626');
      for (const d of [-1, 1]) poly(ctx, [[d * 2, -5], [d * 5, -10], [d * 5.5, -4]], '#fde68a', 0.9);
      eyes(-1);
      oval(ctx, 0, 3, 3, 1.8, '#fdba74', 0.8);
      break;
    case 'owl':
      ball(ctx, 0, 0, 7, '#64748b');
      for (const x of [-3, 3]) {
        oval(ctx, x, -1.5, 2.8, 2.8, '#f8fafc', 0.8);
        oval(ctx, x, -1.2, 1.2, 1.4, INK, 0);
      }
      poly(ctx, [[-1.5, 1.5], [1.5, 1.5], [0, 4]], '#fbbf24', 0.6);
      break;
    case 'heartPotion':
      box(ctx, -2.5, -9, 5, 5, 1, '#a16207', 0.9);
      ball(ctx, 0, 1, 6.5, '#a7f3d0');
      heart(ctx, 0, 1, 3.2, '#f43f5e', 0.7);
      break;
    case 'blossom':
      for (let i = 0; i < 5; i++) {
        const an = (i * Math.PI * 2) / 5 - Math.PI / 2;
        oval(ctx, Math.cos(an) * 4.5, Math.sin(an) * 4.5, 4, 3, '#fda4af', 1, an);
      }
      ball(ctx, 0, 0, 2.6, '#fde047', 0.8);
      break;
    case 'musicBird':
      ball(ctx, 0, 0, 6.2, '#e9d5ff');
      oval(ctx, -4, 1, 4, 2.4, '#c084fc', 0.9, 0.4);
      poly(ctx, [[5, -2], [10, 0], [5, 2]], '#fbbf24', 0.8);
      oval(ctx, 2, -2, 1, 1.3, INK, 0);
      break;
    case 'featherStar':
      star(ctx, 0, 0, 9, '#fef9c3', 1.1, 4, 0.32);
      ball(ctx, 0, 0, 3, '#7dd3fc', 0.8);
      break;
    case 'flame':
      ctx.beginPath();
      ctx.moveTo(0, -10);
      ctx.bezierCurveTo(10, -1, 8, 8, 0, 8);
      ctx.bezierCurveTo(-8, 8, -9, 0, -3, -4);
      ctx.quadraticCurveTo(-1, -2, 0, -10);
      paint(ctx, plastic(ctx, '#ef4444', 0, 1, 9));
      oval(ctx, 0, 3, 3.5, 4, '#fde047', 0);
      eyes(2, 1.8);
      break;
    case 'crownShield':
      poly(ctx, [[-7, -3], [7, -3], [6, 4], [0, 9], [-6, 4]], plastic(ctx, '#d97706', 0, 1, 8));
      poly(ctx, [[-6, -3], [-7, -10], [-3, -6], [0, -11], [3, -6], [7, -10], [6, -3]], plastic(ctx, '#fde047', 0, -6, 6), 1);
      ball(ctx, 0, 1.5, 2.4, '#dc2626', 0.8);
      break;
    case 'guardOrb':
      ball(ctx, 0, 0, 7.5, '#2563eb');
      poly(ctx, [[-3.5, -3], [3.5, -3], [3, 2], [0, 4.5], [-3, 2]], '#dbeafe', 0.8);
      break;
    case 'doll':
      curve(ctx, [0, -20], [2, -14], [0, -8], '#d8b4fe', 0.8);
      oval(ctx, 0, 5, 4.2, 5, plastic(ctx, '#7e22ce', 0, 5, 5), 1.1);
      ball(ctx, 0, -3, 5.4, '#e9d5ff');
      for (const x of [-2, 2]) {
        curve(ctx, [x - 1, -4], [x, -3], [x + 1, -2], INK, 0.8);
        curve(ctx, [x + 1, -4], [x, -3], [x - 1, -2], INK, 0.8);
      }
      break;
    case 'core':
      star(ctx, 0, 0, 8, mode === 'DEFENSE' ? '#38bdf8' : '#fb7185', 1.2, 6, 0.7);
      ball(ctx, 0, 0, 3.6, '#f8fafc', 0.8);
      break;
  }
}
