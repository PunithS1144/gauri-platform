'use client';

import React from 'react';
import {
  Brain,
  CheckCircle2,
  Eye,
  FileSearch,
  Lightbulb,
  ShieldAlert,
  TrendingUp,
} from 'lucide-react';
import type { ExplainableAI } from '@/lib/types';
import { Badge } from '@/components/ui/badge';
import { Progress } from '@/components/ui/progress';

export function ExplainableAIPanel({ xai }: { xai?: ExplainableAI | null }) {
  if (!xai) return null;

  return (
    <div
      className="rounded-2xl border border-indigo-500/35 bg-gradient-to-br from-indigo-950/30 via-slate-900/35 to-violet-950/25 p-4 space-y-3.5"
      aria-label="Explainable AI Reasoning Panel"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Brain className="h-4 w-4 text-cyan-400" />
          <span className="font-display text-xs sm:text-sm font-bold text-indigo-200">
            Explainable AI (XAI) — Glass-Box Reasoning
          </span>
        </div>
        <Badge variant="cyber" className="font-mono text-[11px]">
          <CheckCircle2 className="h-3 w-3 text-emerald-400" />
          AI Confidence: {xai.confidence}%
        </Badge>
      </div>

      {/* Why Flagged + How Scam Works + What Victim Should Do Next */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div className="rounded-xl border border-border/70 bg-background/50 p-3 space-y-1">
          <div className="font-semibold text-amber-300 flex items-center gap-1.5">
            <ShieldAlert className="h-3.5 w-3.5" /> Why Was This Flagged?
          </div>
          <p className="text-muted-foreground leading-relaxed">{xai.whyFlagged}</p>
        </div>

        <div className="rounded-xl border border-border/70 bg-background/50 p-3 space-y-1">
          <div className="font-semibold text-indigo-300 flex items-center gap-1.5">
            <Brain className="h-3.5 w-3.5" /> How the Scam Works
          </div>
          <p className="text-muted-foreground leading-relaxed">
            {xai.howScamWorks || xai.humanFriendlyExplanation}
          </p>
        </div>

        <div className="rounded-xl border border-border/70 bg-background/50 p-3 space-y-1">
          <div className="font-semibold text-emerald-300 flex items-center gap-1.5">
            <Lightbulb className="h-3.5 w-3.5" /> Recommendation (Next Step)
          </div>
          <p className="text-muted-foreground leading-relaxed">
            {xai.whatVictimShouldDoNext || xai.humanFriendlyExplanation}
          </p>
        </div>
      </div>

      {/* Risk Contributors & Detected Signals */}
      <div className="space-y-2">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
          <TrendingUp className="h-3.5 w-3.5 text-rose-400" /> Risk Contributors & Detected Signals
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          {xai.signalsIncreasingRisk.map((sig) => (
            <div
              key={sig.signal}
              className="rounded-xl border border-border/70 bg-secondary/35 p-2.5 space-y-1 text-xs"
            >
              <div className="flex justify-between items-center">
                <span className="font-semibold">{sig.signal}</span>
                <span className="font-mono text-[11px] text-rose-300 font-bold">
                  +{sig.impactPoints} pts
                </span>
              </div>
              <Progress value={Math.min(100, sig.impactPoints * 3)} className="h-1" />
              <div className="text-[11px] text-muted-foreground">{sig.description}</div>
            </div>
          ))}
        </div>
      </div>

      {/* Evidence Sources & Reasoning Trace */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
        <div className="rounded-xl border border-border/70 bg-background/45 p-3 space-y-1.5">
          <div className="font-semibold text-cyan-300 flex items-center gap-1.5">
            <FileSearch className="h-3.5 w-3.5" /> Evidence Sources & Indicators
          </div>
          <div className="flex flex-wrap gap-1">
            {xai.evidenceSources.map((src, i) => (
              <Badge key={i} variant="outline" className="text-[10px]">
                {src}
              </Badge>
            ))}
          </div>
          <ul className="list-disc pl-4 text-[11px] text-muted-foreground space-y-0.5 pt-1">
            {xai.detectedRiskIndicators.slice(0, 4).map((ind, i) => (
              <li key={i}>{ind}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-border/70 bg-background/45 p-3 space-y-1.5">
          <div className="font-semibold text-indigo-300 flex items-center gap-1.5">
            <Eye className="h-3.5 w-3.5" /> Reasoning Panel (Inference Trace)
          </div>
          <ol className="space-y-1 text-[11px] text-muted-foreground">
            {xai.reasoningPanel.map((step, i) => (
              <li key={i} className="leading-snug">
                {step}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </div>
  );
}
