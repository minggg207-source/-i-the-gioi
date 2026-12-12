import { VisualResolver } from './VisualResolver';
import { VisualForm } from './types/visual.types';

export interface CachedVisualAsset {
  key: string;
  heroId: string;
  form: VisualForm;
  status: 'READY' | 'FAILED_FALLBACK';
  assetUrl: string | null;
  loadedAt: number;
}

class VisualAssetManagerImpl {
  private cache = new Map<string, CachedVisualAsset>();
  private loadingPromises = new Map<string, Promise<CachedVisualAsset>>();

  private makeKey(heroId: string, form: VisualForm): string {
    return `${heroId}::${form}`;
  }

  public getCached(heroId: string, form: VisualForm): CachedVisualAsset | null {
    return this.cache.get(this.makeKey(heroId, form)) ?? null;
  }

  public getCacheSize(form?: VisualForm): number {
    if (!form) return this.cache.size;
    let count = 0;
    for (const entry of this.cache.values()) {
      if (entry.form === form) count += 1;
    }
    return count;
  }

  public clearCache(): void {
    this.cache.clear();
    this.loadingPromises.clear();
  }

  public async preloadHeroVisual(heroId: string, form: VisualForm): Promise<CachedVisualAsset> {
    const key = this.makeKey(heroId, form);
    const existing = this.cache.get(key);
    if (existing) return existing;

    const pending = this.loadingPromises.get(key);
    if (pending) return pending;

    const profile = VisualResolver.getProfile(heroId);
    const assetUrl =
      form === 'CHIBI' ? profile.chibiVisual.assetPath : profile.normalVisual.assetPath;

    const promise = (async (): Promise<CachedVisualAsset> => {
      if (!assetUrl || typeof Image === 'undefined') {
        const entry: CachedVisualAsset = {
          key,
          heroId,
          form,
          status: 'READY',
          assetUrl: null,
          loadedAt: Date.now(),
        };
        this.cache.set(key, entry);
        this.loadingPromises.delete(key);
        return entry;
      }

      const loaded = await new Promise<boolean>((resolve) => {
        const img = new Image();
        img.onload = () => resolve(true);
        img.onerror = () => resolve(false);
        img.src = assetUrl;
      });

      const entry: CachedVisualAsset = {
        key,
        heroId,
        form,
        status: loaded ? 'READY' : 'FAILED_FALLBACK',
        assetUrl: loaded ? assetUrl : null,
        loadedAt: Date.now(),
      };
      this.cache.set(key, entry);
      this.loadingPromises.delete(key);
      return entry;
    })();

    this.loadingPromises.set(key, promise);
    return promise;
  }

  /**
   * Lazy-load Normal assets cho màn hình danh sách / lựa chọn.
   */
  public async preloadNormalRoster(heroIds: string[]): Promise<CachedVisualAsset[]> {
    const unique = Array.from(new Set(heroIds));
    return Promise.all(unique.map((id) => this.preloadHeroVisual(id, 'NORMAL')));
  }

  /**
   * Chỉ lazy-load tối đa 6 nhân vật tham chiến cho Chibi Form để tối ưu bộ nhớ.
   */
  public async preloadBattleChibiSquad(activeBattleHeroIds: string[]): Promise<CachedVisualAsset[]> {
    const unique = Array.from(new Set(activeBattleHeroIds)).slice(0, 6);
    return Promise.all(unique.map((id) => this.preloadHeroVisual(id, 'CHIBI')));
  }
}

export const VisualAssetManager = new VisualAssetManagerImpl();
