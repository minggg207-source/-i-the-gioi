import Phaser from 'phaser';
import { OmegaMode, TeamId } from '../../engine/types/battle.types';
import { VisualResolver } from '../VisualResolver';
import { ChibiAnimationState, HeroVisualProfile } from '../types/visual.types';
import { ensureToyTextures, HIGH_CRAFT_OVERSAMPLE, ToyTextureKeys } from './ChibiTextureBaker';
import { getToyPersonality, ToyPersonality } from './toyPersonality';

const INV = 1 / HIGH_CRAFT_OVERSAMPLE;
const HEAD_Y = -19;
const WEAPON_X = 18;
const WEAPON_Y = 2;

export class ChibiSpriteRig {
  public readonly root: Phaser.GameObjects.Container;
  public readonly rigContainer: Phaser.GameObjects.Container;

  // Các lớp "đồ chơi": đế đứng yên, phần còn lại nằm trong rigContainer
  private readonly baseImage: Phaser.GameObjects.Image;
  private readonly backImage: Phaser.GameObjects.Image;
  private readonly bodyImage: Phaser.GameObjects.Image;
  private readonly headImage: Phaser.GameObjects.Image;
  private readonly weaponImage: Phaser.GameObjects.Image;
  private readonly companionImage: Phaser.GameObjects.Image;

  private readonly weaponContainer: Phaser.GameObjects.Container;
  private readonly headContainer: Phaser.GameObjects.Container;
  private readonly toy: ToyPersonality;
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
    this.toy = getToyPersonality(heroId);

    const meta = this.profile.visualMetadata;
    const chibi = this.profile.chibiVisual;
    const facingDir = team === 'A' ? 1 : -1;
    const accentNum = Phaser.Display.Color.HexStringToColor(meta.trimColor).color;
    const keys = ensureToyTextures(scene, heroId, meta, omegaMode);
    const image = (x: number, y: number, key: string, scale = 1) =>
      scene.add.image(x, y, key).setScale(INV * scale);

    // Thu nhẹ để mũ cao không đè lên tên nhân vật
    this.root = scene.add.container(0, chibi.heightOffset + 3).setScale(0.92);

    this.auraRing = scene.add.ellipse(0, 8, 46, 17, accentNum, 0);
    this.auraRing.setStrokeStyle(2, accentNum, 0.85);
    this.auraRing.setVisible(false);

    this.rigContainer = scene.add.container(0, 0);
    this.rigContainer.setScale(facingDir, 1);

    this.baseImage = image(0, 13, keys.base);
    this.backImage = image(0, 0, keys.back);
    this.bodyImage = image(0, 0, keys.body, chibi.bodyScale);

    this.weaponContainer = scene.add.container(WEAPON_X, WEAPON_Y);
    this.weaponContainer.setScale(chibi.weaponScale);
    this.weaponImage = image(0, 0, keys.weapon);
    this.weaponContainer.add(this.weaponImage);

    this.headContainer = scene.add.container(0, HEAD_Y);
    this.headContainer.setScale(chibi.headScale);
    this.headImage = image(0, 0, keys.head);
    this.headContainer.add(this.headImage);

    this.companionImage = image(-23 * facingDir, -27, keys.companion);

    this.hitFlash = scene.add.ellipse(0, -8, 36, 44, 0xffffff, 0);

    this.rigContainer.add([
      this.backImage,
      this.bodyImage,
      this.headContainer,
      this.weaponContainer,
      this.hitFlash,
    ]);
    this.root.add([this.baseImage, this.auraRing, this.rigContainer, this.companionImage]);

    this.playAnimation('IDLE');
  }

  public getCurrentAnimation(): ChibiAnimationState {
    return this.currentAnim;
  }

  public syncState(isAlive: boolean, omegaMode?: OmegaMode): void {
    if (this.destroyed) return;
    if (omegaMode !== this.lastOmegaMode) {
      this.lastOmegaMode = omegaMode;
      this.applyTextures(
        ensureToyTextures(this.scene, this.heroId, this.profile.visualMetadata, omegaMode)
      );
    }

    if (!isAlive && this.currentAnim !== 'DEFEAT') {
      this.playAnimation('DEFEAT');
    } else if (isAlive && this.currentAnim === 'DEFEAT') {
      this.resetPose();
      this.playAnimation('IDLE');
    }
  }

  private applyTextures(keys: ToyTextureKeys): void {
    this.baseImage.setTexture(keys.base);
    this.backImage.setTexture(keys.back);
    this.bodyImage.setTexture(keys.body);
    this.headImage.setTexture(keys.head);
    this.weaponImage.setTexture(keys.weapon);
    this.companionImage.setTexture(keys.companion);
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

    this.headContainer.setPosition(0, HEAD_Y);
    this.headContainer.setRotation(this.toy.headTilt);
    this.headContainer.setScale(chibi.headScale);
    this.weaponContainer.setPosition(WEAPON_X, WEAPON_Y);
    this.weaponContainer.setRotation(0);
    this.bodyImage.setScale(INV * chibi.bodyScale);
    this.backImage.setPosition(0, 0);
    this.backImage.setRotation(0);
    this.companionImage.setPosition(-23 * facingDir, -27);
    this.companionImage.setAlpha(1);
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

    if (state === 'IDLE') {
      this.resetPose();
      // Nhịp đứng yên theo cá tính từng nhân vật
      const half = Math.round((duration / 2) * this.toy.tempo);
      const lift = 1.8 * intensity * this.toy.bounce;
      const loop = { yoyo: true, repeat: -1, ease: 'Sine.easeInOut' };
      this.activeTweens.push(
        this.scene.tweens.add({
          targets: [this.headContainer, this.weaponContainer],
          y: `-=${lift}`,
          duration: half,
          ...loop,
        }),
        this.scene.tweens.add({
          targets: this.headContainer,
          rotation: this.toy.headTilt * 0.35,
          duration: half * 2,
          ...loop,
        }),
        this.scene.tweens.add({
          targets: this.weaponContainer,
          rotation: 0.08 * intensity * this.toy.bounce,
          duration: half + 120,
          ...loop,
        }),
        this.scene.tweens.add({
          targets: this.companionImage,
          y: `-=${4 * this.toy.bounce}`,
          duration: Math.round(half * 1.3),
          ...loop,
        })
      );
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
      this.companionImage.setAlpha(0.25);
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
