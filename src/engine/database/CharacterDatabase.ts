import characterDataRaw from '../../data/characters.json';
import mapDataRaw from '../../data/maps.json';
import { VisualResolver } from '../../visual/VisualResolver';
import { ChibiAnimationState } from '../../visual/types/visual.types';
import {
  CharacterDataset,
  CharacterDef,
  EmblemDef,
  MapConfig,
  TeamPresetDef,
} from '../types/battle.types';

const REQUIRED_CHIBI_ANIMATIONS: ChibiAnimationState[] = [
  'IDLE',
  'MOVE',
  'BASIC_ATTACK',
  'SKILL',
  'PASSIVE_EFFECT',
  'HIT',
  'DEFEAT',
];

const ALLOWED_ROLE_HP: Record<string, number> = {
  'Đấu sĩ': 15,
  'Đỡ đòn': 15,
  'Đấu sĩ / Đỡ đòn': 15,
  'Đỡ đòn / Đấu sĩ': 15,
  'Đỡ đòn / Xạ thủ': 15,
  'Đỡ đòn / Pháp sư': 15,
  'Sát thủ': 14,
  'Sát thủ / Xạ thủ': 14,
  'Sát thủ cận chiến': 14,
  'Trợ thủ': 14,
  'Trợ thủ / Pháp sư': 14,
  'Pháp sư': 13,
  'Pháp sư / Trợ thủ': 13,
  'Xạ thủ': 13,
  'Xạ thủ / Pháp sư công nghệ': 13,
};

export class CharacterDatabase {
  private static dataset: CharacterDataset = characterDataRaw as CharacterDataset;
  private static maps: MapConfig[] = (mapDataRaw as { maps: MapConfig[] }).maps;

  public static getAllCharacters(): CharacterDef[] {
    return this.dataset.characters;
  }

  public static getCharacterById(id: string): CharacterDef {
    const found = this.dataset.characters.find((c) => c.id === id);
    if (!found) {
      throw new Error(`Không tìm thấy dữ liệu nhân vật: ${id}`);
    }
    return found;
  }

  public static getAllEmblems(): EmblemDef[] {
    return this.dataset.emblems;
  }

  public static getEmblemById(id: string | null): EmblemDef | null {
    if (!id) return null;
    return this.dataset.emblems.find((e) => e.id === id) ?? null;
  }

  public static getAllPresets(): TeamPresetDef[] {
    return this.dataset.presets;
  }

  public static getAllMaps(): MapConfig[] {
    return this.maps;
  }

  public static getMapById(mapId: string): MapConfig {
    const found = this.maps.find((m) => m.id === mapId);
    if (!found) {
      return this.maps[0];
    }
    return found;
  }

  public static validateDataset(): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    if (this.dataset.characters.length !== 19) {
      errors.push(`Cần đúng 19 nhân vật Norman, hiện có ${this.dataset.characters.length}`);
    }

    const seenIds = new Set<string>();
    for (const hero of this.dataset.characters) {
      if (seenIds.has(hero.id)) {
        errors.push(`Trùng ID nhân vật: ${hero.id}`);
      }
      seenIds.add(hero.id);

      const expectedHp = ALLOWED_ROLE_HP[hero.role];
      if (expectedHp !== undefined && hero.maxHp !== expectedHp) {
        errors.push(`${hero.name} (${hero.role}) phải có ${expectedHp} HP, hiện là ${hero.maxHp}`);
      }

      if (hero.baseSpeed < 1 || hero.baseSpeed > 20) {
        errors.push(`${hero.name} có baseSpeed ngoài khoảng 1..20: ${hero.baseSpeed}`);
      }

      if (hero.skill.cooldown < 1) {
        errors.push(`${hero.name} phải có cooldown kỹ năng >= 1`);
      }

      if (!VisualResolver.hasProfile(hero.id)) {
        errors.push(`Thiếu HeroVisualProfile cho nhân vật: ${hero.id}`);
      } else {
        const profile = VisualResolver.getProfile(hero.id);
        for (const anim of REQUIRED_CHIBI_ANIMATIONS) {
          if (!profile.chibiAnimations[anim]) {
            errors.push(`${hero.id} thiếu cấu hình Chibi animation: ${anim}`);
          }
        }
      }
    }

    for (const map of this.maps) {
      if (map.rows !== 3 || map.cols !== 8) {
        errors.push(`Bản đồ ${map.id} phải là 3x8, hiện là ${map.rows}x${map.cols}`);
      }
      for (const obs of map.obstacles) {
        if (obs.row < 0 || obs.row >= map.rows || obs.col < 0 || obs.col >= map.cols) {
          errors.push(`Chướng ngại vật ngoài bản đồ ${map.id}: (${obs.row},${obs.col})`);
        }
        if (map.teamADeployCols.includes(obs.col) || map.teamBDeployCols.includes(obs.col)) {
          errors.push(`Chướng ngại vật nằm trong vùng triển khai của ${map.id}: (${obs.row},${obs.col})`);
        }
      }
    }

    return { valid: errors.length === 0, errors };
  }
}
