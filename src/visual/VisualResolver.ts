import heroVisualsRaw from '../data/heroVisuals.json';
import {
  HeroVisualDataset,
  HeroVisualProfile,
  ResolvedVisual,
  VisualContext,
  VisualForm,
} from './types/visual.types';

const dataset = heroVisualsRaw as HeroVisualDataset;

const BATTLE_CHIBI_CONTEXTS = new Set<VisualContext>(['DEPLOYMENT', 'BATTLE']);

const FALLBACK_PROFILE: HeroVisualProfile = dataset.profiles[0];

export class VisualResolver {
  private static profileMap: Map<string, HeroVisualProfile> = new Map(
    dataset.profiles.map((p) => [p.heroId, p])
  );

  public static getAllProfiles(): HeroVisualProfile[] {
    return dataset.profiles;
  }

  public static getProfile(heroId: string): HeroVisualProfile {
    return this.profileMap.get(heroId) ?? FALLBACK_PROFILE;
  }

  public static hasProfile(heroId: string): boolean {
    return this.profileMap.has(heroId);
  }

  public static getFormForContext(context: VisualContext): VisualForm {
    return BATTLE_CHIBI_CONTEXTS.has(context) ? 'CHIBI' : 'NORMAL';
  }

  public static resolve(heroId: string, context: VisualContext): ResolvedVisual {
    const form = this.getFormForContext(context);
    const hasExact = this.hasProfile(heroId);
    const profile = this.getProfile(heroId);
    const assetUrl =
      form === 'CHIBI' ? profile.chibiVisual.assetPath : profile.normalVisual.assetPath;

    return {
      heroId,
      form,
      context,
      profile,
      assetUrl,
      usedFallback: !hasExact || assetUrl === null,
    };
  }
}
