import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { RiskLevel } from './types';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function riskBadgeStyles(level: RiskLevel | string): string {
  switch (level) {
    case 'CRITICAL':
      return 'bg-rose-500/15 text-rose-400 border-rose-500/40';
    case 'HIGH':
      return 'bg-orange-500/15 text-orange-400 border-orange-500/40';
    case 'ELEVATED':
    case 'MEDIUM':
      return 'bg-amber-500/15 text-amber-400 border-amber-500/40';
    case 'LOW':
      return 'bg-cyan-500/15 text-cyan-400 border-cyan-500/40';
    case 'SAFE':
    case 'INFO':
      return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/40';
    default:
      return 'bg-indigo-500/15 text-indigo-300 border-indigo-500/40';
  }
}

export function riskGaugeColor(score: number): string {
  if (score >= 82) return '#F43F5E';
  if (score >= 62) return '#FB923C';
  if (score >= 38) return '#FBBF24';
  return '#10B981';
}

export function formatRelativeTime(iso: string): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  if (diffSec < 60) return `${diffSec}s ago`;
  if (diffSec < 3600) return `${Math.floor(diffSec / 60)}m ago`;
  if (diffSec < 86400) return `${Math.floor(diffSec / 3600)}h ago`;
  return `${Math.floor(diffSec / 86400)}d ago`;
}
