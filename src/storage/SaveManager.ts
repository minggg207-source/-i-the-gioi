import { BattleState } from '../engine/types/battle.types';

const STORAGE_KEY = 'norman_rpg_v2_save';
const SETTINGS_KEY = 'norman_rpg_settings_v1';

export interface GameSettings {
  muted: boolean;
}

export class SaveManager {
  public static saveBattle(state: BattleState): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // ignore storage errors
    }
  }

  public static loadBattle(): BattleState | null {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return null;
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as BattleState;
      if (
        !parsed ||
        !parsed.map ||
        parsed.map.rows !== 3 ||
        parsed.map.cols !== 8 ||
        !parsed.initiative ||
        !Array.isArray(parsed.units) ||
        parsed.units.length !== 6
      ) {
        return null;
      }
      if (Array.isArray(parsed.logs)) {
        const seenLogIds = new Set<string>();
        parsed.logs = parsed.logs.map((entry, idx) => {
          if (!seenLogIds.has(entry.id)) {
            seenLogIds.add(entry.id);
            return entry;
          }
          const uniqueId = `${entry.id}_legacy_${idx}`;
          seenLogIds.add(uniqueId);
          return { ...entry, id: uniqueId };
        });
      }
      return parsed;
    } catch {
      return null;
    }
  }

  public static clearBattle(): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore
    }
  }

  public static loadSettings(): GameSettings {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return { muted: false };
      const raw = window.localStorage.getItem(SETTINGS_KEY);
      if (!raw) return { muted: false };
      const parsed = JSON.parse(raw) as Partial<GameSettings>;
      return { muted: Boolean(parsed.muted) };
    } catch {
      return { muted: false };
    }
  }

  public static saveSettings(settings: GameSettings): void {
    try {
      if (typeof window === 'undefined' || !window.localStorage) return;
      window.localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
    } catch {
      // ignore
    }
  }
}
