import { HeroVisualMetadata } from '../types/visual.types';

export function renderNormalBackAccessory(meta: HeroVisualMetadata) {
  switch (meta.backAccessory) {
    case 'angel_wings':
      return (
        <g opacity="0.95">
          <path
            d="M42 66 C14 48, 8 74, 24 88 C16 90, 22 104, 38 96 Z"
            fill="#f8fafc"
            stroke="#fde047"
            strokeWidth="1.5"
          />
          <path
            d="M78 66 C106 48, 112 74, 96 88 C104 90, 98 104, 82 96 Z"
            fill="#f8fafc"
            stroke="#fde047"
            strokeWidth="1.5"
          />
        </g>
      );
    case 'commander_cape':
    case 'desert_cloak':
      return (
        <path
          d="M36 62 L20 118 L100 118 L84 62 Z"
          fill={meta.secondaryColor}
          opacity="0.72"
          stroke={meta.trimColor}
          strokeWidth="1.2"
        />
      );
    case 'scarf':
      return (
        <path
          d="M38 64 Q16 74 14 96 Q28 92 42 74 Z"
          fill={meta.trimColor}
          opacity="0.88"
        />
      );
    case 'wind_ribbons':
      return (
        <g fill="none" stroke={meta.trimColor} strokeWidth="3" strokeLinecap="round" opacity="0.85">
          <path d="M36 68 C16 58, 14 88, 28 104" />
          <path d="M84 68 C104 58, 106 88, 92 104" />
        </g>
      );
    case 'laser_pack':
    case 'mecha_thrusters':
      return (
        <g>
          <rect x="26" y="58" width="14" height="32" rx="4" fill="#334155" stroke={meta.trimColor} strokeWidth="1.4" />
          <rect x="80" y="58" width="14" height="32" rx="4" fill="#334155" stroke={meta.trimColor} strokeWidth="1.4" />
          <circle cx="33" cy="70" r="3" fill={meta.weaponAccent} />
          <circle cx="87" cy="70" r="3" fill={meta.weaponAccent} />
        </g>
      );
    case 'mini_drone':
      return (
        <g>
          <ellipse cx="22" cy="48" rx="9" ry="5" fill="#1e293b" stroke="#fbbf24" strokeWidth="1.4" />
          <circle cx="22" cy="48" r="2.5" fill="#38bdf8" />
        </g>
      );
    case 'broom_cape':
      return (
        <g>
          <path d="M24 98 L94 58" stroke="#7c2d12" strokeWidth="4" strokeLinecap="round" />
          <path d="M12 104 L28 92 L24 108 Z" fill="#f59e0b" />
        </g>
      );
    case 'soul_threads':
      return (
        <g fill="none" stroke="#c084fc" strokeWidth="1.6" opacity="0.75">
          <path d="M18 30 Q36 55 30 100" />
          <path d="M102 28 Q84 58 92 104" />
        </g>
      );
    case 'music_aura':
      return (
        <g fill={meta.trimColor} opacity="0.85">
          <circle cx="22" cy="54" r="3" />
          <path d="M24 54 V40 L31 38 V43 L25 45" stroke={meta.trimColor} strokeWidth="1.8" fill="none" />
          <circle cx="96" cy="48" r="2.6" />
        </g>
      );
    default:
      return null;
  }
}

export function renderNormalHairBack(meta: HeroVisualMetadata) {
  switch (meta.hairStyle) {
    case 'ponytail':
      return (
        <path
          d="M66 26 C88 22, 96 48, 86 78 C78 64, 74 50, 68 44 Z"
          fill={meta.hairColor}
          stroke="#090d16"
          strokeWidth="1.4"
        />
      );
    case 'twin_tails':
      return (
        <g fill={meta.hairColor} stroke="#090d16" strokeWidth="1.3">
          <path d="M40 30 C24 34, 20 64, 26 84 C34 74, 38 56, 42 46 Z" />
          <path d="M80 30 C96 34, 100 64, 94 84 C86 74, 82 56, 78 46 Z" />
        </g>
      );
    case 'flowing_long':
    case 'angelic_long':
    case 'cat_witch_waves':
    case 'idol_curls':
    case 'gothic_ringlets':
      return (
        <path
          d="M38 28 C28 46, 26 74, 32 94 L88 94 C94 74, 92 46, 82 28 Z"
          fill={meta.hairColor}
          stroke="#090d16"
          strokeWidth="1.3"
        />
      );
    case 'choir_braid':
    case 'martial_ribbon':
      return (
        <path
          d="M40 30 C32 48, 32 72, 38 86 L82 86 C88 72, 88 48, 80 30 Z"
          fill={meta.hairColor}
          stroke="#090d16"
          strokeWidth="1.3"
        />
      );
    default:
      return null;
  }
}

export function renderNormalHairFrontAndHeadgear(meta: HeroVisualMetadata) {
  const crownY = 20;
  return (
    <g>
      {/* Main hair dome */}
      <path
        d={
          meta.gender === 'mecha'
            ? 'M42 40 L44 22 L60 16 L76 22 L78 40 Q60 32 42 40 Z'
            : 'M40 42 C39 22, 50 16, 60 16 C70 16, 81 22, 80 42 C76 31, 68 27, 60 31 C52 27, 44 31, 40 42 Z'
        }
        fill={meta.hairColor}
        stroke="#090d16"
        strokeWidth="1.4"
      />
      {/* Bangs / highlight */}
      {meta.gender !== 'mecha' && (
        <path
          d="M45 28 L52 39 L58 29 L63 40 L70 30 L76 38"
          fill="none"
          stroke={meta.hairHighlight}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          opacity="0.85"
        />
      )}

      {/* Headgear */}
      {meta.headgear === 'hair_ribbon' || meta.headgear === 'sakura_ribbon' ? (
        <g transform="translate(75, 22)">
          <path d="M0 0 L10 -6 L8 5 Z" fill={meta.trimColor} stroke="#090d16" strokeWidth="1" />
          <path d="M0 0 L-7 -8 L-2 4 Z" fill={meta.trimColor} stroke="#090d16" strokeWidth="1" />
          <circle cx="0" cy="0" r="2.5" fill="#fff1f2" />
        </g>
      ) : null}

      {meta.headgear === 'rose_clip' && (
        <g transform="translate(44, 24)">
          <circle cx="0" cy="0" r="5" fill="#1e1b4b" stroke="#fb7185" strokeWidth="1.4" />
          <circle cx="0" cy="0" r="2.2" fill="#f43f5e" />
        </g>
      )}

      {meta.headgear === 'fashion_beret' && (
        <g>
          <path d="M38 24 C42 12, 74 10, 82 22 C74 26, 48 26, 38 24 Z" fill="#be123c" stroke="#e0f2fe" strokeWidth="1.3" />
          <circle cx="60" cy="14" r="2.5" fill="#7dd3fc" />
        </g>
      )}

      {meta.headgear === 'goggles' && (
        <g>
          <rect x="43" y="20" width="14" height="8" rx="3" fill="#0f172a" stroke={meta.trimColor} strokeWidth="1.6" />
          <rect x="63" y="20" width="14" height="8" rx="3" fill="#0f172a" stroke={meta.trimColor} strokeWidth="1.6" />
          <line x1="57" y1="24" x2="63" y2="24" stroke={meta.trimColor} strokeWidth="1.8" />
        </g>
      )}

      {meta.headgear === 'witch_hat_cat' && (
        <g>
          <ellipse cx="60" cy="21" rx="24" ry="5" fill="#3b0764" stroke="#f472b6" strokeWidth="1.4" />
          <path d="M46 20 L58 3 L74 20 Z" fill="#581c87" stroke="#f472b6" strokeWidth="1.4" />
          <polygon points="48,19 44,9 54,16" fill="#ec4899" />
          <polygon points="72,19 76,9 66,16" fill="#ec4899" />
        </g>
      )}

      {meta.headgear === 'star_hairpin' && (
        <polygon points="74,20 76,24 80,25 77,28 78,32 74,30 70,32 71,28 68,25 72,24" fill="#fde047" />
      )}

      {meta.headgear === 'wind_wreath' && (
        <path d="M43 24 Q60 15 77 24" fill="none" stroke="#5eead4" strokeWidth="3" strokeLinecap="round" />
      )}

      {meta.headgear === 'officer_cap' && (
        <g>
          <path d="M42 22 L46 12 L74 12 L78 22 Z" fill="#1e293b" stroke="#38bdf8" strokeWidth="1.3" />
          <path d="M40 22 H80 L76 26 H44 Z" fill="#0f172a" />
          <circle cx="60" cy="17" r="2.2" fill="#38bdf8" />
        </g>
      )}

      {meta.headgear === 'nurse_cap' && (
        <g>
          <path d="M46 21 L50 11 H70 L74 21 Z" fill="#f8fafc" stroke="#10b981" strokeWidth="1.3" />
          <path d="M60 13 V19 M57 16 H63" stroke="#10b981" strokeWidth="2" />
        </g>
      )}

      {meta.headgear === 'choir_veil' && (
        <path d="M41 24 Q60 13 79 24" fill="none" stroke="#fde047" strokeWidth="2.5" />
      )}

      {meta.headgear === 'angel_halo' && (
        <ellipse cx="60" cy={crownY - 10} rx="14" ry="3.5" fill="none" stroke="#fde047" strokeWidth="2.4" />
      )}

      {meta.headgear === 'martial_headband' && (
        <path d="M41 26 Q60 22 79 26" fill="none" stroke="#ef4444" strokeWidth="4" strokeLinecap="round" />
      )}

      {meta.headgear === 'gothic_bonnet' && (
        <g>
          <path d="M39 27 C42 13, 78 13, 81 27" fill="none" stroke="#e9d5ff" strokeWidth="4.5" strokeLinecap="round" />
          <circle cx="43" cy="24" r="3" fill="#c084fc" />
          <circle cx="77" cy="24" r="3" fill="#c084fc" />
        </g>
      )}

      {meta.headgear === 'mecha_antenna' && (
        <g>
          <line x1="42" y1="24" x2="36" y2="10" stroke="#22d3ee" strokeWidth="2.4" />
          <line x1="78" y1="24" x2="84" y2="10" stroke="#22d3ee" strokeWidth="2.4" />
          <circle cx="36" cy="10" r="2.2" fill="#67e8f9" />
          <circle cx="84" cy="10" r="2.2" fill="#67e8f9" />
        </g>
      )}
    </g>
  );
}

export function renderNormalWeapon(meta: HeroVisualMetadata) {
  switch (meta.weaponKind) {
    case 'single_sword':
      return (
        <g transform="translate(88, 60) rotate(14)">
          <path d="M0 -34 L5 -4 L0 2 L-5 -4 Z" fill={meta.weaponPrimary} stroke="#0f172a" strokeWidth="1.2" />
          <rect x="-7" y="0" width="14" height="4" rx="1.5" fill={meta.weaponAccent} />
          <rect x="-2" y="4" width="4" height="12" fill="#334155" />
        </g>
      );
    case 'greatsword':
      return (
        <g transform="translate(92, 54) rotate(10)">
          <path d="M0 -42 L9 -6 L0 4 L-9 -6 Z" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="1.6" />
          <rect x="-11" y="2" width="22" height="5" rx="2" fill={meta.weaponAccent} />
          <rect x="-2.5" y="7" width="5" height="15" fill="#1e293b" />
        </g>
      );
    case 'dual_scimitars':
      return (
        <g>
          <path d="M22 92 Q14 66 28 48 Q24 72 30 92 Z" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="1.3" />
          <path d="M98 92 Q106 66 92 48 Q96 72 90 92 Z" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="1.3" />
        </g>
      );
    case 'revolver':
    case 'dual_pistols':
      return (
        <g>
          <g transform="translate(92, 78) rotate(-18)">
            <rect x="-4" y="-3" width="18" height="6" rx="1.5" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="1.2" />
            <rect x="-4" y="3" width="5" height="9" rx="1" fill="#1e293b" />
          </g>
          {meta.weaponKind === 'dual_pistols' && (
            <g transform="translate(26, 78) rotate(18)">
              <rect x="-14" y="-3" width="18" height="6" rx="1.5" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="1.2" />
              <rect x="-1" y="3" width="5" height="9" rx="1" fill="#1e293b" />
            </g>
          )}
        </g>
      );
    case 'shotgun':
    case 'sniper_rifle':
      return (
        <g transform="translate(88, 72) rotate(-28)">
          <rect
            x="-12"
            y="-4"
            width={meta.weaponKind === 'sniper_rifle' ? 42 : 30}
            height="7"
            rx="2"
            fill={meta.weaponPrimary}
            stroke={meta.weaponAccent}
            strokeWidth="1.4"
          />
          {meta.weaponKind === 'sniper_rifle' && (
            <rect x="2" y="-9" width="14" height="4" rx="1" fill="#38bdf8" />
          )}
        </g>
      );
    case 'laser_cannon':
    case 'mecha_cannon':
      return (
        <g transform="translate(90, 74) rotate(-14)">
          <rect x="-10" y="-8" width="28" height="15" rx="3" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="1.8" />
          <circle cx="16" cy="-0.5" r="4" fill={meta.weaponAccent} />
        </g>
      );
    case 'holy_staff':
      return (
        <g transform="translate(92, 68)">
          <line x1="0" y1="-34" x2="0" y2="34" stroke="#fde047" strokeWidth="3.5" />
          <circle cx="0" cy="-36" r="7" fill="none" stroke="#fde047" strokeWidth="2.2" />
          <circle cx="0" cy="-36" r="3" fill="#38bdf8" />
        </g>
      );
    case 'grimoire_broom':
    case 'magic_tome_t':
      return (
        <g transform="translate(90, 78) rotate(-10)">
          <rect x="-9" y="-11" width="18" height="22" rx="2" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="1.5" />
          <text
            x="0"
            y="4"
            textAnchor="middle"
            fontSize="11"
            fontWeight="bold"
            fill={meta.weaponAccent}
          >
            {meta.weaponKind === 'grimoire_broom' ? 'R' : 'T'}
          </text>
        </g>
      );
    case 'crystal_syringe':
      return (
        <g transform="translate(92, 72) rotate(20)">
          <rect x="-3" y="-16" width="6" height="22" rx="2" fill="#ecfdf5" stroke="#34d399" strokeWidth="1.5" />
          <line x1="0" y1="-16" x2="0" y2="-28" stroke="#cbd5e1" strokeWidth="2" />
        </g>
      );
    case 'wrench_drone':
      return (
        <g transform="translate(92, 74) rotate(18)">
          <rect x="-2.5" y="-18" width="5" height="28" rx="1.5" fill={meta.weaponPrimary} />
          <path d="M-7 -20 A7 7 0 1 1 7 -20 L3 -16 L-3 -16 Z" fill={meta.weaponPrimary} />
        </g>
      );
    case 'wind_chimes':
      return (
        <g transform="translate(92, 70)">
          <circle cx="0" cy="-8" r="7" fill="none" stroke={meta.weaponAccent} strokeWidth="2" />
          <line x1="-3" y1="-1" x2="-3" y2="10" stroke="#e2e8f0" strokeWidth="1.5" />
          <line x1="0" y1="-1" x2="0" y2="13" stroke={meta.weaponAccent} strokeWidth="1.5" />
          <line x1="3" y1="-1" x2="3" y2="10" stroke="#e2e8f0" strokeWidth="1.5" />
        </g>
      );
    case 'music_crest':
      return (
        <g transform="translate(92, 72)">
          <circle cx="0" cy="0" r="10" fill={meta.primaryColor} stroke={meta.weaponPrimary} strokeWidth="2" />
          <text x="0" y="4" textAnchor="middle" fontSize="13" fill={meta.weaponPrimary}>
            ♪
          </text>
        </g>
      );
    case 'combat_gauntlets':
    case 'martial_fists':
      return (
        <g>
          <circle cx="29" cy="86" r="7" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="2" />
          <circle cx="91" cy="86" r="7" fill={meta.weaponPrimary} stroke={meta.weaponAccent} strokeWidth="2" />
        </g>
      );
    case 'soul_doll':
      return (
        <g transform="translate(92, 78)">
          <circle cx="0" cy="-6" r="7" fill="#581c87" stroke="#e879f9" strokeWidth="1.5" />
          <path d="M-7 2 L7 2 L5 15 L-5 15 Z" fill="#7e22ce" stroke="#e879f9" strokeWidth="1.2" />
          <circle cx="-2.5" cy="-6" r="1.2" fill="#f0abfc" />
          <circle cx="2.5" cy="-6" r="1.2" fill="#f0abfc" />
        </g>
      );
    default:
      return null;
  }
}
