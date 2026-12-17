import Phaser from 'phaser';
import type { OmegaMode } from '../../engine/types/battle.types';
import { HeroVisualMetadata } from '../types/visual.types';
import { paintBack, paintBase, paintBody, paintCompanion, paintHead, paintWeapon } from './ChibiToyPainter';
import { getToyPersonality } from './toyPersonality';

export const HIGH_CRAFT_OVERSAMPLE = 3;

export interface ToyTextureKeys {
  base: string;
  back: string;
  body: string;
  head: string;
  weapon: string;
  companion: string;
}

function createCanvasTexture(
  scene: Phaser.Scene,
  key: string,
  size: number,
  drawFn: (ctx: CanvasRenderingContext2D) => void
): string {
  if (scene.textures.exists(key)) return key;

  const canvasTex = scene.textures.createCanvas(
    key,
    size * HIGH_CRAFT_OVERSAMPLE,
    size * HIGH_CRAFT_OVERSAMPLE
  );
  if (!canvasTex) return key;

  const ctx = canvasTex.getContext();
  ctx.save();
  ctx.scale(HIGH_CRAFT_OVERSAMPLE, HIGH_CRAFT_OVERSAMPLE);
  ctx.translate(size / 2, size / 2);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  drawFn(ctx);
  ctx.restore();
  canvasTex.refresh();
  return key;
}

/** Nướng (một lần) các lớp texture đồ chơi cho một nhân vật. */
export function ensureToyTextures(
  scene: Phaser.Scene,
  heroId: string,
  meta: HeroVisualMetadata,
  omegaMode?: OmegaMode
): ToyTextureKeys {
  const toy = getToyPersonality(heroId);
  const prefix = `toy_${heroId}_${omegaMode ?? 'std'}`;
  const bake = (part: string, size: number, draw: (ctx: CanvasRenderingContext2D) => void) =>
    createCanvasTexture(scene, `${prefix}_${part}`, size, draw);

  return {
    base: bake('base', 48, (c) => paintBase(c, meta)),
    back: bake('back', 80, (c) => paintBack(c, meta, omegaMode)),
    body: bake('body', 56, (c) => paintBody(c, meta, omegaMode)),
    head: bake('head', 76, (c) => paintHead(c, meta, toy, omegaMode)),
    weapon: bake('weapon', 80, (c) => paintWeapon(c, meta, omegaMode)),
    companion: bake('companion', 44, (c) => paintCompanion(c, meta, toy, omegaMode)),
  };
}
