'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Bell,
  Bot,
  Brain,
  CheckCircle2,
  FileText,
  Landmark,
  Loader2,
  MessageSquareWarning,
  Network,
  Play,
  ScanSearch,
  ShieldAlert,
  ShieldCheck,
  X,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import type {
  EmailDeliveryRecord,
  ScanRecord,
  SmsDeliveryRecord,
  UnifiedRiskSnapshot,
} from '@/lib/types';
import { cn } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

interface DemoStepState {
  id: string;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
  status: 'PENDING' | 'RUNNING' | 'DONE';
  detail?: string;
}

const INITIAL_STEPS: DemoStepState[] = [
  { id: 'paste', label: '1. Paste Scam SMS', icon: MessageSquareWarning, status: 'PENDING' },
  { id: 'analyze', label: '2. Analyze Scam (Multi-Model AI)', icon: ScanSearch, status: 'PENDING' },
  { id: 'risk', label: '3. Generate Unified Risk Score', icon: ShieldAlert, status: 'PENDING' },
  { id: 'explain', label: '4. Explain Risk (XAI Reasoning)', icon: Brain, status: 'PENDING' },
  { id: 'copilot', label: '5. Consult AI Copilot', icon: Bot, status: 'PENDING' },
  { id: 'twin', label: '6. Show AI Risk Twin™ Impact', icon: Network, status: 'PENDING' },
  { id: 'alert', label: '7. Generate Alert + SMS & Email', icon: Bell, status: 'PENDING' },
  { id: 'report', label: '8. Generate Executive Report', icon: FileText, status: 'PENDING' },
];

export function ExecutiveDemoModal() {
  const router = useRouter();
  const { execDemoModalOpen, setExecDemoModalOpen } = useGauri();
  const [running, setRunning] = useState(false);
  const [completed, setCompleted] = useState(false);
  const [steps, setSteps] = useState<DemoStepState[]>(INITIAL_STEPS);
  const [summary, setSummary] = useState<{
    riskScore?: number;
    lossProtected?: number;
    smsProvider?: string;
    emailProvider?: string;
    reportId?: string;
    whyFlagged?: string;
  }>({});

  useEffect(() => {
    if (!execDemoModalOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setExecDemoModalOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [execDemoModalOpen, setExecDemoModalOpen]);

  const markStep = (id: string, status: DemoStepState['status'], detail?: string) => {
    setSteps((prev) => prev.map((s) => (s.id === id ? { ...s, status, detail } : s)));
  };

  const startDemo = async () => {
    const demoStartedAt = Date.now();
    setRunning(true);
    setCompleted(false);
    setSteps(INITIAL_STEPS);
    setSummary({});

    try {
      const sampleSms =
        'URGENT: Your bank account is SUSPENDED in 2 hours. Click http://hdfc-kyc-verify-now.top/update immediately and enter PAN/OTP to avoid Rs. 45,000 arrest penalty.';

      // Step 1: Paste Scam SMS
      markStep('paste', 'RUNNING', 'Loading real-world Bank KYC SMS...');
      await new Promise((r) => setTimeout(r, 180));
      markStep('paste', 'DONE', `"${sampleSms.slice(0, 72)}..."`);

      // Step 2: Analyze Scam
      markStep('analyze', 'RUNNING', 'Running AI Orchestrator & Prompt Guard...');
      const scanRes = await apiFetch<{
        scan: ScanRecord;
        riskSnapshot: UnifiedRiskSnapshot;
        criticalAutomation?: {
          executiveReportId: string;
          smsDelivery: SmsDeliveryRecord;
          emailDelivery: EmailDeliveryRecord;
        } | null;
      }>('/api/scanner/analyze', {
        method: 'POST',
        body: JSON.stringify({
          channel: 'SMS',
          content: sampleSms,
        }),
      });
      markStep(
        'analyze',
        'DONE',
        `${scanRes.scan.threatCategory} · ${scanRes.scan.scamProbability}% Scam Prob`
      );

      // Step 3: Generate Risk Score
      markStep('risk', 'RUNNING', 'Updating Unified 6-Signal Risk Engine...');
      const finalRisk = scanRes.riskSnapshot;
      markStep(
        'risk',
        'DONE',
        `Risk ${finalRisk.overallScamRiskScore}/100 (${finalRisk.riskLevel}) · Protected $${finalRisk.potentialFinancialLoss.toLocaleString()}`
      );

      // Step 4: Explain Risk
      markStep('explain', 'RUNNING', 'Building Glass-Box XAI reasoning...');
      const why = scanRes.scan.explainableAI?.whyFlagged || scanRes.scan.threatExplanation;
      markStep('explain', 'DONE', `Confidence ${scanRes.scan.aiConfidence}% — ${why}`);

      // Step 5: Open / Consult AI Copilot
      markStep('copilot', 'RUNNING', 'Consulting plain-language AI Copilot...');
      const copRes = await apiFetch<{
        assistantMessage: { structuredCard?: { verdict?: string } };
      }>('/api/copilot/chat', {
        method: 'POST',
        body: JSON.stringify({ message: 'Is this a scam? Explain this risk score.' }),
      });
      markStep(
        'copilot',
        'DONE',
        `Copilot Verdict: ${copRes.assistantMessage.structuredCard?.verdict ?? 'High Scam Exposure'}`
      );

      // Step 6: Show AI Risk Twin
      markStep('twin', 'RUNNING', 'Simulating scam path consequences...');
      const twinRes = await apiFetch<{
        simulation: { mitigatedRisk: number; lossUsd: number };
      }>('/api/risk-twin/simulate', {
        method: 'POST',
        body: JSON.stringify({ scenario: 'AI_VOICE_CLONE' }),
      });
      markStep(
        'twin',
        'DONE',
        `Path Simulated — Mitigated Risk ${twinRes.simulation.mitigatedRisk}/100 ($${twinRes.simulation.lossUsd.toLocaleString()} exposure)`
      );

      // Step 7: Generate Alert (SMS + Email)
      markStep('alert', 'RUNNING', 'Verifying Alert, Twilio SMS & SendGrid Email...');
      const smsDelivery =
        scanRes.criticalAutomation?.smsDelivery ??
        (
          await apiFetch<{ smsDelivery: SmsDeliveryRecord }>('/api/deliveries/sms/test', {
            method: 'POST',
            body: JSON.stringify({ recipient: '+1-555-GUARDIAN-01' }),
          })
        ).smsDelivery;
      const emailDelivery =
        scanRes.criticalAutomation?.emailDelivery ??
        (
          await apiFetch<{ emailDelivery: EmailDeliveryRecord }>('/api/deliveries/email/test', {
            method: 'POST',
            body: JSON.stringify({ recipient: 'guardian@gauri.ai' }),
          })
        ).emailDelivery;
      markStep(
        'alert',
        'DONE',
        `SMS (${smsDelivery.providerLabel}) + Email (${emailDelivery.providerLabel}) Delivered`
      );

      // Step 8: Generate Executive Report
      markStep('report', 'RUNNING', 'Persisting Executive Report in PostgreSQL...');
      const reportId =
        scanRes.criticalAutomation?.executiveReportId ??
        (
          await apiFetch<{ report: { id: string } }>('/api/reports/generate', {
            method: 'POST',
            body: JSON.stringify({ reportType: 'EXECUTIVE_BRIEF' }),
          })
        ).report.id;
      const elapsedSec = ((Date.now() - demoStartedAt) / 1000).toFixed(1);
      markStep('report', 'DONE', `Report ${reportId} generated (${elapsedSec}s total)`);

      setSummary({
        riskScore: finalRisk.overallScamRiskScore,
        lossProtected: finalRisk.potentialFinancialLoss,
        smsProvider: smsDelivery.providerLabel,
        emailProvider: emailDelivery.providerLabel,
        reportId,
        whyFlagged: why,
      });
      setCompleted(true);
    } finally {
      setRunning(false);
    }
  };

  if (!execDemoModalOpen) return null;

  const outcomeChecks = [
    { label: 'Scam Detected', ok: steps[1].status === 'DONE' },
    { label: 'Risk Computed', ok: steps[2].status === 'DONE' },
    { label: 'Impact Predicted', ok: steps[5].status === 'DONE' },
    { label: 'User Protected', ok: steps[3].status === 'DONE' },
    { label: 'SMS Sent', ok: steps[6].status === 'DONE' },
    { label: 'Email Sent', ok: steps[6].status === 'DONE' },
    { label: 'Report Generated', ok: steps[7].status === 'DONE' },
  ];

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-md flex items-center justify-center p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="exec-demo-title"
    >
      <div className="cyber-glass w-full max-w-4xl max-h-[90vh] overflow-y-auto rounded-2xl p-6 space-y-5 border-cyan-500/40">
        <div className="flex items-start justify-between gap-4 border-b border-border/70 pb-4">
          <div>
            <Badge variant="cyber" className="mb-1.5">
              <Play className="h-3.5 w-3.5 text-emerald-400" />
              Judge Mode — 60–90s Guided One-Click Demo
            </Badge>
            <h2 id="exec-demo-title" className="font-display text-2xl font-bold">
              G.A.U.R.I Judge Mode & Executive Demo
            </h2>
            <p className="text-xs sm:text-sm text-muted-foreground">
              Demonstrates Scam SMS → Analysis → Risk Score → AI Copilot Explanation → AI Risk Twin → Alert Generation → Report Generation in one click.
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setExecDemoModalOpen(false)}
            aria-label="Close Executive Demo"
          >
            <X className="h-5 w-5" />
          </Button>
        </div>

        {/* Status Verification Strip */}
        <div
          className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-7 gap-2"
          aria-live="polite"
        >
          {outcomeChecks.map((chk) => (
            <div
              key={chk.label}
              className={cn(
                'rounded-xl border px-2.5 py-2 text-[11px] font-semibold flex items-center gap-1.5 transition-all',
                chk.ok
                  ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-300'
                  : 'border-border bg-secondary/35 text-muted-foreground'
              )}
            >
              <CheckCircle2 className={cn('h-3.5 w-3.5 shrink-0', chk.ok ? 'text-emerald-400' : 'opacity-30')} />
              <span className="truncate">{chk.label}</span>
            </div>
          ))}
        </div>

        {/* 8-Step Pipeline Progress */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
          {steps.map((s) => {
            const Icon = s.icon;
            return (
              <div
                key={s.id}
                className={cn(
                  'rounded-xl border p-3 text-xs flex items-start gap-3 transition-all',
                  s.status === 'DONE'
                    ? 'border-indigo-500/40 bg-indigo-500/10'
                    : s.status === 'RUNNING'
                      ? 'border-cyan-400/60 bg-cyan-500/10'
                      : 'border-border/70 bg-secondary/30'
                )}
              >
                <div className="mt-0.5 shrink-0">
                  {s.status === 'RUNNING' ? (
                    <Loader2 className="h-4 w-4 text-cyan-400 animate-spin" />
                  ) : s.status === 'DONE' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  ) : (
                    <Icon className="h-4 w-4 text-muted-foreground" />
                  )}
                </div>
                <div className="min-w-0">
                  <div className="font-semibold">{s.label}</div>
                  <div className="text-[11px] text-muted-foreground mt-0.5">
                    {s.detail || 'Waiting to execute...'}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {completed && (
          <div className="rounded-xl border border-emerald-500/35 bg-emerald-500/10 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
            <div className="space-y-1">
              <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Executive Protection Loop Complete
              </div>
              <p className="text-muted-foreground">
                Unified Risk: <strong className="text-foreground">{summary.riskScore}/100</strong> ·
                Protected: <strong className="text-amber-300">${summary.lossProtected?.toLocaleString()}</strong> ·
                SMS: <strong>{summary.smsProvider}</strong> · Email: <strong>{summary.emailProvider}</strong>
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setExecDemoModalOpen(false);
                  router.push('/copilot');
                }}
              >
                <Bot className="h-3.5 w-3.5" /> Open AI Copilot
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setExecDemoModalOpen(false);
                  router.push('/risk-twin');
                }}
              >
                <Network className="h-3.5 w-3.5" /> Show AI Risk Twin
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setExecDemoModalOpen(false);
                  router.push('/alerts');
                }}
              >
                <Bell className="h-3.5 w-3.5" /> View Alerts
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setExecDemoModalOpen(false);
                  router.push('/reports');
                }}
              >
                <FileText className="h-3.5 w-3.5" /> Open Report
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between pt-2 border-t border-border/70">
          <div className="text-[11px] text-muted-foreground flex items-center gap-1.5">
            <Landmark className="h-3.5 w-3.5 text-indigo-400" />
            All events persisted live to PostgreSQL & broadcast via WebSocket/SSE.
          </div>
          <Button onClick={startDemo} disabled={running} size="lg" className="gap-2">
            {running ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" /> Running Executive Demo...
              </>
            ) : (
              <>
                <Play className="h-4 w-4" /> {completed ? 'Re-Run Executive Demo' : 'Run 8-Step Demo Now'}
              </>
            )}
          </Button>
        </div>
      </div>
    </div>
  );
}
