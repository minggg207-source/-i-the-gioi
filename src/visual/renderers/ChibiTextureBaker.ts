import Phaser from 'phaser';
import { HeroVisualMetadata } from '../types/visual.types';

export const HIGH_CRAFT_OVERSAMPLE = 3;

export interface ButterflyTextureKeys {
  scarf: string;
  ponytail: string;
  body: string;
  head: string;
  weapon: string;
  aura: string;
}

const PROTOTYPE_HERO_IDS = new Set<string>(['butterfly']);

export function isHighCraftPrototypeHero(heroId: string): boolean {
  return PROTOTYPE_HERO_IDS.has(heroId);
}

export function getButterflyTextureKeys(): ButterflyTextureKeys {
  return {
    scarf: 'chibi_v2_butterfly_scarf',
    ponytail: 'chibi_v2_butterfly_ponytail',
    body: 'chibi_v2_butterfly_body',
    head: 'chibi_v2_butterfly_head',
    weapon: 'chibi_v2_butterfly_weapon',
    aura: 'chibi_v2_butterfly_aura',
  };
}

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  logicalW: number,
  logicalH: number,
  drawFn: (ctx: CanvasRenderingContext2D) => void
): string {
  if (scene.textures.exists(key)) {
    return key;
  }

  const canvasTex = scene.textures.createCanvas(
    key,
    logicalW * HIGH_CRAFT_OVERSAMPLE,
    logicalH * HIGH_CRAFT_OVERSAMPLE
  );
  if (!canvasTex) {
    return key;
  }

  const ctx = canvasTex.getContext();
  ctx.save();
  ctx.scale(HIGH_CRAFT_OVERSAMPLE, HIGH_CRAFT_OVERSAMPLE);
  ctx.translate(logicalW / 2, logicalH / 2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawFn(ctx);
  ctx.restore();
  canvasTex.refresh();
  return key;
}

export function ensureButterflyTextures(
  scene: Phaser.Scene,
  meta: HeroVisualMetadata
): ButterflyTextureKeys {
  const keys = getButterflyTextureKeys();
  const primary = meta.primaryColor || '#0f172a';
  const secondary = meta.secondaryColor || '#1d4ed8';
  const trim = meta.trimColor || '#f472b6';
  const hair = meta.hairColor || '#1e293b';
  const hairHighlight = meta.hairHighlight || '#38bdf8';
  const skin = meta.skinTone || '#fde2d4';
  const eye = meta.eyeColor || '#38bdf8';

  // 1. Khăn choàng sát thủ anh đào (pivot trung tâm gần cổ)
  createCanvasTexture(scene, keys.scarf, 64, 48, (ctx) => {
    // Dải khăn bay phía sau
    const tailGrad = ctx.createLinearGradient(-26, -6, 6, 12);
    tailGrad.addColorStop(0, '#fbcfe8');
    tailGrad.addColorStop(0.45, trim);
    tailGrad.addColorStop(1, '#9d174d');

    ctx.beginPath();
    ctx.moveTo(-2, -4);
    ctx.quadraticCurveTo(-18, -10, -27, -1);
    ctx.quadraticCurveTo(-22, 6, -13, 5);
    ctx.quadraticCurveTo(-20, 12, -25, 16);
    ctx.quadraticCurveTo(-13, 17, -2, 6);
    ctx.closePath();
    ctx.fillStyle = tailGrad;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#18182b';
    ctx.stroke();

    // Đường highlight lụa
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(-16, -6, -22, -1);
    ctx.strokeStyle = 'rgba(255, 241, 242, 0.72)';
    ctx.lineWidth = 1.3;
    ctx.stroke();

    // Cổ khăn ôm vai
    const collarGrad = ctx.createLinearGradient(-8, -6, 8, 6);
    collarGrad.addColorStop(0, '#f472b6');
    collarGrad.addColorStop(1, '#be185d');
    ctx.beginPath();
    ctx.ellipse(2, 0, 11, 5.5, 0, 0, Math.PI * 2);
    ctx.fillStyle = collarGrad;
    ctx.fill();
    ctx.lineWidth = 1.6;
    ctx.strokeStyle = '#18182b';
    ctx.stroke();
  });

  // 2. Đuôi tóc buộc cao + nơ anh đào
  createCanvasTexture(scene, keys.ponytail, 58, 58, (ctx) => {
    const hairGrad = ctx.createLinearGradient(6, -12, -22, 16);
    hairGrad.addColorStop(0, '#334155');
    hairGrad.addColorStop(0.5, hair);
    hairGrad.addColorStop(1, '#0b1120');

    // Khối tóc đuôi ngựa cong mềm mại
    ctx.beginPath();
    ctx.moveTo(4, -6);
    ctx.bezierCurveTo(-10, -14, -22, -4, -21, 12);
    ctx.quadraticCurveTo(-15, 17, -10, 10);
    ctx.quadraticCurveTo(-11, 18, -6, 17);
    ctx.quadraticCurveTo(0, 8, 5, -1);
    ctx.closePath();
    ctx.fillStyle = hairGrad;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Ánh sáng tóc xanh ngọc
    ctx.beginPath();
    ctx.moveTo(-1, -6);
    ctx.quadraticCurveTo(-12, -7, -16, 4);
    ctx.strokeStyle = hairHighlight;
    ctx.globalAlpha = 0.75;
    ctx.lineWidth = 2.1;
    ctx.stroke();
    ctx.globalAlpha = 1;

    // Nơ buộc tóc sakura
    ctx.beginPath();
    ctx.moveTo(4, -5);
    ctx.lineTo(13, -10);
    ctx.lineTo(11, -1);
    ctx.closePath();
    ctx.fillStyle = trim;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#18182b';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(4, -5, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.stroke();
  });

  // 3. Thân hình sát thủ 2.5D cel-shaded
  createCanvasTexture(scene, keys.body, 58, 58, (ctx) => {
    // Đôi bốt chiến đấu có đế và điểm sáng
    for (const bx of [-6.8, 2.2]) {
      const bootGrad = ctx.createLinearGradient(bx, 6, bx + 5, 19);
      bootGrad.addColorStop(0, '#334155');
      bootGrad.addColorStop(0.55, '#1e293b');
      bootGrad.addColorStop(1, '#090d16');

      ctx.beginPath();
      ctx.roundRect(bx, 6.5, 6.4, 11, 2.5);
      ctx.fillStyle = bootGrad;
      ctx.fill();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = '#090d16';
      ctx.stroke();

      // Dây đai hồng anh đào cổ giày
      ctx.fillStyle = trim;
      ctx.fillRect(bx + 0.6, 8.8, 5.2, 1.9);
      // Mũi giày ánh kim
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.ellipse(bx + 3.4, 16, 2.3, 1.1, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Vạt áo sát thủ xòe nhẹ
    const skirtGrad = ctx.createLinearGradient(-13, -3, 13, 10);
    skirtGrad.addColorStop(0, '#1e293b');
    skirtGrad.addColorStop(0.55, primary);
    skirtGrad.addColorStop(1, '#050812');
    ctx.beginPath();
    ctx.moveTo(-9.5, -4.5);
    ctx.lineTo(9.5, -4.5);
    ctx.lineTo(13.8, 10.2);
    ctx.quadraticCurveTo(0, 12.2, -13.8, 10.2);
    ctx.closePath();
    ctx.fillStyle = skirtGrad;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Viền sáng gấu áo
    ctx.beginPath();
    ctx.moveTo(-12.5, 9.2);
    ctx.quadraticCurveTo(0, 11.2, 12.5, 9.2);
    ctx.strokeStyle = 'rgba(244, 114, 182, 0.55)';
    ctx.lineWidth = 1.1;
    ctx.stroke();

    // Áo gi-lê xanh hoàng gia có khối sáng tối
    const vestGrad = ctx.createLinearGradient(-9, -10, 9, 4);
    vestGrad.addColorStop(0, '#60a5fa');
    vestGrad.addColorStop(0.45, secondary);
    vestGrad.addColorStop(1, '#1e3a8a');
    ctx.beginPath();
    ctx.moveTo(-9, -9.5);
    ctx.lineTo(9, -9.5);
    ctx.lineTo(7.4, 4.5);
    ctx.lineTo(-7.4, 4.5);
    ctx.closePath();
    ctx.fillStyle = vestGrad;
    ctx.fill();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Viền ve áo chữ V anh đào & thắt lưng vàng
    ctx.beginPath();
    ctx.moveTo(-6.2, -8.5);
    ctx.lineTo(0, -0.5);
    ctx.lineTo(6.2, -8.5);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 2.2;
    ctx.stroke();

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(-7.8, 2.5, 15.6, 2.9);
    // Khóa thắt lưng kim cương vàng
    ctx.beginPath();
    ctx.moveTo(0, 1.4);
    ctx.lineTo(3.2, 4);
    ctx.lineTo(0, 6.6);
    ctx.lineTo(-3.2, 4);
    ctx.closePath();
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.lineWidth = 1.1;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Tay trái sát thủ đeo găng tối + vòng tay sáng
    ctx.beginPath();
    ctx.ellipse(-10.8, -1.5, 3.4, 4.7, 0.25, 0, Math.PI * 2);
    ctx.fillStyle = '#1e293b';
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(-11.4, 2.5, 2.7, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.stroke();
  });

  // 4. Khuôn mặt + mái tóc + kẹp nơ 2.5D
  createCanvasTexture(scene, keys.head, 68, 64, (ctx) => {
    // Tai nhỏ hai bên
    for (const ex of [-14.2, 14.2]) {
      ctx.beginPath();
      ctx.ellipse(ex, 1, 2.6, 3.8, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#f3cbb7';
      ctx.fill();
      ctx.lineWidth = 1.4;
      ctx.strokeStyle = '#18182b';
      ctx.stroke();
    }

    // Khuôn mặt bầu bĩnh có chuyển sắc ấm áp
    const skinGrad = ctx.createRadialGradient(-2, -5, 3, 0, 2, 19);
    skinGrad.addColorStop(0, '#fff2eb');
    skinGrad.addColorStop(0.65, skin);
    skinGrad.addColorStop(1, '#efc0aa');

    ctx.beginPath();
    ctx.ellipse(0, 1, 14.8, 13.4, 0, 0, Math.PI * 2);
    ctx.fillStyle = skinGrad;
    ctx.fill();
    ctx.lineWidth = 1.9;
    ctx.strokeStyle = '#18182b';
    ctx.stroke();

    // Má hồng mềm mịn + điểm sáng má anime
    for (const bx of [-8.2, 8.2]) {
      const blushGrad = ctx.createRadialGradient(bx, 5.2, 0.5, bx, 5.2, 4.2);
      blushGrad.addColorStop(0, 'rgba(251, 113, 133, 0.48)');
      blushGrad.addColorStop(1, 'rgba(251, 113, 133, 0)');
      ctx.fillStyle = blushGrad;
      ctx.beginPath();
      ctx.ellipse(bx, 5.2, 4.4, 2.4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Đôi mắt anime nhiều lớp sâu thẳm
    for (const dir of [-1, 1]) {
      const ex = dir * 5.8;
      // Tròng trắng
      ctx.beginPath();
      ctx.ellipse(ex, 1.2, 3.6, 4.1, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      // Tròng mắt chuyển sắc xanh ngọc
      const irisGrad = ctx.createLinearGradient(ex, -2.5, ex, 4.8);
      irisGrad.addColorStop(0, '#0f172a');
      irisGrad.addColorStop(0.42, '#0284c7');
      irisGrad.addColorStop(0.85, eye);
      irisGrad.addColorStop(1, '#bae6fd');

      ctx.beginPath();
      ctx.ellipse(ex + 0.35, 1.4, 2.75, 3.4, 0, 0, Math.PI * 2);
      ctx.fillStyle = irisGrad;
      ctx.fill();

      // Con ngươi đậm
      ctx.beginPath();
      ctx.ellipse(ex + 0.35, 1.1, 1.35, 1.75, 0, 0, Math.PI * 2);
      ctx.fillStyle = '#090d16';
      ctx.fill();

      // Vầng sáng dưới tròng mắt
      ctx.beginPath();
      ctx.arc(ex + 0.35, 2.9, 1.4, 0.2, Math.PI - 0.2);
      ctx.strokeStyle = '#e0f2fe';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      // Hai đốm sáng bắt sáng lấp lánh
      ctx.beginPath();
      ctx.arc(ex - 0.75, -0.35, 1.2, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();

      ctx.beginPath();
      ctx.arc(ex + 1.2, 2.5, 0.55, 0, Math.PI * 2);
      ctx.fill();

      // Mi mắt trên sắc nét
      ctx.beginPath();
      ctx.moveTo(ex - 3.9, -0.5);
      ctx.quadraticCurveTo(ex, -3.9, ex + 3.9, -0.4);
      ctx.strokeStyle = '#090d16';
      ctx.lineWidth = 1.85;
      ctx.stroke();

      // Lông mày sát thủ sắc bén
      ctx.beginPath();
      ctx.moveTo(ex - dir * 3.2, -5.2);
      ctx.lineTo(ex + dir * 2.8, -3.5);
      ctx.strokeStyle = '#1e293b';
      ctx.lineWidth = 1.35;
      ctx.stroke();
    }

    // Miệng nhỏ tinh anh tự tin
    ctx.beginPath();
    ctx.moveTo(-2, 7.6);
    ctx.quadraticCurveTo(0, 8.8, 2.4, 7.4);
    ctx.strokeStyle = '#9a3412';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Tóc mái nhiều lọn 2.5D có độ phồng
    const bangGrad = ctx.createLinearGradient(-15, -18, 14, 2);
    bangGrad.addColorStop(0, '#334155');
    bangGrad.addColorStop(0.55, hair);
    bangGrad.addColorStop(1, '#090d16');

    ctx.beginPath();
    ctx.moveTo(-15.5, 1);
    ctx.bezierCurveTo(-16.5, -11, -10, -17.5, 0, -17.5);
    ctx.bezierCurveTo(10.5, -17.5, 16.5, -11, 15.5, 1);
    ctx.quadraticCurveTo(13, -6, 10.5, -6.5);
    ctx.lineTo(8, -1.5);
    ctx.quadraticCurveTo(5.5, -6.5, 2.8, -7.5);
    ctx.lineTo(0.4, -1.2);
    ctx.quadraticCurveTo(-2.5, -7, -5.5, -7.5);
    ctx.lineTo(-8.2, -1.2);
    ctx.quadraticCurveTo(-11, -6.5, -13, -6);
    ctx.closePath();
    ctx.fillStyle = bangGrad;
    ctx.fill();
    ctx.lineWidth = 1.8;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Vầng sáng bóng tóc anime (hair highlight halo)
    ctx.beginPath();
    ctx.moveTo(-9.5, -10.5);
    ctx.quadraticCurveTo(-4, -13.2, -0.8, -11.6);
    ctx.moveTo(2.2, -11.8);
    ctx.quadraticCurveTo(6.5, -13, 10.2, -10.2);
    ctx.strokeStyle = hairHighlight;
    ctx.lineWidth = 2.1;
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-8, -11.2);
    ctx.quadraticCurveTo(-4, -12.6, -1.5, -11.6);
    ctx.strokeStyle = 'rgba(224, 242, 254, 0.9)';
    ctx.lineWidth = 0.9;
    ctx.stroke();

    // Nơ anh đào bên mái tóc
    ctx.beginPath();
    ctx.moveTo(9.5, -12.5);
    ctx.lineTo(17.5, -16.5);
    ctx.lineTo(15.5, -8.5);
    ctx.closePath();
    ctx.fillStyle = trim;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#18182b';
    ctx.stroke();

    ctx.beginPath();
    ctx.arc(9.5, -12.5, 2.6, 0, Math.PI * 2);
    ctx.fillStyle = '#fde047';
    ctx.fill();
    ctx.stroke();
  });

  // 5. Đoản Kiếm Anh Đào 2.5D sắc nét có sống kiếm & ánh sáng cạnh
  createCanvasTexture(scene, keys.weapon, 44, 72, (ctx) => {
    // Tay phải nắm kiếm
    ctx.beginPath();
    ctx.arc(0, 4, 3.2, 0, Math.PI * 2);
    ctx.fillStyle = skin;
    ctx.fill();
    ctx.lineWidth = 1.4;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Hào quang nhẹ quanh lưỡi đoản kiếm
    const bladeGlow = ctx.createRadialGradient(0, -15, 2, 0, -15, 16);
    bladeGlow.addColorStop(0, 'rgba(56, 189, 248, 0.28)');
    bladeGlow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = bladeGlow;
    ctx.fillRect(-14, -32, 28, 32);

    // Lưỡi kiếm vát 2 mặt sáng - tối tạo khối 3D
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(5.1, -6);
    ctx.lineTo(0, -1.5);
    ctx.closePath();
    ctx.fillStyle = '#cbd5e1';
    ctx.fill();

    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(-5.1, -6);
    ctx.lineTo(0, -1.5);
    ctx.closePath();
    ctx.fillStyle = '#ffffff';
    ctx.fill();

    // Đường sống kiếm & rãnh ánh sáng anh đào
    ctx.beginPath();
    ctx.moveTo(0, -31);
    ctx.lineTo(5.1, -6);
    ctx.lineTo(0, -1.5);
    ctx.lineTo(-5.1, -6);
    ctx.closePath();
    ctx.lineWidth = 1.5;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -27);
    ctx.lineTo(0, -4.5);
    ctx.strokeStyle = trim;
    ctx.lineWidth = 1.6;
    ctx.stroke();

    // Mép sáng lưỡi kiếm
    ctx.beginPath();
    ctx.moveTo(-0.5, -28.5);
    ctx.lineTo(-3.9, -7);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 1.25;
    ctx.stroke();

    // Chuôi chắn kiếm cánh anh đào viền vàng
    ctx.beginPath();
    ctx.moveTo(-7.2, -2.5);
    ctx.quadraticCurveTo(0, -6.5, 7.2, -2.5);
    ctx.lineTo(5.5, 1);
    ctx.lineTo(-5.5, 1);
    ctx.closePath();
    ctx.fillStyle = '#f59e0b';
    ctx.fill();
    ctx.lineWidth = 1.3;
    ctx.strokeStyle = '#090d16';
    ctx.stroke();

    // Viên ngọc anh đào giữa chuôi
    ctx.beginPath();
    ctx.arc(0, -1.6, 2.1, 0, Math.PI * 2);
    ctx.fillStyle = trim;
    ctx.fill();

    // Tay cầm & tua rua hồng
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(-1.8, 1, 3.6, 7.5);
    ctx.strokeRect(-1.8, 1, 3.6, 7.5);

    ctx.beginPath();
    ctx.moveTo(0, 9);
    ctx.lineTo(-2.8, 15);
    ctx.lineTo(2.8, 15);
    ctx.closePath();
    ctx.fillStyle = trim;
    ctx.fill();
  });

  // 6. Vòng sáng nền mượt (Baked Radial Glow gọn trong ô)
  createCanvasTexture(scene, keys.aura, 72, 30, (ctx) => {
    const grad = ctx.createRadialGradient(0, 0, 2, 0, 0, 32);
    grad.addColorStop(0, 'rgba(56, 189, 248, 0.36)');
    grad.addColorStop(0.55, 'rgba(244, 114, 182, 0.16)');
    grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.ellipse(0, 0, 32, 12.5, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  return keys;
}
