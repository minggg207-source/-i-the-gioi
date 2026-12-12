import Phaser from 'phaser';
import { OmegaMode } from '../../engine/types/battle.types';
import { HeroVisualMetadata } from '../types/visual.types';

export function parseHexColor(hex: string, fallback = 0x38bdf8): number {
  const cleaned = hex.replace('#', '');
  const parsed = Number.parseInt(cleaned, 16);
  return Number.isNaN(parsed) ? fallback : parsed;
}

function drawPoly(
  g: Phaser.GameObjects.Graphics,
  pts: Array<[number, number]>,
  fillColor: number,
  fillAlpha: number,
  strokeColor = 0x090d16,
  strokeWidth = 1.6
): void {
  if (pts.length < 3) return;
  g.fillStyle(fillColor, fillAlpha);
  g.beginPath();
  g.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    g.lineTo(pts[i][0], pts[i][1]);
  }
  g.closePath();
  g.fillPath();

  if (strokeWidth > 0) {
    g.lineStyle(strokeWidth, strokeColor, 1);
    g.strokePath();
  }
}

export function drawChibiBackAccessory(
  g: Phaser.GameObjects.Graphics,
  meta: HeroVisualMetadata,
  omegaMode?: OmegaMode
): void {
  g.clear();
  const secondary = parseHexColor(meta.secondaryColor);
  const trim = parseHexColor(meta.trimColor);
  const hair = parseHexColor(meta.hairColor);
  const accent = parseHexColor(meta.weaponAccent);

  // Tóc dài phía sau (cho Chibi dễ nhận diện silhouette)
  if (
    meta.hairStyle === 'flowing_long' ||
    meta.hairStyle === 'angelic_long' ||
    meta.hairStyle === 'cat_witch_waves' ||
    meta.hairStyle === 'idol_curls' ||
    meta.hairStyle === 'gothic_ringlets' ||
    meta.hairStyle === 'choir_braid' ||
    meta.hairStyle === 'martial_ribbon'
  ) {
    drawPoly(
      g,
      [
        [-14, -22],
        [14, -22],
        [17, 2],
        [-17, 2],
      ],
      hair,
      1,
      0x090d16,
      1.6
    );
  } else if (meta.hairStyle === 'ponytail') {
    drawPoly(
      g,
      [
        [-8, -22],
        [-21, -15],
        [-22, 0],
        [-12, -5],
      ],
      hair,
      1,
      0x090d16,
      1.6
    );
  } else if (meta.hairStyle === 'twin_tails') {
    drawPoly(
      g,
      [
        [-12, -20],
        [-22, -10],
        [-19, 3],
        [-11, -3],
      ],
      hair,
      1,
      0x090d16,
      1.5
    );
    drawPoly(
      g,
      [
        [12, -20],
        [22, -10],
        [19, 3],
        [11, -3],
      ],
      hair,
      1,
      0x090d16,
      1.5
    );
  }

  // Phụ kiện lưng
  switch (meta.backAccessory) {
    case 'angel_wings':
      drawPoly(
        g,
        [
          [-6, -4],
          [-26, -16],
          [-24, 1],
          [-8, 6],
        ],
        0xf8fafc,
        0.96,
        0xfde047,
        1.5
      );
      drawPoly(
        g,
        [
          [6, -4],
          [26, -16],
          [24, 1],
          [8, 6],
        ],
        0xf8fafc,
        0.96,
        0xfde047,
        1.5
      );
      break;
    case 'commander_cape':
    case 'desert_cloak':
      drawPoly(
        g,
        [
          [-11, -8],
          [-20, 12],
          [16, 12],
          [9, -8],
        ],
        secondary,
        0.88,
        trim,
        1.3
      );
      break;
    case 'scarf':
      drawPoly(
        g,
        [
          [-8, -7],
          [-22, -3],
          [-19, 4],
          [-5, -2],
        ],
        trim,
        0.95,
        0x090d16,
        1.3
      );
      break;
    case 'wind_ribbons':
      g.lineStyle(2.5, trim, 0.9);
      g.lineBetween(-10, -5, -21, 5);
      g.lineBetween(-10, -1, -22, -9);
      break;
    case 'mini_drone':
      g.fillStyle(0x1e293b, 1);
      g.fillEllipse(-17, -14, 12, 7);
      g.lineStyle(1.4, 0xfbbf24, 1);
      g.strokeEllipse(-17, -14, 12, 7);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(-17, -14, 2.2);
      break;
    case 'broom_cape':
      g.lineStyle(3, 0x7c2d12, 1);
      g.lineBetween(-19, 8, 14, -6);
      drawPoly(
        g,
        [
          [-18, 7],
          [-26, 5],
          [-23, 13],
        ],
        0xf59e0b,
        1,
        0x090d16,
        1.2
      );
      break;
    case 'laser_pack':
    case 'mecha_thrusters': {
      const packColor = omegaMode === 'DEFENSE' ? 0x0ea5e9 : 0x334155;
      g.fillStyle(packColor, 1);
      g.fillRoundedRect(-16, -9, 9, 16, 3);
      g.lineStyle(1.4, trim, 1);
      g.strokeRoundedRect(-16, -9, 9, 16, 3);
      g.fillStyle(accent, 1);
      g.fillCircle(-11.5, -1, 2.4);
      break;
    }
    case 'soul_threads':
      g.lineStyle(1.5, 0xc084fc, 0.85);
      g.lineBetween(-15, -22, -10, 6);
      g.lineBetween(15, -22, 11, 6);
      break;
    case 'music_aura':
      g.fillStyle(trim, 0.9);
      g.fillCircle(-17, -8, 2.6);
      g.fillCircle(17, -12, 2.2);
      break;
    default:
      break;
  }
}

export function drawChibiBody(
  g: Phaser.GameObjects.Graphics,
  meta: HeroVisualMetadata,
  omegaMode?: OmegaMode
): void {
  g.clear();
  const primary = parseHexColor(meta.primaryColor);
  const secondary = parseHexColor(meta.secondaryColor);
  const trim = parseHexColor(meta.trimColor);
  const isHeavy =
    meta.bodySilhouette === 'armored' ||
    meta.bodySilhouette === 'mecha' ||
    meta.bodySilhouette === 'martial';
  const torsoHalfW = isHeavy ? 11.5 : 9.5;

  // Đôi chân Chibi ngắn gọn
  g.fillStyle(0x1e293b, 1);
  g.fillRoundedRect(-7.5, 6, 6, 7.5, 2.5);
  g.fillRoundedRect(1.5, 6, 6, 7.5, 2.5);
  g.lineStyle(1.4, 0x090d16, 1);
  g.strokeRoundedRect(-7.5, 6, 6, 7.5, 2.5);
  g.strokeRoundedRect(1.5, 6, 6, 7.5, 2.5);

  // Thân áo / giáp Chibi
  drawPoly(
    g,
    [
      [-torsoHalfW + 1, -7],
      [torsoHalfW - 1, -7],
      [torsoHalfW + 2, 7],
      [-torsoHalfW - 2, 7],
    ],
    primary,
    1,
    0x090d16,
    1.8
  );

  // Mảng màu trang phục phụ & cổ áo
  drawPoly(
    g,
    [
      [-torsoHalfW + 3, -6],
      [torsoHalfW - 3, -6],
      [torsoHalfW - 1, 6],
      [-torsoHalfW + 1, 6],
    ],
    secondary,
    0.92,
    0x090d16,
    0
  );

  // Viền cổ áo / lõi năng lượng
  g.lineStyle(2, trim, 1);
  g.lineBetween(-5, -6, 0, -1);
  g.lineBetween(5, -6, 0, -1);
  g.fillStyle(
    meta.weaponKind === 'mecha_cannon' && omegaMode === 'DEFENSE' ? 0x38bdf8 : trim,
    1
  );
  g.fillCircle(0, 1, isHeavy ? 3 : 2.3);

  // Tay trái nhỏ
  g.fillStyle(parseHexColor(meta.skinTone), 1);
  g.fillCircle(-torsoHalfW - 1.5, 1, 3.3);
  g.lineStyle(1.3, 0x090d16, 1);
  g.strokeCircle(-torsoHalfW - 1.5, 1, 3.3);
}

export function drawChibiHead(
  g: Phaser.GameObjects.Graphics,
  meta: HeroVisualMetadata,
  omegaMode?: OmegaMode
): void {
  g.clear();
  const skin = parseHexColor(meta.skinTone, 0xfde2d4);
  const hair = parseHexColor(meta.hairColor);
  const highlight = parseHexColor(meta.hairHighlight);
  const eyeClr = parseHexColor(meta.eyeColor);
  const trim = parseHexColor(meta.trimColor);

  // Mặt Chibi tròn bầu bĩnh (tỉ lệ đầu lớn đặc trưng Legend Bang Bang)
  g.fillStyle(skin, 1);
  g.fillEllipse(0, 0, 29, 26);
  g.lineStyle(1.8, 0x090d16, 1);
  g.strokeEllipse(0, 0, 29, 26);

  if (meta.eyeStyle === 'visor') {
    const visorClr = omegaMode === 'DEFENSE' ? 0x38bdf8 : eyeClr;
    g.fillStyle(0x090d16, 1);
    g.fillRoundedRect(-11, -3, 22, 8, 3);
    g.lineStyle(1.4, visorClr, 1);
    g.strokeRoundedRect(-11, -3, 22, 8, 3);
    g.fillStyle(visorClr, 1);
    g.fillRoundedRect(-8, -0.5, 16, 3, 1.5);
  } else {
    // Má hồng nhẹ phong cách chibi anime
    g.fillStyle(0xfb7185, 0.25);
    g.fillEllipse(-8, 4.5, 5, 2.6);
    g.fillEllipse(8, 4.5, 5, 2.6);

    // Đôi mắt Chibi to sáng
    for (const ex of [-5.5, 5.5]) {
      g.fillStyle(0xffffff, 1);
      g.fillEllipse(ex, 0.5, 6.2, 7.2);
      g.fillStyle(0x0f172a, 1);
      g.fillEllipse(ex + 0.5, 0.8, 4.5, 5.6);
      g.fillStyle(eyeClr, 1);
      g.fillCircle(ex + 0.6, 1.5, 2.1);
      g.fillStyle(0xffffff, 1);
      g.fillCircle(ex - 0.5, -1, 1.2);
    }

    // Lông mày & miệng nhỏ
    g.lineStyle(1.4, hair, 1);
    if (meta.eyeStyle === 'fierce' || meta.eyeStyle === 'sharp') {
      g.lineBetween(-9, -4.5, -3, -3);
      g.lineBetween(9, -4.5, 3, -3);
    } else {
      g.lineBetween(-8.5, -4, -3.5, -4.5);
      g.lineBetween(8.5, -4, 3.5, -4.5);
    }
    g.lineStyle(1.2, 0x9a3412, 0.75);
    g.lineBetween(-2, 6.2, 2, 6.2);
  }

  // Tóc mái phía trước
  if (meta.gender === 'mecha') {
    drawPoly(
      g,
      [
        [-14, -3],
        [-12, -14],
        [0, -17],
        [12, -14],
        [14, -3],
        [6, -9],
        [-6, -9],
      ],
      hair,
      1,
      0x090d16,
      1.6
    );
  } else {
    drawPoly(
      g,
      [
        [-15, -1],
        [-13, -13],
        [0, -16],
        [13, -13],
        [15, -1],
        [9, -7],
        [3, -3],
        [0, -8],
        [-4, -3],
        [-10, -7],
      ],
      hair,
      1,
      0x090d16,
      1.6
    );
    // Điểm sáng tóc
    g.lineStyle(2, highlight, 0.85);
    g.lineBetween(-8, -11, -2, -12.5);
    g.lineBetween(2, -12.5, 8, -11);
  }

  // Phụ kiện đầu / mũ
  switch (meta.headgear) {
    case 'hair_ribbon':
    case 'sakura_ribbon':
      drawPoly(g, [[8, -13], [15, -17], [13, -9]], trim, 1, 0x090d16, 1.2);
      g.fillStyle(0xfff1f2, 1);
      g.fillCircle(9, -12.5, 2);
      break;
    case 'rose_clip':
      g.fillStyle(0x1e1b4b, 1);
      g.fillCircle(-9, -11, 3.8);
      g.lineStyle(1.2, 0xfb7185, 1);
      g.strokeCircle(-9, -11, 3.8);
      g.fillStyle(0xf43f5e, 1);
      g.fillCircle(-9, -11, 1.8);
      break;
    case 'fashion_beret':
      g.fillStyle(0xbe123c, 1);
      g.fillEllipse(1, -13.5, 24, 9);
      g.lineStyle(1.4, 0xe0f2fe, 1);
      g.strokeEllipse(1, -13.5, 24, 9);
      break;
    case 'goggles':
      g.fillStyle(0x0f172a, 1);
      g.fillRoundedRect(-11, -14, 9, 5.5, 2);
      g.fillRoundedRect(2, -14, 9, 5.5, 2);
      g.lineStyle(1.4, trim, 1);
      g.strokeRoundedRect(-11, -14, 9, 5.5, 2);
      g.strokeRoundedRect(2, -14, 9, 5.5, 2);
      break;
    case 'witch_hat_cat':
      g.fillStyle(0x3b0764, 1);
      g.fillEllipse(0, -12, 30, 6);
      g.lineStyle(1.3, 0xf472b6, 1);
      g.strokeEllipse(0, -12, 30, 6);
      drawPoly(g, [[-9, -13], [0, -27], [9, -13]], 0x581c87, 1, 0xf472b6, 1.4);
      // Tai mèo phù thủy
      drawPoly(g, [[-11, -12], [-15, -21], [-6, -15]], 0xec4899, 1, 0x090d16, 1.1);
      drawPoly(g, [[11, -12], [15, -21], [6, -15]], 0xec4899, 1, 0x090d16, 1.1);
      break;
    case 'star_hairpin':
      g.fillStyle(0xfde047, 1);
      g.fillCircle(9, -11, 3.2);
      break;
    case 'wind_wreath':
      g.lineStyle(2.5, 0x5eead4, 1);
      g.lineBetween(-11, -11, 11, -11);
      break;
    case 'officer_cap':
      drawPoly(g, [[-12, -11], [-9, -19], [9, -19], [12, -11]], 0x1e293b, 1, 0x38bdf8, 1.3);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(0, -15, 1.8);
      break;
    case 'nurse_cap':
      drawPoly(g, [[-9, -12], [-7, -19], [7, -19], [9, -12]], 0xf8fafc, 1, 0x10b981, 1.3);
      g.lineStyle(1.8, 0x10b981, 1);
      g.lineBetween(0, -17.5, 0, -13.5);
      g.lineBetween(-2, -15.5, 2, -15.5);
      break;
    case 'choir_veil':
      g.lineStyle(2.5, 0xfde047, 1);
      g.lineBetween(-11, -12, 11, -12);
      break;
    case 'angel_halo':
      g.lineStyle(2.2, 0xfde047, 1);
      g.strokeEllipse(0, -20, 18, 5);
      break;
    case 'martial_headband':
      g.lineStyle(3.2, 0xef4444, 1);
      g.lineBetween(-13, -9, 13, -9);
      break;
    case 'gothic_bonnet':
      g.lineStyle(3.5, 0xe9d5ff, 1);
      g.strokeEllipse(0, -6, 29, 20);
      break;
    case 'mecha_antenna':
      g.lineStyle(2.2, 0x22d3ee, 1);
      g.lineBetween(-11, -11, -15, -22);
      g.lineBetween(11, -11, 15, -22);
      g.fillStyle(0x67e8f9, 1);
      g.fillCircle(-15, -22, 2);
      g.fillCircle(15, -22, 2);
      break;
    default:
      break;
  }
}

export function drawChibiWeapon(
  g: Phaser.GameObjects.Graphics,
  meta: HeroVisualMetadata,
  omegaMode?: OmegaMode
): void {
  g.clear();
  const primary = parseHexColor(meta.weaponPrimary, 0xe2e8f0);
  const accent = parseHexColor(meta.weaponAccent, 0xf472b6);

  switch (meta.weaponKind) {
    case 'single_sword':
      drawPoly(g, [[0, -26], [3.5, -5], [0, 0], [-3.5, -5]], primary, 1, 0x090d16, 1.3);
      g.fillStyle(accent, 1);
      g.fillRoundedRect(-5.5, -2, 11, 3.5, 1.2);
      g.fillStyle(0x334155, 1);
      g.fillRect(-1.5, 1.5, 3, 7);
      break;
    case 'greatsword':
      drawPoly(g, [[0, -32], [6.5, -6], [0, 2], [-6.5, -6]], primary, 1, accent, 1.5);
      g.fillStyle(accent, 1);
      g.fillRoundedRect(-8.5, -1, 17, 4, 1.5);
      g.fillStyle(0x1e293b, 1);
      g.fillRect(-2, 3, 4, 8);
      break;
    case 'dual_scimitars':
      drawPoly(g, [[-1, 2], [4, -18], [9, -24], [5, -6]], primary, 1, accent, 1.3);
      drawPoly(g, [[-21, 3], [-25, -15], [-29, -21], [-26, -4]], primary, 1, accent, 1.3);
      break;
    case 'revolver':
      g.fillStyle(primary, 1);
      g.fillRoundedRect(-2, -6, 14, 5, 1.5);
      g.lineStyle(1.3, accent, 1);
      g.strokeRoundedRect(-2, -6, 14, 5, 1.5);
      g.fillStyle(0x1e293b, 1);
      g.fillRect(-2, -1, 4, 6.5);
      break;
    case 'dual_pistols':
      g.fillStyle(primary, 1);
      g.fillRoundedRect(-2, -6, 13, 5, 1.5);
      g.lineStyle(1.3, accent, 1);
      g.strokeRoundedRect(-2, -6, 13, 5, 1.5);
      g.fillStyle(0x1e293b, 1);
      g.fillRect(-2, -1, 4, 6);
      // Súng thứ 2 ở tay còn lại
      g.fillStyle(primary, 1);
      g.fillRoundedRect(-30, -5, 12, 4.5, 1.5);
      g.lineStyle(1.2, accent, 1);
      g.strokeRoundedRect(-30, -5, 12, 4.5, 1.5);
      break;
    case 'shotgun':
    case 'sniper_rifle': {
      const len = meta.weaponKind === 'sniper_rifle' ? 28 : 20;
      g.fillStyle(primary, 1);
      g.fillRoundedRect(-4, -6, len, 5.5, 1.5);
      g.lineStyle(1.3, accent, 1);
      g.strokeRoundedRect(-4, -6, len, 5.5, 1.5);
      if (meta.weaponKind === 'sniper_rifle') {
        g.fillStyle(0x38bdf8, 1);
        g.fillRect(4, -9.5, 9, 3);
      }
      break;
    }
    case 'laser_cannon':
    case 'mecha_cannon': {
      if (meta.weaponKind === 'mecha_cannon' && omegaMode === 'DEFENSE') {
        g.fillStyle(0x0ea5e9, 1);
        g.fillRoundedRect(-3, -12, 12, 22, 3);
        g.lineStyle(1.8, 0x67e8f9, 1);
        g.strokeRoundedRect(-3, -12, 12, 22, 3);
      } else {
        g.fillStyle(primary, 1);
        g.fillRoundedRect(-4, -8, 20, 10, 2.5);
        g.lineStyle(1.6, accent, 1);
        g.strokeRoundedRect(-4, -8, 20, 10, 2.5);
        g.fillStyle(accent, 1);
        g.fillCircle(14, -3, 3);
      }
      break;
    }
    case 'holy_staff':
      g.lineStyle(3, 0xfde047, 1);
      g.lineBetween(0, -24, 0, 12);
      g.lineStyle(2, 0xfde047, 1);
      g.strokeCircle(0, -26, 5.5);
      g.fillStyle(0x38bdf8, 1);
      g.fillCircle(0, -26, 2.4);
      break;
    case 'grimoire_broom':
    case 'magic_tome_t':
      g.fillStyle(primary, 1);
      g.fillRoundedRect(-6, -10, 12, 15, 2);
      g.lineStyle(1.4, accent, 1);
      g.strokeRoundedRect(-6, -10, 12, 15, 2);
      g.fillStyle(accent, 1);
      g.fillCircle(0, -2.5, 2.8);
      break;
    case 'crystal_syringe':
      g.fillStyle(0xecfdf5, 1);
      g.fillRoundedRect(-2.5, -14, 5, 14, 1.8);
      g.lineStyle(1.4, 0x34d399, 1);
      g.strokeRoundedRect(-2.5, -14, 5, 14, 1.8);
      g.lineStyle(1.8, 0xcbd5e1, 1);
      g.lineBetween(0, -14, 0, -22);
      break;
    case 'wrench_drone':
      g.fillStyle(primary, 1);
      g.fillRect(-2, -16, 4, 20);
      g.fillCircle(0, -17, 5);
      g.fillStyle(0x090d16, 1);
      g.fillCircle(0, -18, 2);
      break;
    case 'wind_chimes':
      g.lineStyle(1.8, accent, 1);
      g.strokeCircle(0, -12, 5);
      g.lineBetween(-2, -7, -2, 2);
      g.lineBetween(2, -7, 2, 4);
      break;
    case 'music_crest':
      g.fillStyle(0x1e1b4b, 1);
      g.fillCircle(0, -8, 6.5);
      g.lineStyle(1.8, primary, 1);
      g.strokeCircle(0, -8, 6.5);
      g.fillStyle(primary, 1);
      g.fillCircle(0, -8, 2.2);
      break;
    case 'combat_gauntlets':
    case 'martial_fists':
      g.fillStyle(primary, 1);
      g.fillCircle(2, -3, 5.2);
      g.lineStyle(1.8, accent, 1);
      g.strokeCircle(2, -3, 5.2);
      break;
    case 'soul_doll':
      g.fillStyle(0x581c87, 1);
      g.fillCircle(0, -10, 5);
      g.fillRoundedRect(-4, -5, 8, 9, 2);
      g.lineStyle(1.3, 0xe879f9, 1);
      g.strokeCircle(0, -10, 5);
      g.fillStyle(0xf0abfc, 1);
      g.fillCircle(-1.8, -10, 1);
      g.fillCircle(1.8, -10, 1);
      break;
    default:
      break;
  }
}
