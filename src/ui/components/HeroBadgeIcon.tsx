import { TeamId } from '../../engine/types/battle.types';
import { NormalPortraitRenderer } from '../../visual/renderers/NormalPortraitRenderer';
import { VisualContext } from '../../visual/types/visual.types';

interface HeroBadgeIconProps {
  heroId?: string;
  context?: VisualContext;
  shortCode: string;
  accentColor: string;
  team: TeamId;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  isAlive?: boolean;
}

export function HeroBadgeIcon({
  heroId,
  context = 'SETUP',
  shortCode,
  accentColor,
  team,
  size = 'md',
  isAlive = true,
}: HeroBadgeIconProps) {
  if (heroId) {
    return (
      <NormalPortraitRenderer
        heroId={heroId}
        context={context}
        team={team}
        size={size}
        isAlive={isAlive}
      />
    );
  }

  const dims =
    size === 'sm' ? 'w-8 h-8 text-[11px]' : size === 'lg' ? 'w-12 h-12 text-sm' : 'w-10 h-10 text-xs';
  const borderColor = team === 'A' ? 'border-sky-400/80' : 'border-rose-400/80';
  const bgGradient =
    team === 'A' ? 'from-blue-950 via-slate-900 to-sky-950' : 'from-rose-950 via-slate-900 to-red-950';

  return (
    <div
      className={`relative shrink-0 ${dims} rounded-md border-2 ${borderColor} bg-gradient-to-br ${bgGradient} flex items-center justify-center font-display font-bold tracking-wider text-slate-50 shadow-sm`}
    >
      <span
        className="absolute top-0.5 right-0.5 w-2 h-2 rounded-full"
        style={{ backgroundColor: accentColor }}
        aria-hidden="true"
      />
      <span>{shortCode}</span>
    </div>
  );
}
