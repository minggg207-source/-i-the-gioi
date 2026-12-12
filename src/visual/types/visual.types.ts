export type VisualContext =
  | 'LOBBY'
  | 'CHARACTER_LIST'
  | 'PROFILE'
  | 'SKILL_DETAIL'
  | 'SETUP'
  | 'DEPLOYMENT'
  | 'BATTLE'
  | 'RESULT';

export type VisualForm = 'NORMAL' | 'CHIBI';

export type ChibiAnimationState =
  | 'IDLE'
  | 'MOVE'
  | 'BASIC_ATTACK'
  | 'SKILL'
  | 'PASSIVE_EFFECT'
  | 'HIT'
  | 'DEFEAT';

export type HeroGender = 'female' | 'male' | 'mecha';

export type BodySilhouette =
  | 'agile'
  | 'slender'
  | 'armored'
  | 'robe'
  | 'martial'
  | 'mecha'
  | 'noble';

export type HairStyle =
  | 'ponytail'
  | 'twin_tails'
  | 'bob_stylish'
  | 'spiky_short'
  | 'flowing_long'
  | 'messy_genius'
  | 'cat_witch_waves'
  | 'idol_curls'
  | 'wild_desert'
  | 'neat_officer'
  | 'nurse_bun'
  | 'martial_ribbon'
  | 'choir_braid'
  | 'angelic_long'
  | 'headband_spiky'
  | 'commander_swept'
  | 'tech_short'
  | 'gothic_ringlets'
  | 'mecha_crest';

export type OutfitStyle =
  | 'assassin_uniform'
  | 'gunslinger_coat'
  | 'noble_jacket'
  | 'street_blazer'
  | 'spirit_mantle'
  | 'tech_vest'
  | 'witch_robe'
  | 'idol_uniform'
  | 'desert_garb'
  | 'security_trench'
  | 'nurse_uniform'
  | 'martial_gi'
  | 'choir_vestment'
  | 'angel_robe'
  | 'dojo_jacket'
  | 'royal_armor'
  | 'exo_suit'
  | 'gothic_dress'
  | 'mecha_chassis';

export type HeadgearKind =
  | 'none'
  | 'hair_ribbon'
  | 'rose_clip'
  | 'fashion_beret'
  | 'goggles'
  | 'witch_hat_cat'
  | 'star_hairpin'
  | 'wind_wreath'
  | 'officer_cap'
  | 'nurse_cap'
  | 'sakura_ribbon'
  | 'choir_veil'
  | 'angel_halo'
  | 'martial_headband'
  | 'gothic_bonnet'
  | 'mecha_antenna';

export type BackAccessoryKind =
  | 'none'
  | 'scarf'
  | 'wind_ribbons'
  | 'mini_drone'
  | 'broom_cape'
  | 'music_aura'
  | 'desert_cloak'
  | 'angel_wings'
  | 'commander_cape'
  | 'laser_pack'
  | 'soul_threads'
  | 'mecha_thrusters';

export type WeaponVisualKind =
  | 'single_sword'
  | 'revolver'
  | 'shotgun'
  | 'dual_pistols'
  | 'wind_chimes'
  | 'wrench_drone'
  | 'grimoire_broom'
  | 'music_crest'
  | 'dual_scimitars'
  | 'sniper_rifle'
  | 'crystal_syringe'
  | 'combat_gauntlets'
  | 'magic_tome_t'
  | 'holy_staff'
  | 'martial_fists'
  | 'greatsword'
  | 'laser_cannon'
  | 'soul_doll'
  | 'mecha_cannon';

export interface HeroVisualMetadata {
  gender: HeroGender;
  bodySilhouette: BodySilhouette;
  skinTone: string;
  hairStyle: HairStyle;
  hairColor: string;
  hairHighlight: string;
  eyeColor: string;
  eyeStyle: 'sharp' | 'bright' | 'gentle' | 'fierce' | 'visor';
  outfitStyle: OutfitStyle;
  primaryColor: string;
  secondaryColor: string;
  trimColor: string;
  headgear: HeadgearKind;
  backAccessory: BackAccessoryKind;
  weaponKind: WeaponVisualKind;
  weaponPrimary: string;
  weaponAccent: string;
  motif: string;
  pilotVerified?: boolean;
}

export interface NormalVisualSpec {
  assetPath: string | null;
  fallbackStyle: 'VECTOR_PORTRAIT';
  scale: number;
  framing: 'BUST' | 'THREE_QUARTER';
}

export interface ChibiVisualSpec {
  assetPath: string | null;
  fallbackStyle: 'CHIBI_25D_RIG';
  headScale: number;
  bodyScale: number;
  weaponScale: number;
  heightOffset: number;
}

export interface ChibiAnimationConfig {
  durationMs: number;
  loop: boolean;
  intensity: number;
}

export interface HeroVisualProfile {
  heroId: string;
  normalVisual: NormalVisualSpec;
  chibiVisual: ChibiVisualSpec;
  normalAnimations: {
    idleGlow: boolean;
    hoverZoom: boolean;
  };
  chibiAnimations: Record<ChibiAnimationState, ChibiAnimationConfig>;
  visualMetadata: HeroVisualMetadata;
}

export interface HeroVisualDataset {
  version: string;
  profiles: HeroVisualProfile[];
}

export interface ResolvedVisual {
  heroId: string;
  form: VisualForm;
  context: VisualContext;
  profile: HeroVisualProfile;
  assetUrl: string | null;
  usedFallback: boolean;
}
