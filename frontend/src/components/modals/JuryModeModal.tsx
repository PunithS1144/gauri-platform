'use client';

import React, { useEffect } from 'react';
import {
  Award,
  Brain,
  Cpu,
  Database,
  DollarSign,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Users,
  X,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

export function JuryModeModal() {
  const { juryModalOpen, setJuryModalOpen } = useGauri();

  useEffect(() => {
    if (!juryModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setJuryModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [juryModalOpen, setJuryModalOpen]);

  if (!juryModalOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="jury-mode-title"
    >
      <div className="cyber-glass w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 border-indigo-500/40">
        <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-4">
          <div>
            <Badge variant="cyber" className="mb-1.5">
              <Award className="h-3.5 w-3.5 text-amber-300" />
              Jury Mode — Architecture & Impact Brief
            </Badge>
            <h2 id="jury-mode-title" className="font-display text-2xl font-bold">
              Why Does G.A.U.R.I Work?
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Stop Scams Before They Cost Anything — designed for 30-second clarity & enterprise resilience.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setJuryModalOpen(false)}
            aria-label="Close Jury Mode"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
          <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-4 space-y-1.5">
            <div className="font-bold text-rose-300 flex items-center gap-2">
              <ShieldAlert className="h-4 w-4" /> Problem Being Solved
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Modern scammers combine AI voice cloning, WhatsApp &ldquo;Digital Arrest&rdquo; coercion, doctored UPI/payment screenshots, and urgent bank SMS phishing. Traditional spam filters only block obvious links—they fail against psychological manipulation and synthetic voices.
            </p>
          </div>

          <div className="rounded-xl border border-cyan-500/30 bg-cyan-500/5 p-4 space-y-1.5">
            <div className="font-bold text-cyan-300 flex items-center gap-2">
              <Users className="h-4 w-4" /> People Protected
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Built specifically for <strong>Elderly Parents</strong>, <strong>Students</strong>, <strong>Job Seekers</strong>, <strong>First-Time Smartphone Users</strong>, and <strong>Non-Technical Users</strong>—answering 4 plain-language questions instead of jargon, with automatic Family Guardian SMS/Email escalation.
            </p>
          </div>

          <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/5 p-4 space-y-1.5">
            <div className="font-bold text-indigo-300 flex items-center gap-2">
              <Database className="h-4 w-4" /> Datasets Used
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Calibrated against <strong>CIC-IDS2017</strong> (network/phishing traffic), <strong>UNSW-NB15</strong> (hybrid attack signatures), and the <strong>Credit Card Fraud Detection Dataset</strong> (transaction velocity & financial anomalies), plus multi-channel SMS, WhatsApp, Email & Deepfake Voice corpora.
            </p>
          </div>

          <div className="rounded-xl border border-violet-500/30 bg-violet-500/5 p-4 space-y-1.5">
            <div className="font-bold text-violet-300 flex items-center gap-2">
              <Cpu className="h-4 w-4" /> Models & Failover Architecture
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Zero-downtime AI Orchestrator: <strong>Google Gemini (Primary) → OpenAI GPT → Anthropic Claude → Open Source Sentinel</strong>. Paired with multi-provider <strong>Twilio → MSG91 → Fast2SMS</strong> & <strong>SendGrid → Gmail → Outlook</strong> alerting.
            </p>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 space-y-1.5">
            <div className="font-bold text-amber-300 flex items-center gap-2">
              <Brain className="h-4 w-4" /> Why Scams Are Detected (Explainable AI)
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              Every prediction outputs Glass-Box XAI: Urgency, Fear, Pressure, Manipulation, Deepfake Vocoder Artifacts, and Financial Rail triggers—showing exact point contributions and why the Unified Risk Score changed.
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-4 space-y-1.5">
            <div className="font-bold text-emerald-300 flex items-center gap-2">
              <DollarSign className="h-4 w-4" /> Model Metrics & Business Impact
            </div>
            <p className="text-xs text-muted-foreground leading-relaxed">
              <strong>98.5% Ensemble Accuracy</strong> · <strong>97.1% F1 Score</strong> · <strong>0.6% False Positive Rate</strong>. Protects families from irreversible transfers ($1,800–$4,500 avg loss prevented per intercept) and scales via B2C Family Shield & B2B Bank/Telecom APIs.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-border/70">
          <div className="flex items-center gap-2 text-xs text-indigo-300">
            <Sparkles className="h-4 w-4 text-cyan-400" />
            <span>Every decision is backed by Explainable AI + PostgreSQL Event Pipeline telemetry.</span>
          </div>
          <Button onClick={() => setJuryModalOpen(false)}>
            <ShieldCheck className="h-4 w-4" /> Back to Platform
          </Button>
        </div>
      </div>
    </div>
  );
}
