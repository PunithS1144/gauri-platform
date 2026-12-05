'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import {
  AlertOctagon,
  Bell,
  Brain,
  CheckCircle2,
  Clock,
  FileImage,
  HelpCircle,
  ImagePlus,
  Landmark,
  Mail,
  MessageCircle,
  MessageSquareWarning,
  ScanSearch,
  ShieldAlert,
  Sparkles,
  Upload,
  Zap,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import type { ChannelType, ScanRecord } from '@/lib/types';
import { cn, formatRelativeTime, riskBadgeStyles, riskGaugeColor } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { ExplainableAIPanel } from '@/components/shared/ExplainableAIPanel';
import { TrustMeter } from '@/components/shared/TrustMeter';

const CHANNELS: { id: ChannelType; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'SMS', label: 'Paste SMS', icon: MessageSquareWarning },
  { id: 'WhatsApp', label: 'Paste WhatsApp', icon: MessageCircle },
  { id: 'Email', label: 'Paste Email', icon: Mail },
  { id: 'Screenshot', label: 'Upload Screenshot', icon: FileImage },
  { id: 'Image', label: 'Upload Image', icon: ImagePlus },
];

const PRESETS: { label: string; channel: ChannelType; text: string }[] = [
  {
    label: 'Bank KYC SMS',
    channel: 'SMS',
    text: 'ALERT: Your HDFC NetBanking & Debit Card will be SUSPENDED in 2 hours due to incomplete PAN/KYC update. Click http://hdfc-kyc-verify-now.top/update immediately to avoid Rs. 45,000 penalty.',
  },
  {
    label: 'WhatsApp Digital Arrest',
    channel: 'WhatsApp',
    text: 'Hello, this is Officer R. Deshmukh from Narcotics & Customs Cyber Cell. A parcel in your Aadhaar name containing illegal passports was seized. Join our WhatsApp video verification NOW or an arrest warrant will be issued within 30 minutes.',
  },
  {
    label: 'Fake Job Email',
    channel: 'Email',
    text: 'Congratulations! You are selected for Remote Product Analyst ($42/hr). To ship your MacBook Pro workstation today, please deposit a refundable $195 onboarding security fee via Zelle/UPI within 4 hours.',
  },
  {
    label: 'UPI QR Trap Screenshot',
    channel: 'Screenshot',
    text: 'Attached payment screenshot shows Rs 15,000 pending release. Scan the QR code and enter your UPI PIN to RECEIVE Rs 15,000 immediately.',
  },
  {
    label: 'Safe Pharmacy Text',
    channel: 'SMS',
    text: 'Reminder: Your prescription #4412 is ready for pickup at City Pharmacy until 7:00 PM today. Reply STOP to opt out.',
  },
];

function ScannerInner() {
  const searchParams = useSearchParams();
  const { token } = useGauri();

  const [channel, setChannel] = useState<ChannelType>('SMS');
  const [content, setContent] = useState(PRESETS[0].text);
  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState<ScanRecord | null>(null);
  const [criticalTriggerInfo, setCriticalTriggerInfo] = useState<{
    smsProvider: string;
    emailProvider: string;
    executiveReportId: string;
  } | null>(null);
  const [history, setHistory] = useState<ScanRecord[]>([]);

  useEffect(() => {
    const sampleChannel = searchParams?.get('channel') as ChannelType | null;
    const sampleText = searchParams?.get('text');
    if (sampleChannel && CHANNELS.some((c) => c.id === sampleChannel)) {
      setChannel(sampleChannel);
    }
    if (sampleText) {
      setContent(sampleText);
    }
  }, [searchParams]);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ scans: ScanRecord[] }>('/api/scanner/history', {}, token);
      setHistory(res.scans);
      if (!result && res.scans.length > 0) {
        setResult(res.scans[0]);
      }
    } catch {
      // ignore
    }
  }, [token, result]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const handleFileChange = (picked: File | null) => {
    setFile(picked);
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (picked) {
      setPreviewUrl(URL.createObjectURL(picked));
      if (channel !== 'Screenshot' && channel !== 'Image') {
        setChannel('Screenshot');
      }
    } else {
      setPreviewUrl(null);
    }
  };

  const handleAnalyze = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError('');
    if (!content.trim() && !file) {
      setError('Please paste a suspicious message or upload an image/screenshot.');
      return;
    }

    setAnalyzing(true);
    try {
      let body: FormData | string;
      if (file) {
        const fd = new FormData();
        fd.append('channel', channel);
        fd.append('content', content);
        fd.append('file', file);
        body = fd;
      } else {
        body = JSON.stringify({ channel, content });
      }

      const res = await apiFetch<{
        scan: ScanRecord;
        criticalAutomation?: {
          executiveReportId: string;
          smsDelivery: { providerLabel: string };
          emailDelivery: { providerLabel: string };
        } | null;
      }>('/api/scanner/analyze', {
        method: 'POST',
        body,
      });
      setResult(res.scan);
      setCriticalTriggerInfo(
        res.criticalAutomation
          ? {
              smsProvider: res.criticalAutomation.smsDelivery.providerLabel,
              emailProvider: res.criticalAutomation.emailDelivery.providerLabel,
              executiveReportId: res.criticalAutomation.executiveReportId,
            }
          : null
      );
      setHistory((prev) => [res.scan, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Scan failed');
    } finally {
      setAnalyzing(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <ScanSearch className="h-3 w-3 text-cyan-400" />
            Multi-Channel Scam Inspection Engine
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">Scam Scanner</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Paste SMS, WhatsApp, or Email text — or upload a screenshot/image to detect manipulation and financial traps.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Input Panel */}
        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle>1. Choose Channel & Input Evidence</CardTitle>
            <CardDescription>Select source channel or load a live test scam sample</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
              {CHANNELS.map((c) => {
                const Icon = c.icon;
                const active = channel === c.id;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => setChannel(c.id)}
                    className={cn(
                      'flex items-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition-all',
                      active
                        ? 'border-indigo-500 bg-indigo-600/20 text-foreground shadow-[0_0_15px_rgba(99,102,241,0.25)]'
                        : 'border-border bg-secondary/35 text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
                    <span className="truncate">{c.label}</span>
                  </button>
                );
              })}
            </div>

            {/* Quick Presets */}
            <div>
              <div className="text-[11px] font-semibold text-muted-foreground mb-1.5">
                Quick Demo Samples:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setChannel(p.channel);
                      setContent(p.text);
                    }}
                    className="rounded-full border border-border bg-secondary/50 px-2.5 py-1 text-[11px] hover:border-indigo-400/60 hover:text-indigo-300 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <form onSubmit={handleAnalyze} className="space-y-3">
              <div>
                <label className="text-xs font-medium mb-1.5 block">
                  {channel === 'Screenshot' || channel === 'Image'
                    ? 'Optional OCR / Context Note from Screenshot'
                    : `${channel} Message Content`}
                </label>
                <Textarea
                  value={content}
                  onChange={(e) => setContent(e.target.value)}
                  placeholder="Paste the exact SMS, WhatsApp chat, or Email here..."
                  className="min-h-[145px] text-xs sm:text-sm leading-relaxed"
                />
              </div>

              {/* Screenshot / Image Upload Dropzone */}
              <div className="rounded-xl border border-dashed border-indigo-500/40 bg-indigo-950/15 p-3.5">
                <label className="flex items-center justify-between gap-3 cursor-pointer">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="h-9 w-9 rounded-lg bg-indigo-500/20 flex items-center justify-center shrink-0">
                      <Upload className="h-4 w-4 text-indigo-400" />
                    </div>
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate">
                        {file ? file.name : 'Upload Screenshot or Image (PNG, JPG, WEBP)'}
                      </div>
                      <div className="text-[11px] text-muted-foreground">
                        Detects doctored payment receipts, fake invoices & QR PIN traps
                      </div>
                    </div>
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                  />
                  <Badge variant="cyber" className="shrink-0">
                    {file ? 'Change' : 'Browse'}
                  </Badge>
                </label>

                {previewUrl && (
                  <div className="mt-3 relative rounded-lg overflow-hidden border border-border max-h-44">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={previewUrl}
                      alt="Uploaded scam screenshot preview"
                      className="w-full h-40 object-contain bg-black/40"
                    />
                    <button
                      type="button"
                      onClick={() => handleFileChange(null)}
                      className="absolute top-2 right-2 rounded-md bg-black/70 px-2 py-0.5 text-[10px] text-white"
                    >
                      Remove
                    </button>
                  </div>
                )}
              </div>

              {error && <p className="text-xs text-rose-400">{error}</p>}

              <Button type="submit" size="lg" className="w-full" disabled={analyzing}>
                {analyzing ? (
                  <>
                    <Sparkles className="h-4 w-4 animate-spin" /> Running AI Risk & Failover Pipeline...
                  </>
                ) : (
                  <>
                    <Zap className="h-4 w-4" /> Analyze {channel} Threat Now
                  </>
                )}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right Analysis Output Panel */}
        <div className="xl:col-span-7 space-y-4">
          {result ? (
            <>
              {/* Verdict Hero Card */}
              <Card className="border-indigo-500/35 overflow-hidden">
                <div
                  className="h-1 w-full"
                  style={{ backgroundColor: riskGaugeColor(result.riskScore) }}
                />
                <CardContent className="p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={cn(
                            'rounded-full border px-2.5 py-0.5 text-xs font-bold',
                            riskBadgeStyles(result.riskLevel)
                          )}
                        >
                          {result.riskLevel} RISK
                        </span>
                        <Badge variant="cyber">{result.channel}</Badge>
                        <Badge variant="outline">{result.threatCategory}</Badge>
                      </div>
                      <h2 className="font-display text-lg sm:text-xl font-bold pt-1">
                        {result.simpleSummary}
                      </h2>
                      <p className="text-xs text-muted-foreground">{result.threatExplanation}</p>
                    </div>

                    <div className="flex items-center gap-4 shrink-0 bg-secondary/40 rounded-2xl p-3 border border-border/70">
                      <div className="text-center">
                        <div className="text-[10px] uppercase text-muted-foreground">Risk Score</div>
                        <div
                          className="font-mono text-2xl font-bold"
                          style={{ color: riskGaugeColor(result.riskScore) }}
                        >
                          {result.riskScore}
                        </div>
                      </div>
                      <div className="h-8 w-px bg-border" />
                      <div className="text-center">
                        <div className="text-[10px] uppercase text-muted-foreground">Scam Prob</div>
                        <div className="font-mono text-2xl font-bold text-indigo-300">
                          {result.scamProbability}%
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Trust Meter */}
                  <TrustMeter riskScore={result.riskScore} title="Scan Trust Meter" compact />

                  {/* 5 Psychometric & Risk Bars */}
                  <div className="grid grid-cols-1 sm:grid-cols-5 gap-3 pt-1">
                    {[
                      { label: 'Urgency Score', val: result.urgencyScore, Icon: Clock },
                      { label: 'Fear Score', val: result.fearScore, Icon: ShieldAlert },
                      { label: 'Pressure Score', val: result.pressureScore, Icon: Zap },
                      { label: 'Manipulation', val: result.manipulationScore, Icon: Brain },
                      { label: 'Financial Risk', val: result.financialRisk, Icon: Landmark },
                    ].map((m) => (
                      <div
                        key={m.label}
                        className="rounded-xl border border-border/70 bg-secondary/30 p-2.5 space-y-1.5"
                      >
                        <div className="flex justify-between items-center text-[11px]">
                          <span className="text-muted-foreground flex items-center gap-1">
                            <m.Icon className="h-3 w-3 text-indigo-400" />
                            {m.label}
                          </span>
                          <span className="font-mono font-bold">{m.val}</span>
                        </div>
                        <Progress
                          value={m.val}
                          className="h-1.5"
                          indicatorClassName={
                            m.val >= 75
                              ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                              : m.val >= 45
                                ? 'bg-amber-400'
                                : 'bg-emerald-400'
                          }
                        />
                      </div>
                    ))}
                  </div>

                  {/* 4 Core User Questions */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-1">
                    <div className="rounded-xl border border-rose-500/25 bg-rose-500/5 p-3.5">
                      <div className="text-xs font-bold flex items-center gap-1.5 text-rose-300">
                        <HelpCircle className="h-3.5 w-3.5" /> 1. Is this a scam?
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed">
                        {result.fourQuestions.isThisAScam}
                      </p>
                    </div>
                    <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3.5">
                      <div className="text-xs font-bold flex items-center gap-1.5 text-amber-300">
                        <ShieldAlert className="h-3.5 w-3.5" /> 2. Why is it dangerous?
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed">
                        {result.fourQuestions.whyDangerous}
                      </p>
                    </div>
                    <div className="rounded-xl border border-violet-500/25 bg-violet-500/5 p-3.5">
                      <div className="text-xs font-bold flex items-center gap-1.5 text-violet-300">
                        <AlertOctagon className="h-3.5 w-3.5" /> 3. What happens if I trust it?
                      </div>
                      <p className="mt-1.5 text-xs leading-relaxed">
                        {result.fourQuestions.whatHappensIfTrusted}
                      </p>
                    </div>
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5">
                      <div className="text-xs font-bold flex items-center gap-1.5 text-emerald-300">
                        <CheckCircle2 className="h-3.5 w-3.5" /> 4. What action should I take?
                      </div>
                      <ul className="mt-1.5 space-y-1 text-xs list-disc pl-4">
                        {result.fourQuestions.recommendedAction.map((act, idx) => (
                          <li key={idx}>{act}</li>
                        ))}
                      </ul>
                    </div>
                  </div>

                  {/* Explainable AI Glass-Box Reasoning */}
                  <ExplainableAIPanel xai={result.explainableAI} />

                  {criticalTriggerInfo && (
                    <div
                      className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs flex flex-wrap items-center justify-between gap-2"
                      aria-live="polite"
                    >
                      <span className="font-semibold text-rose-200 flex items-center gap-1.5">
                        <Bell className="h-4 w-4 text-rose-400" />
                        Critical ≥90% Auto-Response Triggered: Investigation + Executive & User Reports + SMS ({criticalTriggerInfo.smsProvider}) + Email ({criticalTriggerInfo.emailProvider})
                      </span>
                    </div>
                  )}

                  {/* Indicators & Orchestrator Metadata */}
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60 text-[11px] text-muted-foreground">
                    <div className="flex flex-wrap gap-1.5">
                      {result.indicators.map((ind, i) => (
                        <Badge key={i} variant="outline" className="text-[10px]">
                          {ind}
                        </Badge>
                      ))}
                    </div>
                    <div className="font-mono text-[10px] text-cyan-400">
                      Model: {result.modelName} · {result.latencyMs}ms · Trace:{' '}
                      {result.failoverTrace.join(' → ')}
                    </div>
                  </div>
                </CardContent>
              </Card>
            </>
          ) : (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              Run a scan to inspect psychometric coercion and scam risk scores.
            </Card>
          )}

          {/* Scan History */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Recent Channel Scans</CardTitle>
              <CardDescription>Click any past scan to inspect its full 4-question breakdown</CardDescription>
            </CardHeader>
            <CardContent className="space-y-2 max-h-60 overflow-y-auto">
              {history.map((s) => (
                <button
                  key={s.id}
                  onClick={() => setResult(s)}
                  className={cn(
                    'w-full text-left flex items-center justify-between gap-3 rounded-xl border p-2.5 text-xs transition-colors',
                    result?.id === s.id
                      ? 'border-indigo-500/50 bg-indigo-500/10'
                      : 'border-border/70 bg-secondary/25 hover:bg-accent/50'
                  )}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      [{s.channel}] {s.threatCategory}
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">{s.content}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-muted-foreground">
                      {formatRelativeTime(s.createdAt)}
                    </span>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                        riskBadgeStyles(s.riskLevel)
                      )}
                    >
                      {s.riskScore}
                    </span>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default function ScannerPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading Scam Scanner...</div>}>
      <ScannerInner />
    </Suspense>
  );
}
