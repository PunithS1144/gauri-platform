'use client';

import React from 'react';
import {
  AlertTriangle,
  ShieldAlert,
  ShieldCheck,
  ShieldQuestion,
  Siren,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const TIERS = [
  { id: 'safe', label: 'Safe', min: 0, max: 17, color: 'from-emerald-500 to-emerald-400', text: 'text-emerald-300', icon: ShieldCheck },
  { id: 'low', label: 'Low Risk', min: 18, max: 37, color: 'from-cyan-500 to-blue-500', text: 'text-cyan-300', icon: ShieldCheck },
  { id: 'medium', label: 'Medium Risk', min: 38, max: 61, color: 'from-amber-400 to-yellow-500', text: 'text-amber-300', icon: ShieldQuestion },
  { id: 'suspicious', label: 'Suspicious', min: 62, max: 81, color: 'from-orange-500 to-amber-500', text: 'text-orange-300', icon: AlertTriangle },
  { id: 'critical', label: 'Critical Scam', min: 82, max: 100, color: 'from-rose-600 to-red-500', text: 'text-rose-400', icon: Siren },
];

export function TrustMeter({
  riskScore,
  title = 'G.A.U.R.I Trust Meter',
  compact = false,
}: {
  riskScore: number;
  title?: string;
  compact?: boolean;
}) {
  const clamped = Math.max(0, Math.min(100, Math.round(riskScore)));
  const activeTier =
    TIERS.find((t) => clamped >= t.min && clamped <= t.max) ?? TIERS[TIERS.length - 1];
  const ActiveIcon = activeTier.icon;

  return (
    <div
      className={cn(
        'rounded-2xl border border-indigo-500/35 bg-gradient-to-br from-slate-950/60 via-indigo-950/25 to-violet-950/25',
        compact ? 'p-3.5 space-y-2.5' : 'p-5 space-y-4'
      )}
      aria-label={`Trust Meter: ${activeTier.label} (${clamped} out of 100 risk)`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <ShieldAlert className="h-4 w-4 text-cyan-400" />
          <span className="font-display text-xs sm:text-sm font-bold tracking-wide">{title}</span>
        </div>

        <div className="flex items-center gap-2">
          <ActiveIcon className={cn('h-4 w-4', activeTier.text)} />
          <span className={cn('font-display text-sm sm:text-base font-bold', activeTier.text)}>
            {activeTier.label}
          </span>
          <span className="font-mono text-xs text-muted-foreground">
            (Risk {clamped}/100 · Trust {100 - clamped}/100)
          </span>
        </div>
      </div>

      {/* 5-Stage Visual Scale */}
      <div className="relative pt-1">
        <div className="grid grid-cols-5 gap-1.5">
          {TIERS.map((tier) => {
            const isActive = tier.id === activeTier.id;
            const TierIcon = tier.icon;
            return (
              <div
                key={tier.id}
                className={cn(
                  'rounded-xl border px-2 py-2 text-center transition-all duration-300',
                  isActive
                    ? `border-white/40 bg-gradient-to-r ${tier.color} text-white shadow-lg scale-[1.03]`
                    : 'border-border/60 bg-secondary/35 text-muted-foreground opacity-70'
                )}
              >
                <div className="flex items-center justify-center gap-1">
                  <TierIcon className="h-3.5 w-3.5 shrink-0" />
                  <span className="text-[10px] sm:text-xs font-bold truncate">{tier.label}</span>
                </div>
              </div>
            );
          })}
        </div>

        {/* Continuous Needle Bar */}
        <div className="mt-2.5 relative h-2.5 w-full rounded-full bg-gradient-to-r from-emerald-500 via-amber-400 to-rose-600 overflow-visible">
          <div
            className="absolute top-1/2 -translate-y-1/2 -translate-x-1/2 h-4 w-4 rounded-full bg-white border-2 border-indigo-950 shadow-[0_0_12px_rgba(255,255,255,0.9)] transition-all duration-500"
            style={{ left: `${clamped}%` }}
          />
        </div>
      </div>
    </div>
  );
}
