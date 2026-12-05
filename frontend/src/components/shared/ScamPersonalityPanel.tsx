'use client';

import React from 'react';
import { Clock, Crown, HeartHandshake, ShieldAlert, Users } from 'lucide-react';
import type { ScamPersonalityProfile } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

export function ScamPersonalityPanel({
  personality,
}: {
  personality?: ScamPersonalityProfile | null;
}) {
  if (!personality) return null;

  const traits = [
    { label: 'Urgency Tactics', val: personality.urgencyTactics, Icon: Clock },
    { label: 'Fear Tactics', val: personality.fearTactics, Icon: ShieldAlert },
    { label: 'Authority Impersonation', val: personality.authorityImpersonation, Icon: Crown },
    { label: 'Trust Building Tactics', val: personality.trustBuildingTactics, Icon: HeartHandshake },
  ];

  return (
    <div className="rounded-2xl border border-violet-500/35 bg-violet-950/15 p-4 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <span className="font-display text-xs sm:text-sm font-bold flex items-center gap-2 text-violet-200">
          <Users className="h-4 w-4 text-violet-400" />
          Scam Personality Detector — Manipulation Profile
        </span>
      </div>

      <p className="text-xs text-muted-foreground leading-relaxed">
        {personality.manipulationSummary}
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
        {traits.map((t) => (
          <div
            key={t.label}
            className="rounded-xl border border-border/70 bg-secondary/35 p-2.5 space-y-1.5 text-xs"
          >
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground flex items-center gap-1 text-[11px]">
                <t.Icon className="h-3.5 w-3.5 text-violet-400" />
                {t.label}
              </span>
              <span className="font-mono font-bold">{t.val}%</span>
            </div>
            <Progress
              value={t.val}
              className="h-1.5"
              indicatorClassName={
                t.val >= 70
                  ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                  : 'bg-gradient-to-r from-indigo-500 to-violet-500'
              }
            />
          </div>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 pt-1">
        <span className="text-[11px] font-semibold text-muted-foreground">
          Social Engineering Signals:
        </span>
        {personality.socialEngineeringSignals.map((sig, idx) => (
          <Badge key={idx} variant="cyber" className="text-[10px]">
            {sig}
          </Badge>
        ))}
      </div>
    </div>
  );
}
