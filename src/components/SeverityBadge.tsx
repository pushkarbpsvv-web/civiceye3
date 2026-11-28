import { AlertOctagon, AlertTriangle, CheckCircle2, Info } from 'lucide-react';
import type { SeverityLevel } from '../types/hazard';
import { SEVERITY_STYLES } from '../data/sampleHazards';

interface SeverityBadgeProps {
  severity: SeverityLevel;
  size?: 'sm' | 'md';
}

/**
 * High-contrast civic severity indicator paired with an icon and explicit text label
 * so risk level is never communicated by color alone.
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
      ? 'px-3 py-1 text-xs font-semibold gap-1.5 tracking-[0.02em]'
      : 'px-2.5 py-0.5 text-[11px] font-semibold gap-1 tracking-[0.02em]';

  return (
    <span
      className={`inline-flex items-center rounded-md border font-mono uppercase whitespace-nowrap shrink-0 ${style.badgeClass} ${sizeClasses}`}
    >
      <Icon className={size === 'md' ? 'w-3.5 h-3.5 shrink-0' : 'w-3 h-3 shrink-0'} aria-hidden="true" />
      <span>{style.label} Severity</span>
    </span>
  );
}
