import Phaser from 'phaser';
import { OmegaMode, TeamId } from '../../engine/types/battle.types';
import { VisualResolver } from '../VisualResolver';
import { ChibiAnimationState, HeroVisualProfile } from '../types/visual.types';
import {
  drawChibiBackAccessory,
  drawChibiBody,
  drawChibiHead,
  drawChibiWeapon,
  parseHexColor,
} from './ChibiPartDrawer';
import {
  ensureButterflyTextures,
  HIGH_CRAFT_OVERSAMPLE,
  isHighCraftPrototypeHero,
} from './ChibiTextureBaker';

export class ChibiSpriteRig {
  public readonly root: Phaser.GameObjects.Container;
  public readonly rigContainer: Phaser.GameObjects.Container;

  // Baseline vector groups (cho 18 nhân vật chưa nâng cấp hàng loạt)
  private backGroup?: Phaser.GameObjects.Graphics;
  private bodyGroup?: Phaser.GameObjects.Graphics;
  private weaponGraphic?: Phaser.GameObjects.Graphics;
  private headGraphic?: Phaser.GameObjects.Graphics;

  // High-craft 2.5D painted layers (Prototype Butterfly)
  private readonly isPrototype25D: boolean;
  private ponytailImage?: Phaser.GameObjects.Image;
  private scarfImage?: Phaser.GameObjects.Image;
  private bodyImage?: Phaser.GameObjects.Image;
  private weaponImage?: Phaser.GameObjects.Image;
  private headImage?: Phaser.GameObjects.Image;
  private groundGlowImage?: Phaser.GameObjects.Image;

  private readonly weaponContainer: Phaser.GameObjects.Container;
  private readonly headContainer: Phaser.GameObjects.Container;
  private readonly auraRing: Phaser.GameObjects.Ellipse;
  private readonly hitFlash: Phaser.GameObjects.Ellipse;

  private readonly heroId: string;
  private readonly profile: HeroVisualProfile;
  private readonly team: TeamId;
  private currentAnim: ChibiAnimationState = 'IDLE';
  private activeTweens: Phaser.Tweens.Tween[] = [];
  private idleTimerTween: Phaser.Tweens.Tween | null = null;
  private lastOmegaMode?: OmegaMode;
  private destroyed = false;

  constructor(
    private readonly scene: Phaser.Scene,
    heroId: string,
    team: TeamId,
    omegaMode?: OmegaMode
  ) {
    this.heroId = heroId;
    this.team = team;
    this.profile = VisualResolver.resolve(heroId, 'BATTLE').profile;
    this.lastOmegaMode = omegaMode;
    this.isPrototype25D = isHighCraftPrototypeHero(heroId);

    const meta = this.profile.visualMetadata;
    const chibi = this.profile.chibiVisual;
    const facingDir = team === 'A' ? 1 : -1;
    const accentNum = parseHexColor(meta.trimColor, 0x38bdf8);

    this.root = scene.add.container(0, chibi.heightOffset + 3);

    this.auraRing = scene.add.ellipse(0, 6, 44, 17, accentNum, 0);
    this.auraRing.setStrokeStyle(2, accentNum, 0.85);
    this.auraRing.setVisible(false);

    this.rigContainer = scene.add.container(0, 0);
    this.rigContainer.setScale(facingDir, 1);

    if (this.isPrototype25D) {
      const texKeys = ensureButterflyTextures(scene, meta);
      const inv = 1 / HIGH_CRAFT_OVERSAMPLE;

      this.groundGlowImage = scene.add.image(0, 15, texKeys.aura);
      this.groundGlowImage.setScale(inv * 0.92);
      this.groundGlowImage.setAlpha(0.85);

      this.ponytailImage = scene.add.image(-8, -19.5, texKeys.ponytail);
      this.ponytailImage.setScale(inv * chibi.headScale);

      this.scarfImage = scene.add.image(-3.5, -5.5, texKeys.scarf);
      this.scarfImage.setScale(inv * chibi.bodyScale);

      this.bodyImage = scene.add.image(0, 1.5, texKeys.body);
      this.bodyImage.setScale(inv * chibi.bodyScale);

      this.weaponContainer = scene.add.container(14, -3);
      this.weaponContainer.setScale(chibi.weaponScale);
      this.weaponImage = scene.add.image(0, 0, texKeys.weapon);
      this.weaponImage.setScale(inv);
      this.weaponContainer.add(this.weaponImage);

      this.headContainer = scene.add.container(0, -17.5);
      this.headContainer.setScale(chibi.headScale);
      this.headImage = scene.add.image(0, 0, texKeys.head);
      this.headImage.setScale(inv);
      this.headContainer.add(this.headImage);

      this.hitFlash = scene.add.ellipse(0, -8, 36, 44, 0xffffff, 0);

      this.rigContainer.add([
        this.ponytailImage,
        this.scarfImage,
        this.bodyImage,
        this.weaponContainer,
        this.headContainer,
        this.hitFlash,
      ]);

      this.root.add([this.groundGlowImage, this.auraRing, this.rigContainer]);
    } else {
      this.backGroup = scene.add.graphics();
      this.bodyGroup = scene.add.graphics();
      this.bodyGroup.setScale(chibi.bodyScale);

      this.weaponContainer = scene.add.container(11, -1);
      this.weaponContainer.setScale(chibi.weaponScale);
      this.weaponGraphic = scene.add.graphics();
      this.weaponContainer.add(this.weaponGraphic);

      this.headContainer = scene.add.container(0, -17);
      this.headContainer.setScale(chibi.headScale);
      this.headGraphic = scene.add.graphics();
      this.headContainer.add(this.headGraphic);

      this.hitFlash = scene.add.ellipse(0, -8, 34, 42, 0xffffff, 0);

      this.rigContainer.add([
        this.backGroup,
        this.bodyGroup,
        this.weaponContainer,
        this.headContainer,
        this.hitFlash,
      ]);

      this.root.add([this.auraRing, this.rigContainer]);
      this.redrawParts(omegaMode);
    }

    this.playAnimation('IDLE');
  }

  public getCurrentAnimation(): ChibiAnimationState {
    return this.currentAnim;
  }

  public syncState(isAlive: boolean, omegaMode?: OmegaMode): void {
    if (this.destroyed) return;
    if (!this.isPrototype25D && omegaMode !== this.lastOmegaMode) {
      this.lastOmegaMode = omegaMode;
      this.redrawParts(omegaMode);
    }

    if (!isAlive && this.currentAnim !== 'DEFEAT') {
      this.playAnimation('DEFEAT');
    } else if (isAlive && this.currentAnim === 'DEFEAT') {
      this.resetPose();
      this.playAnimation('IDLE');
    }
  }

  private redrawParts(omegaMode?: OmegaMode): void {
    if (this.isPrototype25D) return;
    const meta = this.profile.visualMetadata;
    if (this.backGroup) drawChibiBackAccessory(this.backGroup, meta, omegaMode);
    if (this.bodyGroup) drawChibiBody(this.bodyGroup, meta, omegaMode);
    if (this.headGraphic) drawChibiHead(this.headGraphic, meta, omegaMode);
    if (this.weaponGraphic) drawChibiWeapon(this.weaponGraphic, meta, omegaMode);
  }

  private stopActionTweens(): void {
    for (const tw of this.activeTweens) {
      if (tw && tw.isPlaying()) {
        tw.stop();
      }
    }
    this.activeTweens = [];
    if (this.idleTimerTween) {
      this.idleTimerTween.stop();
      this.idleTimerTween = null;
    }
    this.auraRing.setVisible(false);
    this.hitFlash.setAlpha(0);
  }

  private resetPose(): void {
    const facingDir = this.team === 'A' ? 1 : -1;
    const chibi = this.profile.chibiVisual;
    this.rigContainer.setPosition(0, 0);
    this.rigContainer.setRotation(0);
    this.rigContainer.setScale(facingDir, 1);
    this.rigContainer.setAlpha(1);

    if (this.isPrototype25D) {
      const inv = 1 / HIGH_CRAFT_OVERSAMPLE;
      this.headContainer.setPosition(0, -17.5);
      this.headContainer.setRotation(0);
      this.headContainer.setScale(chibi.headScale);
      this.weaponContainer.setPosition(14, -3);
      this.weaponContainer.setRotation(0.32);
      this.bodyImage?.setPosition(0, 1.5);
      this.bodyImage?.setScale(inv * chibi.bodyScale);
      this.ponytailImage?.setPosition(-8, -19.5);
      this.ponytailImage?.setRotation(0);
      this.scarfImage?.setPosition(-3.5, -5.5);
      this.scarfImage?.setRotation(0);
      this.groundGlowImage?.setAlpha(0.85);
      return;
    }

    this.headContainer.setPosition(0, -17);
    this.headContainer.setRotation(0);
    this.headContainer.setScale(chibi.headScale);
    this.weaponContainer.setPosition(11, -1);
    this.weaponContainer.setRotation(0);
    this.bodyGroup?.setScale(chibi.bodyScale);
    this.backGroup?.setPosition(0, 0);
  }

  public playAnimation(
    state: ChibiAnimationState,
    options?: { durationMs?: number }
  ): void {
    if (this.destroyed || !this.scene.sys.isActive()) return;
    const animCfg = this.profile.chibiAnimations[state];
    const duration = options?.durationMs ?? animCfg.durationMs;
    const intensity = animCfg.intensity;
    const facingDir = this.team === 'A' ? 1 : -1;

    this.stopActionTweens();
    this.currentAnim = state;

    if (this.isPrototype25D) {
      this.playPrototype25DAnimation(state, duration, intensity, facingDir);
      return;
    }

    if (state === 'IDLE') {
      this.resetPose();
      const half = Math.round(duration / 2);
      const bodyBob = this.scene.tweens.add({
        targets: [this.headContainer, this.weaponContainer],
        y: `-=${2.2 * intensity}`,
        duration: half,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      const weaponSway = this.scene.tweens.add({
        targets: this.weaponContainer,
        rotation: 0.08 * intensity,
        duration: half + 120,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.activeTweens.push(bodyBob, weaponSway);
      return;
    }

    if (state === 'MOVE') {
      this.resetPose();
      this.rigContainer.setRotation(0.08 * facingDir);
      const hopTween = this.scene.tweens.add({
        targets: this.rigContainer,
        y: -7 * intensity,
        duration: Math.max(80, Math.round(duration / 2)),
        yoyo: true,
        repeat: 2,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'MOVE') {
            this.playAnimation('IDLE');
          }
        },
      });
      this.activeTweens.push(hopTween);
      return;
    }

    if (state === 'BASIC_ATTACK') {
      this.resetPose();
      const lungeTween = this.scene.tweens.add({
        targets: this.rigContainer,
        x: 11 * facingDir * intensity,
        y: -3,
        rotation: 0.14 * facingDir,
        duration: Math.round(duration * 0.45),
        yoyo: true,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'BASIC_ATTACK') {
            this.playAnimation('IDLE');
          }
        },
      });
      const slashTween = this.scene.tweens.add({
        targets: this.weaponContainer,
        rotation: 1.05 * intensity,
        x: 16,
        duration: Math.round(duration * 0.42),
        yoyo: true,
        ease: 'Cubic.easeOut',
      });
      this.activeTweens.push(lungeTween, slashTween);
      return;
    }

    if (state === 'SKILL') {
      this.resetPose();
      this.auraRing.setVisible(true);
      this.auraRing.setScale(0.7);
      this.auraRing.setAlpha(0.95);
      const auraTween = this.scene.tweens.add({
        targets: this.auraRing,
        scaleX: 1.45,
        scaleY: 1.45,
        alpha: 0,
        duration,
        ease: 'Cubic.easeOut',
      });
      const leapTween = this.scene.tweens.add({
        targets: this.rigContainer,
        x: 14 * facingDir * intensity,
        y: -11 * intensity,
        scaleX: facingDir * 1.12,
        scaleY: 1.12,
        duration: Math.round(duration * 0.48),
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'SKILL') {
            this.playAnimation('IDLE');
          }
        },
      });
      const castWeapon = this.scene.tweens.add({
        targets: this.weaponContainer,
        rotation: -0.95,
        y: -7,
        duration: Math.round(duration * 0.45),
        yoyo: true,
        ease: 'Cubic.easeOut',
      });
      this.activeTweens.push(auraTween, leapTween, castWeapon);
      return;
    }

    if (state === 'PASSIVE_EFFECT') {
      this.resetPose();
      this.auraRing.setVisible(true);
      this.auraRing.setScale(0.8);
      this.auraRing.setAlpha(0.95);
      const auraPulse = this.scene.tweens.add({
        targets: this.auraRing,
        scaleX: 1.5,
        scaleY: 1.5,
        alpha: 0,
        duration,
        ease: 'Sine.easeOut',
      });
      const floatUp = this.scene.tweens.add({
        targets: this.rigContainer,
        y: -8 * intensity,
        duration: Math.round(duration * 0.5),
        yoyo: true,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'PASSIVE_EFFECT') {
            this.playAnimation('IDLE');
          }
        },
      });
      this.activeTweens.push(auraPulse, floatUp);
      return;
    }

    if (state === 'HIT') {
      this.resetPose();
      this.hitFlash.setFillStyle(0xfef2f2, 0.85);
      this.hitFlash.setAlpha(0.85);
      const flashTween = this.scene.tweens.add({
        targets: this.hitFlash,
        alpha: 0,
        duration,
        ease: 'Quad.easeOut',
      });
      const recoilTween = this.scene.tweens.add({
        targets: this.rigContainer,
        x: -8 * facingDir * intensity,
        rotation: -0.22 * facingDir,
        scaleX: facingDir * 1.14,
        scaleY: 0.86,
        duration: Math.round(duration * 0.45),
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'HIT') {
            this.playAnimation('IDLE');
          }
        },
      });
      this.activeTweens.push(flashTween, recoilTween);
      return;
    }

    if (state === 'DEFEAT') {
      this.resetPose();
      const collapse = this.scene.tweens.add({
        targets: this.rigContainer,
        y: 9,
        rotation: -1.15 * facingDir,
        scaleX: facingDir * 0.82,
        scaleY: 0.82,
        alpha: 0.42,
        duration,
        ease: 'Cubic.easeOut',
      });
      this.activeTweens.push(collapse);
    }
  }

  private playPrototype25DAnimation(
    state: ChibiAnimationState,
    duration: number,
    intensity: number,
    facingDir: number
  ): void {
    this.resetPose();

    if (state === 'IDLE') {
      const half = Math.round(duration / 2);
      const headFloat = this.scene.tweens.add({
        targets: [this.headContainer, this.ponytailImage],
        y: `-=${2.1 * intensity}`,
        duration: half,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      const scarfSway = this.scene.tweens.add({
        targets: this.scarfImage,
        rotation: -0.14 * intensity,
        y: `-=${1.2 * intensity}`,
        duration: half + 160,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      const ponytailSway = this.scene.tweens.add({
        targets: this.ponytailImage,
        rotation: 0.11 * intensity,
        duration: half + 90,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      const swordIdle = this.scene.tweens.add({
        targets: this.weaponContainer,
        y: `-=${1.8 * intensity}`,
        rotation: 0.34,
        duration: half + 80,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
      this.activeTweens.push(headFloat, scarfSway, ponytailSway, swordIdle);
      return;
    }

    if (state === 'MOVE') {
      this.rigContainer.setRotation(0.11 * facingDir);
      const strideHop = this.scene.tweens.add({
        targets: this.rigContainer,
        y: -8 * intensity,
        duration: Math.max(75, Math.round(duration / 2.2)),
        yoyo: true,
        repeat: 2,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'MOVE') {
            this.playAnimation('IDLE');
          }
        },
      });
      const whip = this.scene.tweens.add({
        targets: [this.scarfImage, this.ponytailImage],
        rotation: -0.26,
        duration: 110,
        yoyo: true,
        repeat: 2,
        ease: 'Sine.easeInOut',
      });
      this.activeTweens.push(strideHop, whip);
      return;
    }

    if (state === 'BASIC_ATTACK') {
      // Sát thủ lao tới chém chéo bằng Đoản Kiếm Anh Đào
      const lunge = this.scene.tweens.add({
        targets: this.rigContainer,
        x: 13 * facingDir * intensity,
        y: -3,
        rotation: 0.16 * facingDir,
        duration: Math.round(duration * 0.42),
        yoyo: true,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'BASIC_ATTACK') {
            this.playAnimation('IDLE');
          }
        },
      });
      const swordSlash = this.scene.tweens.add({
        targets: this.weaponContainer,
        x: 18,
        y: -6,
        rotation: 1.55 * intensity,
        duration: Math.round(duration * 0.38),
        yoyo: true,
        ease: 'Cubic.easeOut',
      });
      const trailWhip = this.scene.tweens.add({
        targets: [this.scarfImage, this.ponytailImage],
        rotation: -0.35,
        duration: Math.round(duration * 0.45),
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      this.activeTweens.push(lunge, swordSlash, trailWhip);
      return;
    }

    if (state === 'SKILL') {
      // Kiếm Vũ Bóng Đêm: hạ trọng tâm -> bật nhảy tung nhát chém kép sắc lẹm
      this.auraRing.setVisible(true);
      this.auraRing.setScale(0.75);
      this.auraRing.setAlpha(0.95);
      const auraPulse = this.scene.tweens.add({
        targets: this.auraRing,
        scaleX: 1.65,
        scaleY: 1.65,
        alpha: 0,
        duration,
        ease: 'Cubic.easeOut',
      });
      const leapDance = this.scene.tweens.add({
        targets: this.rigContainer,
        x: 17 * facingDir * intensity,
        y: -13 * intensity,
        scaleX: facingDir * 1.14,
        scaleY: 1.14,
        rotation: 0.14 * facingDir,
        duration: Math.round(duration * 0.44),
        yoyo: true,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'SKILL') {
            this.playAnimation('IDLE');
          }
        },
      });
      const bladeSpin = this.scene.tweens.add({
        targets: this.weaponContainer,
        x: 17,
        y: -9,
        rotation: -2.2,
        duration: Math.round(duration * 0.45),
        yoyo: true,
        ease: 'Cubic.easeOut',
      });
      const scarfFlare = this.scene.tweens.add({
        targets: [this.scarfImage, this.ponytailImage],
        rotation: -0.42,
        duration: Math.round(duration * 0.48),
        yoyo: true,
        ease: 'Quad.easeOut',
      });
      this.activeTweens.push(auraPulse, leapDance, bladeSpin, scarfFlare);
      return;
    }

    if (state === 'PASSIVE_EFFECT') {
      this.auraRing.setVisible(true);
      this.auraRing.setScale(0.8);
      this.auraRing.setAlpha(0.95);
      const auraPulse = this.scene.tweens.add({
        targets: this.auraRing,
        scaleX: 1.6,
        scaleY: 1.6,
        alpha: 0,
        duration,
        ease: 'Sine.easeOut',
      });
      const surge = this.scene.tweens.add({
        targets: this.rigContainer,
        y: -10 * intensity,
        duration: Math.round(duration * 0.48),
        yoyo: true,
        ease: 'Sine.easeInOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'PASSIVE_EFFECT') {
            this.playAnimation('IDLE');
          }
        },
      });
      this.activeTweens.push(auraPulse, surge);
      return;
    }

    if (state === 'HIT') {
      this.hitFlash.setFillStyle(0xfef2f2, 0.85);
      this.hitFlash.setAlpha(0.85);
      const flashTween = this.scene.tweens.add({
        targets: this.hitFlash,
        alpha: 0,
        duration,
        ease: 'Quad.easeOut',
      });
      const recoil = this.scene.tweens.add({
        targets: this.rigContainer,
        x: -9 * facingDir * intensity,
        rotation: -0.22 * facingDir,
        scaleX: facingDir * 1.12,
        scaleY: 0.88,
        duration: Math.round(duration * 0.44),
        yoyo: true,
        ease: 'Quad.easeOut',
        onComplete: () => {
          if (!this.destroyed && this.currentAnim === 'HIT') {
            this.playAnimation('IDLE');
          }
        },
      });
      this.activeTweens.push(flashTween, recoil);
      return;
    }

    if (state === 'DEFEAT') {
      this.groundGlowImage?.setAlpha(0.15);
      const collapse = this.scene.tweens.add({
        targets: this.rigContainer,
        y: 9,
        rotation: -1.15 * facingDir,
        scaleX: facingDir * 0.82,
        scaleY: 0.82,
        alpha: 0.42,
        duration,
        ease: 'Cubic.easeOut',
      });
      this.activeTweens.push(collapse);
    }
  }

  public destroy(): void {
    this.destroyed = true;
    this.stopActionTweens();
    this.root.destroy();
  }
}
