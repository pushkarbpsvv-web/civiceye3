import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { SeverityLevel } from '../types/hazard';
import { SEVERITY_STYLES } from '../data/sampleHazards';

interface SeverityBadgeProps {
  severity: SeverityLevel;
  size?: 'sm' | 'md';
}

/**
 * Colour-coded severity indicator paired with an icon and text label
 * so state is never communicated by color alone.
 */
export function SeverityBadge({ severity, size = 'sm' }: SeverityBadgeProps) {
  const style = SEVERITY_STYLES[severity];

  const Icon =
    severity === 'critical'
      ? AlertOctagon
      : severity === 'high'
        ? AlertTriangle
        : severity === 'medium'
          ? Info
          : CheckCircle2;

  const sizeClasses =
    size === 'md'
      ? 'px-2.5 py-1 text-xs font-semibold gap-1.5'
      : 'px-2 py-0.5 text-xs font-semibold gap-1';

  return (
    <span
      className={`inline-flex items-center rounded-md border whitespace-nowrap shrink-0 ${style.badgeClass} ${sizeClasses}`}
    >
      <Icon className={size === 'md' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} aria-hidden="true" />
      <span>{style.label} Severity</span>
    </span>
  );
}
