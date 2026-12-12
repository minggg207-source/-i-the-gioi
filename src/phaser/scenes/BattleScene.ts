import Phaser from 'phaser';
import { GridMapSystem } from '../../engine/systems/GridMapSystem';
import { TurnManager } from '../../engine/systems/TurnManager';
import {
  BattleEvent,
  BattleState,
  GridCoord,
  SummonEntity,
  UnitInstance,
} from '../../engine/types/battle.types';
import { SkillVfxManager } from '../../vfx/SkillVfxManager';
import { ChibiSpriteRig } from '../../visual/renderers/ChibiSpriteRig';

export interface SceneVisualPayload {
  state: BattleState;
  reachableKeys: string[];
  reachablePaths: Record<string, GridCoord[]>;
  validSkillKeys: string[];
  validBasicTargetIds: string[];
  validPassiveKeys: string[];
  events: BattleEvent[];
}

export interface BattleSceneCallbacks {
  onTileClick: (row: number, col: number) => void;
  onTileHover: (coord: GridCoord | null) => void;
}

interface UnitTokenDisplay {
  container: Phaser.GameObjects.Container;
  shadow: Phaser.GameObjects.Ellipse;
  turnHalo: Phaser.GameObjects.Ellipse;
  selectionRing: Phaser.GameObjects.Ellipse;
  chibiRig: ChibiSpriteRig;
  nameText: Phaser.GameObjects.Text;
  hpBg: Phaser.GameObjects.Rectangle;
  hpFill: Phaser.GameObjects.Rectangle;
  shieldFill: Phaser.GameObjects.Rectangle;
  hpLabel: Phaser.GameObjects.Text;
  badgeContainer: Phaser.GameObjects.Container;
  badgeBg: Phaser.GameObjects.Arc;
  badgeText: Phaser.GameObjects.Text;
  speedBadge: Phaser.GameObjects.Text;
  statusTag: Phaser.GameObjects.Text;
}

interface SummonTokenDisplay {
  container: Phaser.GameObjects.Container;
  body: Phaser.GameObjects.Polygon;
  hpLabel: Phaser.GameObjects.Text;
}

const CANVAS_W = 920;
const CANVAS_H = 440;
const ROW_Y_BOUNDS = [76, 168, 270, 384]; // 3 hàng có chiều cao tăng dần để tạo phối cảnh hơi nghiêng
const ROW_HALF_WIDTHS = [372, 398, 424, 448]; // Độ mở rộng hình thang từ trên xuống dưới
const CENTER_X = CANVAS_W / 2;

export class BattleScene extends Phaser.Scene {
  private callbacks: BattleSceneCallbacks;
  private payload: SceneVisualPayload | null = null;
  private hoveredTile: GridCoord | null = null;

  private arenaFloorGraphics!: Phaser.GameObjects.Graphics;
  private tileGraphics!: Phaser.GameObjects.Graphics;
  private obstacleGraphics!: Phaser.GameObjects.Graphics;
  private pathGraphics!: Phaser.GameObjects.Graphics;
  private coordLabelsGroup!: Phaser.GameObjects.Group;
  private vfxManager!: SkillVfxManager;
  private tokenMap = new Map<string, UnitTokenDisplay>();
  private summonMap = new Map<string, SummonTokenDisplay>();
  private sceneReady = false;

  constructor(callbacks: BattleSceneCallbacks) {
    super({ key: 'BattleScene' });
    this.callbacks = callbacks;
  }

  public updateCallbacks(callbacks: BattleSceneCallbacks): void {
    this.callbacks = callbacks;
  }

  public create(): void {
    this.cameras.main.setBackgroundColor('#090e1c');

    this.arenaFloorGraphics = this.add.graphics().setDepth(1);
    this.tileGraphics = this.add.graphics().setDepth(5);
    this.pathGraphics = this.add.graphics().setDepth(9);
    this.obstacleGraphics = this.add.graphics().setDepth(12);
    this.coordLabelsGroup = this.add.group();
    this.vfxManager = new SkillVfxManager(this);

    this.drawCoordinateLabels();

    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      const coord = this.pointerToCoord(pointer.x, pointer.y);
      const changed =
        coord?.row !== this.hoveredTile?.row || coord?.col !== this.hoveredTile?.col;
      if (changed) {
        this.hoveredTile = coord;
        this.callbacks.onTileHover(coord);
        this.renderBoardHighlights();
      }
    });

    this.input.on('pointerout', () => {
      if (this.hoveredTile !== null) {
        this.hoveredTile = null;
        this.callbacks.onTileHover(null);
        this.renderBoardHighlights();
      }
    });

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      const coord = this.pointerToCoord(pointer.x, pointer.y);
      if (coord) {
        this.callbacks.onTileClick(coord.row, coord.col);
      }
    });

    this.events.once('shutdown', () => {
      this.vfxManager?.destroy();
    });

    this.sceneReady = true;
    if (this.payload) {
      this.applyPayload(this.payload);
    }
  }

  public syncPayload(nextPayload: SceneVisualPayload): void {
    this.payload = nextPayload;
    if (!this.sceneReady || !this.sys.isActive()) return;
    this.applyPayload(nextPayload);
  }

  private getTileQuad(row: number, col: number): {
    tl: { x: number; y: number };
    tr: { x: number; y: number };
    br: { x: number; y: number };
    bl: { x: number; y: number };
    center: { x: number; y: number };
  } {
    const cols = 8;
    const yTop = ROW_Y_BOUNDS[row];
    const yBot = ROW_Y_BOUNDS[row + 1];
    const hwTop = ROW_HALF_WIDTHS[row];
    const hwBot = ROW_HALF_WIDTHS[row + 1];

    const t0 = col / cols;
    const t1 = (col + 1) / cols;
    const inset = 0.028;
    const u0 = t0 + inset * (t1 - t0);
    const u1 = t1 - inset * (t1 - t0);

    const xTopL = CENTER_X - hwTop + u0 * (hwTop * 2);
    const xTopR = CENTER_X - hwTop + u1 * (hwTop * 2);
    const xBotL = CENTER_X - hwBot + u0 * (hwBot * 2);
    const xBotR = CENTER_X - hwBot + u1 * (hwBot * 2);

    const yT = yTop + 3;
    const yB = yBot - 3;

    return {
      tl: { x: xTopL, y: yT },
      tr: { x: xTopR, y: yT },
      br: { x: xBotR, y: yB },
      bl: { x: xBotL, y: yB },
      center: {
        x: (xTopL + xTopR + xBotL + xBotR) / 4,
        y: (yT + yB) / 2,
      },
    };
  }

  private pointerToCoord(x: number, y: number): GridCoord | null {
    let row = -1;
    for (let r = 0; r < 3; r++) {
      if (y >= ROW_Y_BOUNDS[r] && y <= ROW_Y_BOUNDS[r + 1]) {
        row = r;
        break;
      }
    }
    if (row === -1) return null;

    const yFrac = (y - ROW_Y_BOUNDS[row]) / (ROW_Y_BOUNDS[row + 1] - ROW_Y_BOUNDS[row]);
    const hw = ROW_HALF_WIDTHS[row] + yFrac * (ROW_HALF_WIDTHS[row + 1] - ROW_HALF_WIDTHS[row]);
    const leftX = CENTER_X - hw;
    const rightX = CENTER_X + hw;

    if (x < leftX || x > rightX) return null;
    const col = Math.floor(((x - leftX) / (hw * 2)) * 8);
    if (col < 0 || col >= 8) return null;
    return { row, col };
  }

  private drawCoordinateLabels(): void {
    this.coordLabelsGroup.clear(true, true);
    const rowNames = ['A', 'B', 'C'];
    for (let r = 0; r < 3; r++) {
      const midY = (ROW_Y_BOUNDS[r] + ROW_Y_BOUNDS[r + 1]) / 2;
      const hwMid = (ROW_HALF_WIDTHS[r] + ROW_HALF_WIDTHS[r + 1]) / 2;
      const txt = this.add
        .text(CENTER_X - hwMid - 22, midY, rowNames[r], {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '13px',
          fontStyle: 'bold',
          color: '#94a3b8',
        })
        .setOrigin(0.5)
        .setDepth(20);
      this.coordLabelsGroup.add(txt);
    }

    for (let c = 0; c < 8; c++) {
      const topQuad = this.getTileQuad(0, c);
      const txt = this.add
        .text((topQuad.tl.x + topQuad.tr.x) / 2, ROW_Y_BOUNDS[0] - 18, `${c + 1}`, {
          fontFamily: 'JetBrains Mono, monospace',
          fontSize: '12px',
          fontStyle: 'bold',
          color: '#94a3b8',
        })
        .setOrigin(0.5)
        .setDepth(20);
      this.coordLabelsGroup.add(txt);
    }
  }

  private applyPayload(payload: SceneVisualPayload): void {
    this.renderArenaPedestal();
    this.renderBoardHighlights();
    this.renderObstacles(payload.state);
    this.syncSummonTokens(payload.state);
    this.syncUnitTokens(payload.state);
    this.playEvents(payload.events, payload.state);
  }

  private renderArenaPedestal(): void {
    this.arenaFloorGraphics.clear();
    const topY = ROW_Y_BOUNDS[0] - 10;
    const botY = ROW_Y_BOUNDS[3] + 10;
    const hwTop = ROW_HALF_WIDTHS[0] + 16;
    const hwBot = ROW_HALF_WIDTHS[3] + 18;
    const midY = (topY + botY) / 2;

    // Bóng đổ mềm bao quanh sàn đấu
    this.arenaFloorGraphics.fillStyle(0x020617, 0.72);
    this.arenaFloorGraphics.fillEllipse(CENTER_X, botY + 14, hwBot * 2.08, 36);

    // Mặt đá vát 2.5D phía trước tạo chiều sâu khối đá
    this.arenaFloorGraphics.fillStyle(0x070c18, 1);
    this.arenaFloorGraphics.beginPath();
    this.arenaFloorGraphics.moveTo(CENTER_X - hwBot, botY);
    this.arenaFloorGraphics.lineTo(CENTER_X + hwBot, botY);
    this.arenaFloorGraphics.lineTo(CENTER_X + hwBot - 10, botY + 22);
    this.arenaFloorGraphics.lineTo(CENTER_X - hwBot + 10, botY + 22);
    this.arenaFloorGraphics.closePath();
    this.arenaFloorGraphics.fillPath();
    this.arenaFloorGraphics.lineStyle(1.5, 0x1e293b, 1);
    this.arenaFloorGraphics.strokePath();

    // Đường khắc rãnh đá dọc trên cạnh vát
    for (let i = -3; i <= 3; i++) {
      const rx = CENTER_X + i * 115;
      this.arenaFloorGraphics.lineStyle(1, 0x1e293b, 0.7);
      this.arenaFloorGraphics.lineBetween(rx, botY + 2, rx * 0.995 + CENTER_X * 0.005, botY + 20);
    }

    // Khung mặt sân hình thang phối cảnh
    this.arenaFloorGraphics.fillStyle(0x0b1326, 1);
    this.arenaFloorGraphics.beginPath();
    this.arenaFloorGraphics.moveTo(CENTER_X - hwTop, topY);
    this.arenaFloorGraphics.lineTo(CENTER_X + hwTop, topY);
    this.arenaFloorGraphics.lineTo(CENTER_X + hwBot, botY);
    this.arenaFloorGraphics.lineTo(CENTER_X - hwBot, botY);
    this.arenaFloorGraphics.closePath();
    this.arenaFloorGraphics.fillPath();

    // Vùng ánh sáng sàn hai phe (Xanh trái / Đỏ phải dịu nhẹ)
    this.arenaFloorGraphics.fillStyle(0x0ea5e9, 0.045);
    this.arenaFloorGraphics.fillEllipse(CENTER_X - 210, midY, 340, 200);
    this.arenaFloorGraphics.fillStyle(0xf43f5e, 0.045);
    this.arenaFloorGraphics.fillEllipse(CENTER_X + 210, midY, 340, 200);

    // Viền ngoài + viền sáng cạnh trên 2.5D
    this.arenaFloorGraphics.lineStyle(2, 0x334155, 0.95);
    this.arenaFloorGraphics.strokePath();
    this.arenaFloorGraphics.lineStyle(1.5, 0x64748b, 0.65);
    this.arenaFloorGraphics.lineBetween(CENTER_X - hwTop + 2, topY + 1, CENTER_X + hwTop - 2, topY + 1);
    this.arenaFloorGraphics.lineStyle(1.6, 0xf59e0b, 0.35);
    this.arenaFloorGraphics.lineBetween(CENTER_X - hwBot + 4, botY - 1, CENTER_X + hwBot - 4, botY - 1);

    // Đường ranh giới trung tâm & cổ ấn giao tranh
    this.arenaFloorGraphics.lineStyle(2, 0xf59e0b, 0.42);
    this.arenaFloorGraphics.lineBetween(CENTER_X, topY + 6, CENTER_X, botY - 6);
    this.arenaFloorGraphics.lineStyle(1.5, 0xfbbf24, 0.45);
    this.arenaFloorGraphics.strokeCircle(CENTER_X, midY, 16);
    this.arenaFloorGraphics.fillStyle(0xf59e0b, 0.14);
    this.arenaFloorGraphics.fillCircle(CENTER_X, midY, 11);
  }

  private renderBoardHighlights(): void {
    if (!this.payload || !this.tileGraphics) return;
    const {
      state,
      reachableKeys,
      reachablePaths,
      validSkillKeys,
      validBasicTargetIds,
      validPassiveKeys,
    } = this.payload;

    const reachableSet = new Set(reachableKeys);
    const skillKeySet = new Set(validSkillKeys);
    const basicTargetSet = new Set(validBasicTargetIds);
    const passiveKeySet = new Set(validPassiveKeys);

    const activeUnit = TurnManager.getCurrentTurnUnit(state);
    const selectedUnit = state.units.find((u) => u.id === state.selectedUnitId);

    this.tileGraphics.clear();
    this.pathGraphics.clear();

    for (let r = 0; r < state.map.rows; r++) {
      for (let c = 0; c < state.map.cols; c++) {
        const quad = this.getTileQuad(r, c);
        const key = GridMapSystem.coordKey(r, c);
        const isObstacle = GridMapSystem.isObstacle(state.map, r, c);
        const occupant = GridMapSystem.getAliveUnitAt(state.units, r, c);

        const isLight = (r + c) % 2 === 0;
        let fillColor = isObstacle ? 0x1d253a : isLight ? 0x172544 : 0x121d36;
        let strokeColor = isObstacle ? 0x475569 : 0x2b3e66;
        let strokeWidth = 1.5;

        if (state.phase === 'DEPLOYMENT') {
          if (state.map.teamADeployCols.includes(c)) {
            fillColor = isLight ? 0x153159 : 0x12294b;
            strokeColor = 0x3b82f6;
          } else if (state.map.teamBDeployCols.includes(c)) {
            fillColor = isLight ? 0x3a1829 : 0x301423;
            strokeColor = 0xef4444;
          }
        }

        const lightPath = state.tileEffects.find((e) => e.kind === 'LIGHT_PATH' && e.row === r && e.col === c);
        const trap = state.tileEffects.find((e) => e.kind === 'TRAP' && e.row === r && e.col === c);
        const star = state.tileEffects.find((e) => e.kind === 'STARFALL' && e.row === r && e.col === c);

        if (lightPath) {
          fillColor = 0x322b13;
          strokeColor = 0xfacc15;
        }
        if (star) {
          fillColor = 0x261d4a;
          strokeColor = 0xa78bfa;
        }

        const isReachable = state.phase === 'BATTLE' && state.actionMode === 'MOVE' && reachableSet.has(key);
        const isBasicTarget =
          state.phase === 'BATTLE' &&
          state.actionMode === 'BASIC_ATTACK' &&
          occupant &&
          basicTargetSet.has(occupant.id);
        const isSkillTarget =
          state.phase === 'BATTLE' &&
          state.actionMode === 'SKILL' &&
          skillKeySet.has(key);
        const isPassiveTarget =
          state.phase === 'BATTLE' &&
          state.actionMode === 'ACTIVE_PASSIVE' &&
          passiveKeySet.has(key);

        const isActiveTile = activeUnit && activeUnit.isAlive && activeUnit.row === r && activeUnit.col === c;
        const isSelectedTile = selectedUnit && selectedUnit.isAlive && selectedUnit.row === r && selectedUnit.col === c;
        const isHovered = this.hoveredTile?.row === r && this.hoveredTile?.col === c;

        if (isReachable) {
          fillColor = 0x0d433c;
          strokeColor = 0x10b981;
          strokeWidth = 2.2;
        } else if (isBasicTarget || isSkillTarget) {
          fillColor = 0x4b1a20;
          strokeColor = 0xf59e0b;
          strokeWidth = 2.6;
        } else if (isPassiveTarget) {
          fillColor = 0x2d2052;
          strokeColor = 0xc084fc;
          strokeWidth = 2.5;
        }

        if (isActiveTile) {
          strokeColor = 0xfbbf24;
          strokeWidth = 3;
        } else if (isSelectedTile) {
          strokeColor = 0x38bdf8;
          strokeWidth = 2.5;
        }

        if (isHovered && !isObstacle) {
          strokeWidth = 2.8;
          if (!isReachable && !isSkillTarget && !isBasicTarget && !isPassiveTarget) {
            strokeColor = 0x94a3b8;
          }
        }

        // Mặt ô 2.5D
        this.tileGraphics.fillStyle(fillColor, 1);
        this.tileGraphics.beginPath();
        this.tileGraphics.moveTo(quad.tl.x, quad.tl.y);
        this.tileGraphics.lineTo(quad.tr.x, quad.tr.y);
        this.tileGraphics.lineTo(quad.br.x, quad.br.y);
        this.tileGraphics.lineTo(quad.bl.x, quad.bl.y);
        this.tileGraphics.closePath();
        this.tileGraphics.fillPath();

        // Điểm sáng cạnh trên tạo độ nổi gạch đá
        if (!isObstacle) {
          this.tileGraphics.lineStyle(1, 0xffffff, isLight ? 0.1 : 0.06);
          this.tileGraphics.lineBetween(quad.tl.x + 4, quad.tl.y + 1.5, quad.tr.x - 4, quad.tr.y + 1.5);
        }

        this.tileGraphics.lineStyle(strokeWidth, strokeColor, 1);
        this.tileGraphics.strokePath();

        if (isActiveTile || isSelectedTile) {
          const glowClr = isActiveTile ? 0xfbbf24 : 0x38bdf8;
          this.tileGraphics.fillStyle(glowClr, 0.12);
          this.tileGraphics.fillEllipse(quad.center.x, quad.center.y + 4, 66, 32);
        }

        if (trap) {
          this.tileGraphics.lineStyle(2, 0xf97316, 0.9);
          this.tileGraphics.strokeCircle(quad.center.x, quad.center.y, 16);
          this.tileGraphics.fillStyle(0xf97316, 0.7);
          this.tileGraphics.fillCircle(quad.center.x, quad.center.y, 5);
        }

        if (isReachable) {
          this.tileGraphics.lineStyle(1.4, 0x34d399, 0.75);
          this.tileGraphics.strokeCircle(quad.center.x, quad.center.y, isHovered ? 12 : 9);
          this.tileGraphics.fillStyle(0x34d399, 0.9);
          this.tileGraphics.fillCircle(quad.center.x, quad.center.y, isHovered ? 6 : 4);
        }

        if (isBasicTarget || isSkillTarget || isPassiveTarget) {
          const ringClr = isPassiveTarget ? 0xc084fc : isSkillTarget ? 0xf472b6 : 0xfbbf24;
          this.tileGraphics.fillStyle(ringClr, 0.14);
          this.tileGraphics.fillEllipse(quad.center.x, quad.center.y + 2, 62, 40);
          this.tileGraphics.lineStyle(2.2, ringClr, 0.95);
          this.tileGraphics.strokeEllipse(quad.center.x, quad.center.y + 2, 64, 42);
        }
      }
    }

    // Vẽ đường đi dự kiến 4 hướng mượt mà
    if (
      state.phase === 'BATTLE' &&
      state.actionMode === 'MOVE' &&
      activeUnit &&
      this.hoveredTile &&
      reachableSet.has(GridMapSystem.coordKey(this.hoveredTile.row, this.hoveredTile.col))
    ) {
      const path = reachablePaths[GridMapSystem.coordKey(this.hoveredTile.row, this.hoveredTile.col)];
      if (path && path.length > 0) {
        this.pathGraphics.lineStyle(3.2, 0x34d399, 0.92);
        const start = this.getTileQuad(activeUnit.row, activeUnit.col).center;
        this.pathGraphics.beginPath();
        this.pathGraphics.moveTo(start.x, start.y);
        for (const step of path) {
          const pt = this.getTileQuad(step.row, step.col).center;
          this.pathGraphics.lineTo(pt.x, pt.y);
        }
        this.pathGraphics.strokePath();

        for (const step of path) {
          const pt = this.getTileQuad(step.row, step.col).center;
          this.pathGraphics.fillStyle(0xa7f3d0, 0.95);
          this.pathGraphics.fillCircle(pt.x, pt.y, 4.2);
        }
      }
    }
  }

  private renderObstacles(state: BattleState): void {
    this.obstacleGraphics.clear();
    for (const obs of state.map.obstacles) {
      const quad = this.getTileQuad(obs.row, obs.col);
      const cx = quad.center.x;
      const cy = quad.center.y;
      const w = 44;
      const h = 32;

      // Bóng trụ đá đổ chéo mềm
      this.obstacleGraphics.fillStyle(0x020617, 0.7);
      this.obstacleGraphics.fillEllipse(cx + 3, cy + 16, 54, 17);

      // Thân trụ 2.5D
      this.obstacleGraphics.fillStyle(0x273549, 1);
      this.obstacleGraphics.fillRoundedRect(cx - w / 2, cy - h / 2 - 4, w, h + 11, 6);
      this.obstacleGraphics.lineStyle(1.6, 0x64748b, 1);
      this.obstacleGraphics.strokeRoundedRect(cx - w / 2, cy - h / 2 - 4, w, h + 11, 6);

      // Mặt vát sáng trên đỉnh trụ
      this.obstacleGraphics.fillStyle(0x475569, 1);
      this.obstacleGraphics.fillRoundedRect(cx - w / 2 + 2, cy - h / 2 - 13, w - 4, h - 5, 5);
      this.obstacleGraphics.lineStyle(1.5, 0x94a3b8, 0.85);
      this.obstacleGraphics.strokeRoundedRect(cx - w / 2 + 2, cy - h / 2 - 13, w - 4, h - 5, 5);

      // Cổ tự phát sáng trên đỉnh trụ
      this.obstacleGraphics.fillStyle(0x38bdf8, 0.16);
      this.obstacleGraphics.fillCircle(cx, cy - 15, 9);
      this.obstacleGraphics.lineStyle(1.8, 0x38bdf8, 0.8);
      this.obstacleGraphics.strokeCircle(cx, cy - 15, 7);
      this.obstacleGraphics.fillStyle(0x7dd3fc, 0.9);
      this.obstacleGraphics.fillCircle(cx, cy - 15, 2.2);
    }
  }

  private syncSummonTokens(state: BattleState): void {
    const activeIds = new Set(state.summons.filter((s) => s.isAlive).map((s) => s.id));
    for (const [id, disp] of this.summonMap.entries()) {
      if (!activeIds.has(id)) {
        disp.container.destroy();
        this.summonMap.delete(id);
      }
    }

    for (const summon of state.summons) {
      if (!summon.isAlive) continue;
      let disp = this.summonMap.get(summon.id);
      const pos = this.getTileQuad(summon.row, summon.col).center;
      if (!disp) {
        disp = this.createSummonToken(summon, pos);
        this.summonMap.set(summon.id, disp);
      }
      disp.container.setPosition(pos.x, pos.y);
      disp.hpLabel.setText(`${summon.hp}`);
    }
  }

  private createSummonToken(summon: SummonEntity, pos: { x: number; y: number }): SummonTokenDisplay {
    const container = this.add.container(pos.x, pos.y).setDepth(22);
    const body = this.add.polygon(0, -4, [0, -18, 16, 0, 0, 18, -16, 0], 0x9333ea, 0.9);
    body.setStrokeStyle(2, 0xf3e8ff, 1);
    const label = this.add
      .text(0, -28, 'Hình nhân', {
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#e9d5ff',
        stroke: '#090d16',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    const hpLabel = this.add
      .text(0, -4, `${summon.hp}`, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '12px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    container.add([body, label, hpLabel]);
    return { container, body, hpLabel };
  }

  private syncUnitTokens(state: BattleState): void {
    const activeUnitIds = new Set(state.units.map((u) => u.id));
    for (const [id, token] of this.tokenMap.entries()) {
      if (!activeUnitIds.has(id)) {
        token.chibiRig.destroy();
        token.container.destroy();
        this.tokenMap.delete(id);
      }
    }

    const activeTurnUnit = TurnManager.getCurrentTurnUnit(state);
    const selectedId = state.selectedUnitId;

    for (const unit of state.units) {
      let token = this.tokenMap.get(unit.id);
      if (!token) {
        token = this.createUnitToken(unit);
        this.tokenMap.set(unit.id, token);
      }

      const targetPos = this.getTileQuad(unit.row, unit.col).center;
      const scaleFactor = unit.row === 0 ? 0.93 : unit.row === 1 ? 0.98 : 1.04;
      token.container.setScale(scaleFactor);

      if (!this.tweens.isTweening(token.container)) {
        token.container.setPosition(targetPos.x, targetPos.y);
      }

      token.chibiRig.syncState(unit.isAlive, unit.omegaMode);

      if (!unit.isAlive) {
        token.container.setAlpha(0.85);
        token.container.setDepth(14);
        token.turnHalo.setVisible(false);
        token.selectionRing.setStrokeStyle(1.5, 0x475569, 0.7);
        token.badgeBg.setFillStyle(0x334155, 1);
        token.badgeText.setText('KO');
        token.badgeContainer.setVisible(true);
        token.hpFill.setDisplaySize(0, 5);
        token.shieldFill.setDisplaySize(0, 5);
        token.hpLabel.setText('0');
        token.speedBadge.setVisible(false);
        token.statusTag.setVisible(false);
        continue;
      }

      token.container.setAlpha(1);
      const isActingNow = state.phase === 'BATTLE' && activeTurnUnit?.id === unit.id;
      const isSelected = unit.id === selectedId;
      token.container.setDepth(isActingNow ? 35 : isSelected ? 30 : 20 + unit.row * 2);

      token.turnHalo.setVisible(isActingNow || isSelected);
      if (isActingNow) {
        token.turnHalo.setFillStyle(0xfbbf24, 0.24);
        token.turnHalo.setStrokeStyle(2.2, 0xfbbf24, 0.95);
      } else if (isSelected) {
        token.turnHalo.setFillStyle(0x38bdf8, 0.16);
        token.turnHalo.setStrokeStyle(1.8, 0x38bdf8, 0.9);
      }

      const isTeamA = unit.team === 'A';
      const ringColor = isActingNow
        ? 0xfbbf24
        : isSelected
        ? 0x38bdf8
        : isTeamA
        ? 0x60a5fa
        : 0xf87171;
      token.selectionRing.setStrokeStyle(isActingNow ? 3 : isSelected ? 2.5 : 1.8, ringColor, 0.95);

      const maxBarW = 54;
      const hpRatio = Math.max(0, unit.hp / unit.maxHp);
      token.hpFill.setDisplaySize(Math.round(maxBarW * hpRatio), 5);
      token.hpFill.setFillStyle(isTeamA ? 0x38bdf8 : 0xf87171, 1);

      if (unit.shield > 0) {
        const shieldW = Math.min(maxBarW, Math.round((unit.shield / unit.maxHp) * maxBarW));
        token.shieldFill.setDisplaySize(shieldW, 4);
        token.shieldFill.setVisible(true);
        token.hpLabel.setText(`${unit.hp}+${unit.shield}`);
      } else {
        token.shieldFill.setVisible(false);
        token.hpLabel.setText(`${unit.hp}`);
      }

      if (unit.speedRankTotal !== 0) {
        token.speedBadge.setVisible(true);
        token.speedBadge.setText(
          unit.speedRankTotal > 0 ? `+${unit.speedRankTotal}⚡` : `${unit.speedRankTotal}⚡`
        );
        token.speedBadge.setColor(unit.speedRankTotal > 0 ? '#34d399' : '#fb7185');
      } else {
        token.speedBadge.setVisible(false);
      }

      const firstDebuff = unit.statusEffects.find((s) => !s.isPositive && s.remainingRounds > 0);
      if (firstDebuff) {
        token.statusTag.setVisible(true);
        token.statusTag.setText(firstDebuff.label.toUpperCase());
        token.statusTag.setColor('#fb923c');
      } else if (unit.defId === 'butterfly' && unit.signatureEnabled && state.phase === 'BATTLE') {
        token.statusTag.setVisible(true);
        token.statusTag.setText('MIỄN CC');
        token.statusTag.setColor('#f9a8d4');
      } else {
        token.statusTag.setVisible(false);
      }

      if (state.phase === 'BATTLE') {
        token.badgeContainer.setVisible(true);
        if (unit.actionPoints.isDisabled) {
          token.badgeBg.setFillStyle(0xb45309, 1);
          token.badgeText.setText('!');
        } else if (isActingNow) {
          token.badgeBg.setFillStyle(0xf59e0b, 1);
          token.badgeText.setText('★');
        } else if (unit.actionPoints.hasUsedMainAction && unit.actionPoints.hasMoved) {
          token.badgeBg.setFillStyle(0x475569, 1);
          token.badgeText.setText('✓');
        } else {
          token.badgeContainer.setVisible(false);
        }
      } else {
        token.badgeContainer.setVisible(false);
      }
    }
  }

  private createUnitToken(unit: UnitInstance): UnitTokenDisplay {
    const pos = this.getTileQuad(unit.row, unit.col).center;
    const container = this.add.container(pos.x, pos.y).setDepth(20);

    const turnHalo = this.add.ellipse(0, 15, 64, 23, 0xfbbf24, 0.24);
    turnHalo.setStrokeStyle(2.2, 0xfbbf24, 0.95);
    turnHalo.setVisible(false);

    this.tweens.add({
      targets: turnHalo,
      scaleX: 1.07,
      scaleY: 1.07,
      duration: 850,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    const isTeamA = unit.team === 'A';
    const ringColor = isTeamA ? 0x60a5fa : 0xf87171;

    const shadow = this.add.ellipse(0, 14, 44, 13, 0x020617, 0.72);
    const selectionRing = this.add.ellipse(0, 13, 48, 16, 0x0f172a, 0.35);
    selectionRing.setStrokeStyle(1.8, ringColor, 0.95);

    const chibiRig = new ChibiSpriteRig(this, unit.defId, unit.team, unit.omegaMode);

    const nameText = this.add
      .text(0, -46, unit.name, {
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        fontSize: '11px',
        fontStyle: 'bold',
        color: '#f1f5f9',
        stroke: '#090d16',
        strokeThickness: 3.5,
      })
      .setOrigin(0.5);

    const hpBg = this.add.rectangle(-4, 26, 54, 6, 0x0f172a, 1).setOrigin(0.5);
    hpBg.setStrokeStyle(1, 0x475569, 1);
    const hpFill = this.add
      .rectangle(-31, 26, 54, 5, isTeamA ? 0x38bdf8 : 0xf87171, 1)
      .setOrigin(0, 0.5);
    const shieldFill = this.add
      .rectangle(-31, 21, 0, 4, 0xfef08a, 0.95)
      .setOrigin(0, 0.5);
    shieldFill.setVisible(false);

    const hpLabel = this.add
      .text(26, 26, `${unit.hp}`, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#f8fafc',
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(0, 0.5);

    const speedBadge = this.add
      .text(-36, -24, '', {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '10px',
        fontStyle: 'bold',
        color: '#34d399',
        stroke: '#020617',
        strokeThickness: 3.5,
      })
      .setOrigin(0.5);
    speedBadge.setVisible(false);

    const statusTag = this.add
      .text(0, -57, '', {
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#f9a8d4',
        stroke: '#020617',
        strokeThickness: 3,
      })
      .setOrigin(0.5);
    statusTag.setVisible(false);

    const badgeBg = this.add.circle(0, 0, 7.5, 0xf59e0b, 1);
    badgeBg.setStrokeStyle(1.5, 0x090d16, 1);
    const badgeText = this.add
      .text(0, 0, '★', {
        fontFamily: 'Plus Jakarta Sans, sans-serif',
        fontSize: '9px',
        fontStyle: 'bold',
        color: '#ffffff',
      })
      .setOrigin(0.5);
    const badgeContainer = this.add.container(29, -24, [badgeBg, badgeText]);

    container.add([
      turnHalo,
      shadow,
      selectionRing,
      chibiRig.root,
      nameText,
      statusTag,
      hpBg,
      hpFill,
      shieldFill,
      hpLabel,
      speedBadge,
      badgeContainer,
    ]);

    return {
      container,
      shadow,
      turnHalo,
      selectionRing,
      chibiRig,
      nameText,
      hpBg,
      hpFill,
      shieldFill,
      hpLabel,
      badgeContainer,
      badgeBg,
      badgeText,
      speedBadge,
      statusTag,
    };
  }

  private playEvents(events: BattleEvent[], state: BattleState): void {
    const skillEvents = events.filter(
      (ev): ev is Extract<BattleEvent, { type: 'SKILL_USED' }> => ev.type === 'SKILL_USED'
    );
    const basicEvents = events.filter(
      (ev): ev is Extract<BattleEvent, { type: 'BASIC_ATTACK_USED' }> =>
        ev.type === 'BASIC_ATTACK_USED'
    );
    const moveByUnitId = new Map<
      string,
      Extract<BattleEvent, { type: 'UNIT_MOVED' }>
    >();
    for (const ev of events) {
      if (ev.type === 'UNIT_MOVED') {
        moveByUnitId.set(ev.unitId, ev);
      }
    }

    const customVfxAttackerIds = new Set<string>();
    for (const sk of skillEvents) {
      const caster = state.units.find((u) => u.id === sk.attackerId);
      if (caster?.defId === 'butterfly') {
        customVfxAttackerIds.add(caster.id);
        const dashEv = moveByUnitId.get(caster.id);
        const dashFromPos = dashEv
          ? this.getTileQuad(dashEv.from.row, dashEv.from.col).center
          : undefined;
        const dashToPos = dashEv
          ? this.getTileQuad(dashEv.to.row, dashEv.to.col).center
          : undefined;
        const casterPos = dashFromPos ?? this.getTileQuad(caster.row, caster.col).center;
        const targetPos = this.getTileQuad(sk.targetCoord.row, sk.targetCoord.col).center;
        this.vfxManager.playButterflySkill({
          casterPos,
          dashFromPos,
          dashToPos,
          targetPos,
          team: caster.team,
          hitCount: sk.affectedUnitIds.length,
        });
      }
    }

    for (const ba of basicEvents) {
      const attacker = state.units.find((u) => u.id === ba.attackerId);
      const target = state.units.find((u) => u.id === ba.targetId);
      if (attacker?.defId === 'butterfly' && target) {
        customVfxAttackerIds.add(attacker.id);
        this.vfxManager.playButterflyBasicAttack({
          attackerPos: this.getTileQuad(attacker.row, attacker.col).center,
          targetPos: this.getTileQuad(target.row, target.col).center,
          team: attacker.team,
        });
      }
    }

    for (const ev of events) {
      if (ev.type === 'UNIT_MOVED') {
        const token = this.tokenMap.get(ev.unitId);
        const unit = state.units.find((u) => u.id === ev.unitId);
        if (token && ev.path.length > 0) {
          const startPos = this.getTileQuad(ev.from.row, ev.from.col).center;
          token.container.setPosition(startPos.x, startPos.y);

          if (!customVfxAttackerIds.has(ev.unitId)) {
            token.chibiRig.playAnimation('MOVE', {
              durationMs: Math.max(200, ev.path.length * 90),
            });
            if (unit?.defId === 'butterfly') {
              this.vfxManager.playMoveStepDust(startPos, 0x7dd3fc);
            }
          }

          const tweens = ev.path.map((step) => {
            const pt = this.getTileQuad(step.row, step.col).center;
            return {
              x: pt.x,
              y: pt.y,
              duration: customVfxAttackerIds.has(ev.unitId) ? 75 : 90,
              ease: 'Quad.easeOut',
            };
          });
          this.tweens.chain({
            targets: token.container,
            tweens,
          });
        }
      } else if (ev.type === 'BASIC_ATTACK_USED') {
        const attackerToken = this.tokenMap.get(ev.attackerId);
        attackerToken?.chibiRig.playAnimation('BASIC_ATTACK');
      } else if (ev.type === 'SKILL_USED') {
        const attackerToken = this.tokenMap.get(ev.attackerId);
        attackerToken?.chibiRig.playAnimation('SKILL');
      } else if (ev.type === 'PASSIVE_TRIGGERED') {
        const unit = state.units.find((u) => u.id === ev.unitId);
        const unitToken = this.tokenMap.get(ev.unitId);
        unitToken?.chibiRig.playAnimation('PASSIVE_EFFECT');
        if (unit?.defId === 'butterfly') {
          this.vfxManager.playButterflyPassive(this.getTileQuad(unit.row, unit.col).center);
        }
      } else if (ev.type === 'DAMAGE_APPLIED') {
        const attacker = state.units.find((u) => u.id === ev.attackerId);
        const target = state.units.find((u) => u.id === ev.targetId);
        const targetToken = this.tokenMap.get(ev.targetId);
        if (target) {
          const to = this.getTileQuad(target.row, target.col).center;
          const from = attacker ? this.getTileQuad(attacker.row, attacker.col).center : to;
          if (ev.dodged) {
            this.spawnFloatingText(to, 'MIỄN / NÉ!', '#93c5fd');
          } else {
            if (ev.amount > 0 && target.isAlive) {
              targetToken?.chibiRig.playAnimation('HIT');
            }
            if (!attacker || !customVfxAttackerIds.has(attacker.id)) {
              const isSkill = skillEvents.some((sk) => sk.attackerId === ev.attackerId);
              this.vfxManager.playGenericAttackHit(
                from,
                to,
                attacker?.team === 'A' ? 0x38bdf8 : 0xf87171,
                isSkill
              );
            }
            this.spawnFloatingText(
              to,
              ev.trueDamage ? `CHUẨN -${ev.amount}` : `-${ev.amount}`,
              '#fde047'
            );
          }
        }
      } else if (ev.type === 'UNIT_ELIMINATED') {
        const unitToken = this.tokenMap.get(ev.unitId);
        unitToken?.chibiRig.playAnimation('DEFEAT');
      } else if (ev.type === 'HEAL_APPLIED') {
        const target = state.units.find((u) => u.id === ev.targetId);
        if (target) {
          const to = this.getTileQuad(target.row, target.col).center;
          this.vfxManager.playSupportPulse(to, 0x34d399);
          this.spawnFloatingText(to, `+${ev.amount} HP`, '#34d399');
        }
      } else if (ev.type === 'SHIELD_APPLIED') {
        const target = state.units.find((u) => u.id === ev.targetId);
        if (target) {
          const to = this.getTileQuad(target.row, target.col).center;
          this.vfxManager.playSupportPulse(to, 0xfde047);
          this.spawnFloatingText(to, `+${ev.amount} Giáp`, '#fde047');
        }
      } else if (ev.type === 'STATUS_APPLIED') {
        const target = state.units.find((u) => u.id === ev.targetId);
        if (target) {
          const to = this.getTileQuad(target.row, target.col).center;
          this.spawnFloatingText(to, ev.label.toUpperCase(), '#fb923c');
        }
      }
    }
  }

  private spawnFloatingText(pos: { x: number; y: number }, text: string, color: string): void {
    const txt = this.add
      .text(pos.x, pos.y - 26, text, {
        fontFamily: 'JetBrains Mono, monospace',
        fontSize: '15px',
        fontStyle: 'bold',
        color,
        stroke: '#090d16',
        strokeThickness: 4,
      })
      .setOrigin(0.5)
      .setDepth(70);

    this.tweens.add({
      targets: txt,
      y: pos.y - 58,
      alpha: 0,
      duration: 650,
      ease: 'Cubic.easeOut',
      onComplete: () => txt.destroy(),
    });
  }
}
