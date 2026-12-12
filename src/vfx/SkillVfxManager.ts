import Phaser from 'phaser';
import {
  ButterflyBasicPlayInput,
  ButterflySkillPlayInput,
  DEFAULT_VFX_BUDGET,
  SkillVfxDescriptor,
  VfxActionCategory,
  VfxBudgetConfig,
  VfxPoint,
} from './types/vfx.types';

const BUTTERFLY_VFX_DESCRIPTORS: Record<
  Extract<VfxActionCategory, 'BASIC_ATTACK' | 'SKILL' | 'PASSIVE'>,
  SkillVfxDescriptor
> = {
  BASIC_ATTACK: {
    heroId: 'butterfly',
    category: 'BASIC_ATTACK',
    phases: ['CAST', 'IMPACT', 'END'],
    primaryColor: 0x38bdf8,
    secondaryColor: 0xe0f2fe,
    accentColor: 0xf472b6,
    particleBudget: 6,
    totalDurationMs: 260,
  },
  SKILL: {
    heroId: 'butterfly',
    category: 'SKILL',
    phases: ['CAST', 'PROJECTILE', 'IMPACT', 'END'],
    primaryColor: 0xf472b6,
    secondaryColor: 0x38bdf8,
    accentColor: 0xfef08a,
    particleBudget: 18,
    totalDurationMs: 600,
  },
  PASSIVE: {
    heroId: 'butterfly',
    category: 'PASSIVE',
    phases: ['CAST', 'STATUS', 'END'],
    primaryColor: 0xfbbf24,
    secondaryColor: 0x38bdf8,
    accentColor: 0xfef08a,
    particleBudget: 8,
    totalDurationMs: 420,
  },
};

export class SkillVfxManager {
  private readonly scene: Phaser.Scene | null;
  private readonly budget: VfxBudgetConfig;
  private activeParticles = 0;
  private activeNodes = new Set<Phaser.GameObjects.GameObject>();
  private destroyed = false;

  constructor(scene: Phaser.Scene | null, budget: VfxBudgetConfig = DEFAULT_VFX_BUDGET) {
    this.scene = scene;
    this.budget = budget;
  }

  public static getDescriptor(
    heroId: string,
    category: Extract<VfxActionCategory, 'BASIC_ATTACK' | 'SKILL' | 'PASSIVE'>
  ): SkillVfxDescriptor {
    if (heroId === 'butterfly') {
      return BUTTERFLY_VFX_DESCRIPTORS[category];
    }
    return {
      heroId,
      category,
      phases: category === 'SKILL' ? ['CAST', 'IMPACT', 'END'] : ['IMPACT', 'END'],
      primaryColor: category === 'SKILL' ? 0xf59e0b : 0x38bdf8,
      secondaryColor: 0xfef08a,
      accentColor: 0xffffff,
      particleBudget: category === 'SKILL' ? 10 : 5,
      totalDurationMs: category === 'SKILL' ? 380 : 220,
    };
  }

  public getActiveParticleCount(): number {
    return this.activeParticles;
  }

  public getMaxParticles(): number {
    return this.budget.maxConcurrentParticles;
  }

  public allocateParticleSlots(desired: number): number {
    const remaining = Math.max(0, this.budget.maxConcurrentParticles - this.activeParticles);
    const granted = Math.min(Math.max(0, desired), remaining);
    this.activeParticles += granted;
    return granted;
  }

  public releaseParticleSlots(count: number): void {
    this.activeParticles = Math.max(0, this.activeParticles - Math.max(0, count));
  }

  private trackNode<T extends Phaser.GameObjects.GameObject>(node: T): T {
    this.activeNodes.add(node);
    return node;
  }

  private disposeNode(node: Phaser.GameObjects.GameObject | null | undefined): void {
    if (!node) return;
    this.activeNodes.delete(node);
    if (node.scene) {
      node.destroy();
    }
  }

  private getActiveScene(): Phaser.Scene | null {
    if (this.destroyed || !this.scene || !this.scene.sys.isActive()) {
      return null;
    }
    return this.scene;
  }

  public playMoveStepDust(pos: VfxPoint, color = 0x7dd3fc): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const slots = this.allocateParticleSlots(3);
    if (slots === 0) return;

    const g = this.trackNode(scene.add.graphics().setDepth(45));
    for (let i = 0; i < slots; i++) {
      const ox = (i - 1) * 7;
      const oy = 11 + (i % 2) * 3;
      g.fillStyle(color, 0.55);
      g.fillCircle(pos.x + ox, pos.y + oy, 2.8 - i * 0.3);
    }

    scene.tweens.add({
      targets: g,
      alpha: 0,
      y: -6,
      duration: 240,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.releaseParticleSlots(slots);
        this.disposeNode(g);
      },
    });
  }

  public playButterflyBasicAttack(input: ButterflyBasicPlayInput): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const { attackerPos, targetPos } = input;
    const descriptor = SkillVfxManager.getDescriptor('butterfly', 'BASIC_ATTACK');
    const angle = Math.atan2(targetPos.y - attackerPos.y, targetPos.x - attackerPos.x);

    // Phase 1: CAST — tia sáng lưỡi đoản kiếm
    const castG = this.trackNode(scene.add.graphics().setDepth(58));
    castG.setPosition(attackerPos.x, attackerPos.y - 10);
    castG.lineStyle(2.5, descriptor.secondaryColor, 0.95);
    castG.lineBetween(-8, 0, 8, 0);
    castG.lineBetween(0, -8, 0, 8);
    castG.fillStyle(descriptor.primaryColor, 0.85);
    castG.fillCircle(0, 0, 4);

    scene.tweens.add({
      targets: castG,
      scaleX: 1.5,
      scaleY: 1.5,
      alpha: 0,
      duration: 120,
      ease: 'Cubic.easeOut',
      onComplete: () => this.disposeNode(castG),
    });

    // Phase 2: IMPACT — vòng cung chém kiếm đơn sắc nét tại mục tiêu
    scene.time.delayedCall(60, () => {
      const liveScene = this.getActiveScene();
      if (!liveScene) return;

      const slashG = this.trackNode(liveScene.add.graphics().setDepth(62));
      slashG.setPosition(targetPos.x, targetPos.y - 8);
      slashG.setRotation(angle - 0.35);

      // Lưỡi chém ngoài (cyan rực)
      slashG.lineStyle(5, descriptor.primaryColor, 0.95);
      slashG.beginPath();
      slashG.arc(0, 0, 26, -1.05, 1.05, false);
      slashG.strokePath();

      // Lõi lưỡi chém trắng sáng
      slashG.lineStyle(2.4, descriptor.secondaryColor, 1);
      slashG.beginPath();
      slashG.arc(0, 0, 25, -0.9, 0.9, false);
      slashG.strokePath();

      // Điểm nhấn cánh anh đào
      slashG.lineStyle(1.8, descriptor.accentColor, 0.9);
      slashG.beginPath();
      slashG.arc(0, 0, 19, -0.7, 0.7, false);
      slashG.strokePath();

      liveScene.tweens.add({
        targets: slashG,
        rotation: angle + 0.55,
        scaleX: 1.18,
        scaleY: 1.18,
        alpha: 0,
        duration: 190,
        ease: 'Cubic.easeOut',
        onComplete: () => this.disposeNode(slashG),
      });

      this.spawnSparkBurst(
        { x: targetPos.x, y: targetPos.y - 8 },
        descriptor.particleBudget,
        [descriptor.secondaryColor, descriptor.primaryColor, descriptor.accentColor],
        24,
        210
      );
    });
  }

  public playButterflySkill(input: ButterflySkillPlayInput): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const { casterPos, dashFromPos, dashToPos, targetPos } = input;
    const descriptor = SkillVfxManager.getDescriptor('butterfly', 'SKILL');

    // Phase 1: CAST — vòng ấn sát thủ & sương bóng đêm quanh Butterfly
    const castRing = this.trackNode(scene.add.graphics().setDepth(54));
    castRing.setPosition(casterPos.x, casterPos.y + 8);
    castRing.fillStyle(0x0f172a, 0.45);
    castRing.fillEllipse(0, 0, 56, 22);
    castRing.lineStyle(2.4, descriptor.secondaryColor, 0.95);
    castRing.strokeEllipse(0, 0, 56, 22);
    castRing.lineStyle(1.8, descriptor.primaryColor, 0.9);
    castRing.strokeEllipse(0, 0, 42, 16);

    scene.tweens.add({
      targets: castRing,
      scaleX: 1.45,
      scaleY: 1.45,
      alpha: 0,
      duration: 240,
      ease: 'Cubic.easeOut',
      onComplete: () => this.disposeNode(castRing),
    });

    // Phase 2: PROJECTILE / DASH — tàn ảnh bóng đêm nếu có lướt áp sát
    if (dashFromPos && dashToPos) {
      const dist = Math.hypot(dashToPos.x - dashFromPos.x, dashToPos.y - dashFromPos.y);
      if (dist > 8) {
        this.spawnDashAfterimages(dashFromPos, dashToPos, descriptor.secondaryColor, descriptor.primaryColor);
      }
    } else {
      this.spawnDashStreak(casterPos, targetPos, descriptor.secondaryColor);
    }

    // Phase 3: IMPACT — Kiếm Vũ Bóng Đêm: hai đường chém chữ X anh đào + cyan + sóng xung kích
    scene.time.delayedCall(90, () => {
      const liveScene = this.getActiveScene();
      if (!liveScene) return;
      const impactCenter = { x: targetPos.x, y: targetPos.y - 8 };

      // Sóng xung kích trên mặt đất
      const shock = this.trackNode(liveScene.add.graphics().setDepth(56));
      shock.setPosition(targetPos.x, targetPos.y + 8);
      shock.lineStyle(3, descriptor.primaryColor, 0.95);
      shock.strokeEllipse(0, 0, 38, 16);
      shock.lineStyle(2, descriptor.secondaryColor, 0.9);
      shock.strokeEllipse(0, 0, 26, 11);

      liveScene.tweens.add({
        targets: shock,
        scaleX: 2.1,
        scaleY: 2.1,
        alpha: 0,
        duration: 320,
        ease: 'Cubic.easeOut',
        onComplete: () => this.disposeNode(shock),
      });

      // Nhát chém 1: Vòng cung Sakura Hồng rực
      this.spawnCrescentArc(impactCenter, -0.75, 0.65, 34, descriptor.primaryColor, 0xfdf2f8, 280);

      // Nhát chém 2 (trễ 45ms): Vòng cung Băng Cyan giao cắt tạo Kiếm Vũ
      liveScene.time.delayedCall(45, () => {
        const innerScene = this.getActiveScene();
        if (!innerScene) return;
        this.spawnCrescentArc(impactCenter, 2.35, 0.75, 36, descriptor.secondaryColor, 0xffffff, 280);

        const star = this.trackNode(innerScene.add.graphics().setDepth(64));
        star.setPosition(impactCenter.x, impactCenter.y);
        star.fillStyle(0xffffff, 0.95);
        star.fillCircle(0, 0, 6.5);
        star.lineStyle(3, descriptor.primaryColor, 0.95);
        star.lineBetween(-22, -22, 22, 22);
        star.lineBetween(-22, 22, 22, -22);
        star.lineStyle(2, descriptor.secondaryColor, 1);
        star.lineBetween(-26, 0, 26, 0);
        star.lineBetween(0, -26, 0, 26);

        innerScene.tweens.add({
          targets: star,
          scaleX: 1.5,
          scaleY: 1.5,
          alpha: 0,
          duration: 240,
          ease: 'Cubic.easeOut',
          onComplete: () => this.disposeNode(star),
        });
      });

      // Phase 4: END — Cánh hoa anh đào & tia năng lượng tỏa ra rồi tự hủy sạch sẽ
      this.spawnSakuraPetalsAndSparks(
        impactCenter,
        descriptor.particleBudget,
        descriptor.primaryColor,
        descriptor.secondaryColor
      );
    });
  }

  public playButterflyPassive(pos: VfxPoint): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const descriptor = SkillVfxManager.getDescriptor('butterfly', 'PASSIVE');

    const ring = this.trackNode(scene.add.graphics().setDepth(58));
    ring.setPosition(pos.x, pos.y + 6);
    ring.lineStyle(2.5, descriptor.primaryColor, 0.95);
    ring.strokeEllipse(0, 0, 44, 18);
    ring.lineStyle(2, descriptor.secondaryColor, 0.9);
    ring.lineBetween(-10, -24, 0, -34);
    ring.lineBetween(0, -34, 10, -24);
    ring.lineBetween(-7, -17, 0, -25);
    ring.lineBetween(0, -25, 7, -17);

    scene.tweens.add({
      targets: ring,
      y: pos.y - 10,
      scaleX: 1.35,
      scaleY: 1.35,
      alpha: 0,
      duration: descriptor.totalDurationMs,
      ease: 'Cubic.easeOut',
      onComplete: () => this.disposeNode(ring),
    });

    this.spawnSparkBurst(
      { x: pos.x, y: pos.y - 14 },
      descriptor.particleBudget,
      [descriptor.primaryColor, descriptor.secondaryColor, 0xffffff],
      28,
      360
    );
  }

  public playGenericAttackHit(from: VfxPoint, to: VfxPoint, color: number, isSkill: boolean): void {
    const scene = this.getActiveScene();
    if (!scene) return;

    const g = this.trackNode(scene.add.graphics().setDepth(60));
    if (from.x !== to.x || from.y !== to.y) {
      g.lineStyle(isSkill ? 3.5 : 2.5, color, 0.85);
      g.lineBetween(from.x, from.y - 8, to.x, to.y - 8);
    }
    g.lineStyle(2.5, color, 0.95);
    g.strokeCircle(to.x, to.y - 8, isSkill ? 20 : 14);
    g.fillStyle(0xfef08a, 0.85);
    g.fillCircle(to.x, to.y - 8, isSkill ? 9 : 6);

    scene.tweens.add({
      targets: g,
      alpha: 0,
      duration: isSkill ? 260 : 190,
      ease: 'Quad.easeOut',
      onComplete: () => this.disposeNode(g),
    });

    this.spawnSparkBurst(
      { x: to.x, y: to.y - 8 },
      isSkill ? 8 : 4,
      [color, 0xfef08a, 0xffffff],
      isSkill ? 24 : 16,
      200
    );
  }

  public playSupportPulse(pos: VfxPoint, color: number): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const g = this.trackNode(scene.add.graphics().setDepth(58));
    g.setPosition(pos.x, pos.y + 4);
    g.lineStyle(2.2, color, 0.9);
    g.strokeEllipse(0, 0, 42, 16);

    scene.tweens.add({
      targets: g,
      y: pos.y - 12,
      scaleX: 1.3,
      scaleY: 1.3,
      alpha: 0,
      duration: 340,
      ease: 'Sine.easeOut',
      onComplete: () => this.disposeNode(g),
    });
  }

  private spawnCrescentArc(
    center: VfxPoint,
    startRotation: number,
    sweepDelta: number,
    radius: number,
    outerColor: number,
    coreColor: number,
    durationMs: number
  ): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const arcG = this.trackNode(scene.add.graphics().setDepth(63));
    arcG.setPosition(center.x, center.y);
    arcG.setRotation(startRotation);

    arcG.lineStyle(7.5, outerColor, 0.95);
    arcG.beginPath();
    arcG.arc(0, 0, radius, -1.15, 1.15, false);
    arcG.strokePath();

    arcG.lineStyle(3.0, coreColor, 1);
    arcG.beginPath();
    arcG.arc(0, 0, radius - 1, -0.95, 0.95, false);
    arcG.strokePath();

    scene.tweens.add({
      targets: arcG,
      rotation: startRotation + sweepDelta,
      scaleX: 1.22,
      scaleY: 1.22,
      alpha: 0,
      duration: durationMs,
      ease: 'Cubic.easeOut',
      onComplete: () => this.disposeNode(arcG),
    });
  }

  private spawnDashAfterimages(
    from: VfxPoint,
    to: VfxPoint,
    cyanColor: number,
    sakuraColor: number
  ): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    this.spawnDashStreak(from, to, cyanColor);

    const dashAngle = Math.atan2(to.y - from.y, to.x - from.x);
    const steps = Math.min(2, this.budget.maxAfterimagesPerDash);
    for (let i = 1; i <= steps; i++) {
      const frac = i / (steps + 1);
      const gx = from.x + (to.x - from.x) * frac;
      const gy = from.y + (to.y - from.y) * frac;
      const accent = i % 2 === 0 ? sakuraColor : cyanColor;

      const ghost = this.trackNode(scene.add.graphics().setDepth(48));
      ghost.setPosition(gx, gy - 8);
      ghost.setRotation(dashAngle);

      // Bóng lướt dạng mũi tên sát thủ thuôn gọn + vệt gió đôi
      ghost.fillStyle(0x0f172a, 0.52);
      ghost.fillTriangle(18, 0, -14, -10, -8, 0);
      ghost.fillTriangle(18, 0, -8, 0, -14, 10);
      ghost.lineStyle(2, accent, 0.9);
      ghost.lineBetween(-16, -9, 16, 0);
      ghost.lineBetween(-16, 9, 16, 0);
      ghost.lineStyle(1.8, cyanColor, 0.85);
      ghost.lineBetween(-22, -5, -12, 0);
      ghost.lineBetween(-12, 0, -22, 5);

      scene.tweens.add({
        targets: ghost,
        alpha: 0,
        scaleX: 1.15,
        scaleY: 0.72,
        delay: (i - 1) * 35,
        duration: 210,
        ease: 'Quad.easeOut',
        onComplete: () => this.disposeNode(ghost),
      });
    }
  }

  private spawnDashStreak(from: VfxPoint, to: VfxPoint, color: number): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const streak = this.trackNode(scene.add.graphics().setDepth(52));
    streak.lineStyle(3.5, color, 0.85);
    streak.lineBetween(from.x, from.y - 10, to.x, to.y - 10);
    streak.lineStyle(1.6, 0xf472b6, 0.85);
    streak.lineBetween(from.x, from.y - 4, to.x, to.y - 4);

    scene.tweens.add({
      targets: streak,
      alpha: 0,
      duration: 210,
      ease: 'Cubic.easeOut',
      onComplete: () => this.disposeNode(streak),
    });
  }

  private spawnSparkBurst(
    origin: VfxPoint,
    desiredCount: number,
    palette: number[],
    radius: number,
    durationMs: number
  ): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const count = this.allocateParticleSlots(desiredCount);
    if (count === 0) return;

    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (i % 2) * 0.22;
      const dist = radius * (0.65 + (i % 3) * 0.25);
      const clr = palette[i % palette.length];
      const dot = this.trackNode(
        scene.add.circle(origin.x, origin.y, i % 2 === 0 ? 3.2 : 2.2, clr, 0.95).setDepth(65)
      );

      scene.tweens.add({
        targets: dot,
        x: origin.x + Math.cos(ang) * dist,
        y: origin.y + Math.sin(ang) * dist * 0.82,
        scaleX: 0.2,
        scaleY: 0.2,
        alpha: 0,
        duration: durationMs,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          this.releaseParticleSlots(1);
          this.disposeNode(dot);
        },
      });
    }
  }

  private spawnSakuraPetalsAndSparks(
    origin: VfxPoint,
    desiredCount: number,
    sakuraColor: number,
    cyanColor: number
  ): void {
    const scene = this.getActiveScene();
    if (!scene) return;
    const count = this.allocateParticleSlots(desiredCount);
    if (count === 0) return;

    for (let i = 0; i < count; i++) {
      const isPetal = i % 2 === 0;
      const ang = (Math.PI * 2 * i) / count + 0.15;
      const spread = isPetal ? 34 + (i % 3) * 8 : 24 + (i % 2) * 10;
      const clr = isPetal ? (i % 4 === 0 ? 0xfbcfe8 : sakuraColor) : i % 3 === 0 ? 0xffffff : cyanColor;

      const mote = this.trackNode(
        isPetal
          ? scene.add.ellipse(origin.x, origin.y, 7, 3.6, clr, 0.95).setDepth(65)
          : scene.add.circle(origin.x, origin.y, 2.4, clr, 0.95).setDepth(66)
      );
      if (isPetal) {
        mote.setRotation(ang);
      }

      scene.tweens.add({
        targets: mote,
        x: origin.x + Math.cos(ang) * spread,
        y: origin.y + Math.sin(ang) * spread * 0.78 + (isPetal ? 8 : -4),
        rotation: isPetal ? ang + 1.8 : 0,
        scaleX: isPetal ? 0.55 : 0.15,
        scaleY: isPetal ? 0.55 : 0.15,
        alpha: 0,
        duration: isPetal ? 430 : 280,
        ease: 'Cubic.easeOut',
        onComplete: () => {
          this.releaseParticleSlots(1);
          this.disposeNode(mote);
        },
      });
    }
  }

  public destroy(): void {
    this.destroyed = true;
    for (const node of this.activeNodes) {
      if (node.scene) {
        node.destroy();
      }
    }
    this.activeNodes.clear();
    this.activeParticles = 0;
  }
}
