import { useEffect, useState } from 'react';
import { CharacterDatabase } from '../../engine/database/CharacterDatabase';
import { TeamId } from '../../engine/types/battle.types';
import { VisualAssetManager } from '../VisualAssetManager';
import { VisualResolver } from '../VisualResolver';
import { VisualContext } from '../types/visual.types';
import {
  renderNormalBackAccessory,
  renderNormalHairBack,
  renderNormalHairFrontAndHeadgear,
  renderNormalWeapon,
} from './NormalPortraitParts';

interface NormalPortraitRendererProps {
  heroId: string;
  context?: VisualContext;
  team?: TeamId;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isAlive?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<NormalPortraitRendererProps['size']>, string> = {
  sm: 'w-9 h-9 rounded-md',
  md: 'w-12 h-12 rounded-lg',
  lg: 'w-16 h-16 rounded-lg',
  xl: 'w-24 h-24 rounded-xl',
};

export function NormalPortraitRenderer({
  heroId,
  context = 'SETUP',
  team = 'A',
  size = 'md',
  isAlive = true,
  className = '',
}: NormalPortraitRendererProps) {
  const hero = CharacterDatabase.getCharacterById(heroId);
  const resolved = VisualResolver.resolve(heroId, context);
  const meta = resolved.profile.visualMetadata;

  const [imgStatus, setImgStatus] = useState<'IDLE' | 'READY' | 'FAILED'>(() =>
    resolved.assetUrl ? 'IDLE' : 'FAILED'
  );
  const [resolvedUrl, setResolvedUrl] = useState<string | null>(resolved.assetUrl);

  useEffect(() => {
    let active = true;
    if (!resolved.assetUrl) {
      setResolvedUrl(null);
      setImgStatus('FAILED');
      return;
    }
    VisualAssetManager.preloadHeroVisual(heroId, 'NORMAL').then((entry) => {
      if (!active) return;
      if (entry.assetUrl) {
        setResolvedUrl(entry.assetUrl);
        setImgStatus('READY');
      } else {
        setResolvedUrl(null);
        setImgStatus('FAILED');
      }
    });
    return () => {
      active = false;
    };
  }, [heroId, resolved.assetUrl]);

  const borderClass =
    team === 'A' ? 'border-sky-400/75' : 'border-rose-400/75';
  const dimClass = SIZE_CLASSES[size];

  const shoulderWidth =
    meta.bodySilhouette === 'armored' || meta.bodySilhouette === 'mecha'
      ? 48
      : meta.bodySilhouette === 'martial'
      ? 42
      : 34;
  const shoulderLeft = 60 - shoulderWidth / 2;
  const shoulderRight = 60 + shoulderWidth / 2;

  return (
    <div
      data-visual-form={resolved.form}
      data-hero-id={heroId}
      className={`relative shrink-0 overflow-hidden border-2 ${borderClass} bg-slate-950 select-none ${dimClass} ${
        !isAlive ? 'opacity-45 grayscale' : ''
      } ${className}`}
      title={`${hero.name} (${resolved.form})`}
    >
      {resolvedUrl && imgStatus === 'READY' ? (
        <img
          src={resolvedUrl}
          alt={`${hero.name} Normal Form`}
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover object-top"
          onError={() => setImgStatus('FAILED')}
        />
      ) : (
        <svg
          viewBox="0 0 120 120"
          className="w-full h-full"
          role="img"
          aria-label={`${hero.name} Normal Form`}
        >
          <defs>
            <linearGradient id={`bg_${heroId}_${team}`} x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stopColor={team === 'A' ? '#0c1c3a' : '#311022'} />
              <stop offset="55%" stopColor="#0f172a" />
              <stop offset="100%" stopColor={meta.secondaryColor} stopOpacity="0.45" />
            </linearGradient>
            <radialGradient id={`aura_${heroId}`} cx="50%" cy="42%" r="55%">
              <stop offset="0%" stopColor={hero.accentColor} stopOpacity="0.34" />
              <stop offset="100%" stopColor={hero.accentColor} stopOpacity="0" />
            </radialGradient>
          </defs>

          {/* Backdrop */}
          <rect width="120" height="120" fill={`url(#bg_${heroId}_${team})`} />
          <circle cx="60" cy="52" r="52" fill={`url(#aura_${heroId})`} />

          {/* Back accessories & long hair layer */}
          {renderNormalBackAccessory(meta)}
          {renderNormalHairBack(meta)}

          {/* Normal-proportion torso & shoulders */}
          <path
            d={`M${shoulderLeft} 64 Q60 54 ${shoulderRight} 64 L${shoulderRight + 6} 118 L${shoulderLeft - 6} 118 Z`}
            fill={meta.primaryColor}
            stroke="#090d16"
            strokeWidth="1.6"
          />
          <path
            d={`M${shoulderLeft + 6} 66 L60 88 L${shoulderRight - 6} 66 L${shoulderRight - 2} 118 L${shoulderLeft + 2} 118 Z`}
            fill={meta.secondaryColor}
            opacity="0.9"
          />
          {/* Collar / Trim */}
          <path
            d={`M48 61 L60 76 L72 61`}
            fill="none"
            stroke={meta.trimColor}
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="60" cy="79" r="3.2" fill={meta.trimColor} />

          {/* Neck & Normal proportioned Head (realistic anime ratio ~1:6.5) */}
          <rect x="54" y="50" width="12" height="15" rx="4" fill={meta.skinTone} />
          <path
            d="M44 35 C44 21, 76 21, 76 35 C76 47, 68 55, 60 56 C52 55, 44 47, 44 35 Z"
            fill={meta.skinTone}
            stroke="#090d16"
            strokeWidth="1.4"
          />

          {/* Eyes */}
          {meta.eyeStyle === 'visor' ? (
            <g>
              <rect x="46" y="34" width="28" height="7" rx="3" fill="#090d16" stroke={meta.eyeColor} strokeWidth="1.4" />
              <line x1="50" y1="37.5" x2="70" y2="37.5" stroke={meta.eyeColor} strokeWidth="2.5" strokeLinecap="round" />
            </g>
          ) : (
            <g>
              <ellipse cx="52.5" cy="38" rx="3" ry="3.4" fill="#0f172a" />
              <ellipse cx="67.5" cy="38" rx="3" ry="3.4" fill="#0f172a" />
              <circle cx="52.5" cy="38.2" r="2" fill={meta.eyeColor} />
              <circle cx="67.5" cy="38.2" r="2" fill={meta.eyeColor} />
              <circle cx="53.6" cy="36.9" r="0.9" fill="#ffffff" />
              <circle cx="68.6" cy="36.9" r="0.9" fill="#ffffff" />
              {/* Eyebrows */}
              <path
                d={
                  meta.eyeStyle === 'fierce' || meta.eyeStyle === 'sharp'
                    ? 'M48 33 L56 34.5 M72 33 L64 34.5'
                    : 'M48 33.5 Q52 31.5 56 33.5 M64 33.5 Q68 31.5 72 33.5'
                }
                stroke={meta.hairColor}
                strokeWidth="1.6"
                strokeLinecap="round"
                fill="none"
              />
              {/* Subtle nose + mouth */}
              <path d="M57 47 Q60 49 63 47" stroke="#b45309" strokeWidth="1.2" fill="none" opacity="0.7" />
            </g>
          )}

          {/* Front hair & headgear */}
          {renderNormalHairFrontAndHeadgear(meta)}

          {/* Held Weapon */}
          {renderNormalWeapon(meta)}
        </svg>
      )}
    </div>
  );
}
