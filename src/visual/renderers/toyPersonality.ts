/**
 * Cá tính riêng của từng nhân vật trong bộ "Fantasy Toy".
 * Chỉ ảnh hưởng hình ảnh, không đụng tới chỉ số chiến đấu.
 */
export type ToyEyes = 'open' | 'wink' | 'happy' | 'sleepy' | 'star' | 'visor';
export type ToyBrows = 'soft' | 'fierce' | 'flat' | 'raised' | 'worried' | 'none';
export type ToyMouth = 'smile' | 'smirk' | 'grin' | 'open' | 'cat' | 'flat' | 'pout' | 'frown' | 'tiny' | 'none';
export type ToyCompanion =
  | 'butterfly' | 'rose' | 'diamond' | 'comet' | 'leafSpirit' | 'gearBot' | 'cat' | 'starNote'
  | 'dragon' | 'owl' | 'heartPotion' | 'blossom' | 'musicBird' | 'featherStar' | 'flame'
  | 'crownShield' | 'guardOrb' | 'doll' | 'core';
export type ToyMark = 'none' | 'bandage' | 'scar' | 'beautyMark' | 'tear' | 'fang' | 'freckles';

export interface ToyPersonality {
  /** Tên tính cách (hiển thị trong bộ sưu tập) */
  title: string;
  eyes: ToyEyes;
  brows: ToyBrows;
  mouth: ToyMouth;
  mark: ToyMark;
  companion: ToyCompanion;
  /** Độ nghiêng đầu khi đứng yên (radian) */
  headTilt: number;
  /** Nhịp thở/nhún: nhỏ = hiếu động, lớn = điềm tĩnh */
  tempo: number;
  /** Biên độ nhún */
  bounce: number;
}

const p = (
  title: string, eyes: ToyEyes, brows: ToyBrows, mouth: ToyMouth, mark: ToyMark,
  companion: ToyCompanion, headTilt: number, tempo: number, bounce: number
): ToyPersonality => ({ title, eyes, brows, mouth, mark, companion, headTilt, tempo, bounce });

export const TOY_PERSONALITIES: Record<string, ToyPersonality> = {
  butterfly: p('Lạnh lùng tự tin', 'open', 'fierce', 'smirk', 'none', 'butterfly', -0.07, 0.9, 1.0),
  violet: p('Tinh quái', 'wink', 'raised', 'smirk', 'beautyMark', 'rose', 0.11, 0.85, 1.1),
  caroline: p('Kiêu kỳ điệu đà', 'open', 'raised', 'pout', 'beautyMark', 'diamond', -0.12, 1.0, 1.0),
  skai: p('Tăng động', 'open', 'raised', 'grin', 'freckles', 'comet', 0.08, 0.6, 1.5),
  windy: p('Mơ màng', 'happy', 'soft', 'smile', 'none', 'leafSpirit', 0.13, 1.5, 1.3),
  upmax: p('Thiên tài tò mò', 'star', 'raised', 'grin', 'freckles', 'gearBot', -0.1, 0.7, 1.2),
  ayumi: p('Nghịch ngợm', 'wink', 'soft', 'cat', 'fang', 'cat', 0.14, 0.75, 1.3),
  musa: p('Ngôi sao rạng rỡ', 'star', 'soft', 'open', 'none', 'starNote', 0.1, 0.7, 1.4),
  alan: p('Ngạo nghễ nóng nảy', 'open', 'fierce', 'grin', 'scar', 'dragon', -0.06, 0.8, 1.1),
  koichi: p('Điềm tĩnh quan sát', 'sleepy', 'flat', 'flat', 'none', 'owl', 0, 1.6, 0.5),
  olivia: p('Ân cần ấm áp', 'open', 'soft', 'smile', 'none', 'heartPotion', 0.09, 1.2, 0.9),
  sakura: p('Bướng bỉnh quyết tâm', 'open', 'fierce', 'pout', 'bandage', 'blossom', -0.05, 0.75, 1.2),
  babara: p('Ngọt ngào mộng mơ', 'happy', 'soft', 'open', 'none', 'musicBird', 0.12, 1.1, 1.2),
  angela: p('Thanh thản hiền hậu', 'happy', 'soft', 'tiny', 'none', 'featherStar', 0.05, 1.7, 1.2),
  akachi: p('Lì lợm ít nói', 'open', 'fierce', 'frown', 'bandage', 'flame', 0, 0.8, 0.8),
  raiven: p('Nghiêm nghị thủ lĩnh', 'open', 'fierce', 'flat', 'scar', 'crownShield', 0, 1.5, 0.5),
  captain: p('Lạc quan che chở', 'open', 'soft', 'grin', 'none', 'guardOrb', 0.04, 1.0, 0.8),
  alice: p('U huyền bí ẩn', 'sleepy', 'worried', 'tiny', 'tear', 'doll', -0.15, 1.9, 0.7),
  omega: p('Cỗ máy trung thành', 'visor', 'none', 'none', 'none', 'core', 0, 1.3, 0.6),
};

export function getToyPersonality(heroId: string): ToyPersonality {
  return TOY_PERSONALITIES[heroId] ?? TOY_PERSONALITIES.butterfly;
}
