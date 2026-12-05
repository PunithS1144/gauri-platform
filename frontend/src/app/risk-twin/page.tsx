'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  ArrowRight,
  Cpu,
  KeyRound,
  Landmark,
  Lock,
  MessageSquareWarning,
  Mic,
  Network,
  Pause,
  Play,
  RotateCcw,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import type { RiskTwinProfile } from '@/lib/types';
import { cn, riskGaugeColor } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface SimulationResult {
  title: string;
  channel: string;
  rawExposure: number;
  mitigatedRisk: number;
  outcome: string;
  protectedAmountUsd: number;
  lesson: string;
}

const CONSEQUENCE_PATHS: Record<
  string,
  {
    id: string;
    label: string;
    currentScamRisk: number;
    potentialLossUsd: number;
    identityExposure: number;
    threatProbability: number;
    affectedAssets: string[];
    recommendations: string[];
    nodes: { title: string; subtitle: string; riskLevel: string }[];
  }
> = {
  BANK_SMS: {
    id: 'BANK_SMS',
    label: 'Fake Bank SMS → Financial Loss',
    currentScamRisk: 92,
    potentialLossUsd: 2450,
    identityExposure: 86,
    threatProbability: 94,
    affectedAssets: ['Checking / Savings Account', 'Debit Card & NetBanking', 'PAN / KYC Identity'],
    recommendations: [
      'Never click .top or shortened bank KYC links in SMS.',
      'Enable 24h Cooling Period for new payees in G.A.U.R.I Risk Twin.',
      'Call the official number on the back of your bank card.',
    ],
    nodes: [
      { title: 'Fake Bank SMS', subtitle: 'Urgent 2-hr KYC suspension lure', riskLevel: 'HIGH' },
      { title: 'Victim Trusts Message', subtitle: 'Clicks lookalike .top portal', riskLevel: 'HIGH' },
      { title: 'OTP Shared', subtitle: 'Enters login & SMS OTP on spoofed page', riskLevel: 'CRITICAL' },
      { title: 'Bank Access Granted', subtitle: 'Attacker hijacks NetBanking session', riskLevel: 'CRITICAL' },
      { title: 'Money Transfer', subtitle: 'Unauthorized instant payee added', riskLevel: 'CRITICAL' },
      { title: 'Financial Loss', subtitle: '$2,450 drained irreversibly', riskLevel: 'CRITICAL' },
    ],
  },
  VOICE_CLONE: {
    id: 'VOICE_CLONE',
    label: 'AI Voice Clone Call → Wire Loss',
    currentScamRisk: 93,
    potentialLossUsd: 3900,
    identityExposure: 72,
    threatProbability: 89,
    affectedAssets: ['Emergency Wire / UPI Balance', 'Family Phone Trust Graph'],
    recommendations: [
      'Hang up and call the family member back on their saved number.',
      'Use a Family Safe-Word before sending any emergency funds.',
      'Enable Guardian Auto-Notification for CRITICAL calls.',
    ],
    nodes: [
      { title: 'AI Voice Clone Call', subtitle: '89% synthetic relative distress audio', riskLevel: 'HIGH' },
      { title: 'Panic & Secrecy Trap', subtitle: '"Don\'t tell Mom, wire right now"', riskLevel: 'HIGH' },
      { title: 'No Callback Check', subtitle: 'Victim skips saved-number verification', riskLevel: 'CRITICAL' },
      { title: 'Instant Rail Selected', subtitle: 'Zelle / UPI / Wire initiated', riskLevel: 'CRITICAL' },
      { title: 'Irreversible Transfer', subtitle: 'Funds routed to mule account', riskLevel: 'CRITICAL' },
      { title: 'Financial Loss', subtitle: '$3,900 lost in under 4 minutes', riskLevel: 'CRITICAL' },
    ],
  },
};

export default function RiskTwinPage() {
  const { token } = useGauri();
  const [twin, setTwin] = useState<RiskTwinProfile | null>(null);
  const [simulating, setSimulating] = useState(false);
  const [simulation, setSimulation] = useState<SimulationResult | null>(null);
  const [selectedPathId, setSelectedPathId] = useState<'BANK_SMS' | 'VOICE_CLONE'>('BANK_SMS');
  const [activeStep, setActiveStep] = useState(0);
  const [playingPath, setPlayingPath] = useState(true);

  useEffect(() => {
    if (!playingPath) return;
    const timer = setInterval(() => {
      setActiveStep((prev) => (prev + 1) % 6);
    }, 1500);
    return () => clearInterval(timer);
  }, [playingPath, selectedPathId]);

  const loadTwin = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ twin: RiskTwinProfile }>('/api/risk-twin', {}, token);
      setTwin(res.twin);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadTwin();
  }, [loadTwin]);

  const toggleControl = async (controlId: string, enabled: boolean) => {
    const res = await apiFetch<{ twin: RiskTwinProfile }>('/api/risk-twin/controls', {
      method: 'PATCH',
      body: JSON.stringify({ controlId, enabled }),
    });
    setTwin(res.twin);
  };

  const runSimulation = async (scenario: string) => {
    setSimulating(true);
    try {
      const res = await apiFetch<{ simulation: SimulationResult }>('/api/risk-twin/simulate', {
        method: 'POST',
        body: JSON.stringify({ scenario }),
      });
      setSimulation(res.simulation);
    } finally {
      setSimulating(false);
    }
  };

  if (!twin) {
    return <Card className="p-8 text-center text-sm text-muted-foreground">Loading AI Risk Twin™...</Card>;
  }

  const activePath = CONSEQUENCE_PATHS[selectedPathId];

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <Badge variant="cyber" className="mb-1">
          <Network className="h-3 w-3 text-cyan-400" />
          Predictive Digital Vulnerability Twin & Attack Path Simulator
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight">AI Risk Twin™</h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          Visualizes consequences before the victim acts — modeling scam progression, affected assets, and financial impact for {twin.persona}.
        </p>
      </div>

      {/* Flagship Consequence & Scam Path Progression Graph */}
      <Card className="border-indigo-500/40 overflow-hidden">
        <CardHeader className="pb-3 border-b border-border/60">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <Network className="h-4 w-4 text-cyan-400" />
                Interactive Scam Consequence Graph (Before Victim Acts)
              </CardTitle>
              <CardDescription>
                Animated attack progression showing how a single trusted message escalates into financial loss
              </CardDescription>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {Object.values(CONSEQUENCE_PATHS).map((p) => (
                <Button
                  key={p.id}
                  size="sm"
                  variant={selectedPathId === p.id ? 'default' : 'outline'}
                  className="text-xs"
                  onClick={() => {
                    setSelectedPathId(p.id as 'BANK_SMS' | 'VOICE_CLONE');
                    setActiveStep(0);
                  }}
                >
                  {p.id === 'BANK_SMS' ? (
                    <MessageSquareWarning className="h-3.5 w-3.5" />
                  ) : (
                    <Mic className="h-3.5 w-3.5" />
                  )}
                  {p.label}
                </Button>
              ))}
              <Button
                size="sm"
                variant="secondary"
                onClick={() => setPlayingPath(!playingPath)}
                aria-label={playingPath ? 'Pause attack animation' : 'Play attack animation'}
              >
                {playingPath ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                {playingPath ? 'Pause' : 'Play'}
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => setActiveStep(0)}
                aria-label="Reset attack animation"
              >
                <RotateCcw className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="p-5 space-y-5">
          {/* Animated Relationship Graph Nodes */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 items-stretch">
            {activePath.nodes.map((node, idx) => {
              const isReached = idx <= activeStep;
              const isCurrent = idx === activeStep;
              const NodeIcon =
                idx === 0
                  ? selectedPathId === 'BANK_SMS'
                    ? MessageSquareWarning
                    : Mic
                  : idx === 1
                    ? UserCheck
                    : idx === 2
                      ? KeyRound
                      : idx === 3
                        ? Landmark
                        : idx === 4
                          ? ArrowRight
                          : ShieldAlert;

              return (
                <button
                  key={node.title}
                  type="button"
                  onClick={() => {
                    setPlayingPath(false);
                    setActiveStep(idx);
                  }}
                  className={cn(
                    'relative text-left rounded-xl border p-3 transition-all duration-300 flex flex-col justify-between gap-2',
                    isCurrent
                      ? 'border-rose-400 bg-rose-500/20 shadow-[0_0_24px_rgba(244,63,94,0.35)] scale-[1.02]'
                      : isReached
                        ? 'border-indigo-500/50 bg-indigo-500/15'
                        : 'border-border/60 bg-secondary/25 opacity-60'
                  )}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-mono text-[10px] font-bold text-cyan-300">
                      STEP {idx + 1}
                    </span>
                    <NodeIcon
                      className={cn(
                        'h-4 w-4',
                        isCurrent ? 'text-rose-400 animate-pulse' : isReached ? 'text-indigo-300' : 'text-muted-foreground'
                      )}
                    />
                  </div>
                  <div>
                    <div className="text-xs font-bold leading-snug">{node.title}</div>
                    <div className="text-[11px] text-muted-foreground mt-1 leading-tight">
                      {node.subtitle}
                    </div>
                  </div>
                  <div className="h-1 w-full rounded-full bg-secondary overflow-hidden">
                    <div
                      className={cn(
                        'h-full transition-all duration-500',
                        isCurrent ? 'w-full bg-rose-500' : isReached ? 'w-full bg-indigo-500' : 'w-0'
                      )}
                    />
                  </div>
                </button>
              );
            })}
          </div>

          {/* Consequence Telemetry Strip */}
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="rounded-xl border border-border/70 bg-secondary/35 p-3">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-400" /> Current Scam Risk
              </div>
              <div className="font-mono text-xl font-bold text-rose-400 mt-1">
                {activePath.currentScamRisk}/100
              </div>
            </div>
            <div className="rounded-xl border border-border/70 bg-secondary/35 p-3">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Landmark className="h-3.5 w-3.5 text-amber-400" /> Potential Financial Loss
              </div>
              <div className="font-mono text-xl font-bold text-amber-300 mt-1">
                ${activePath.potentialLossUsd.toLocaleString()}
              </div>
            </div>
            <div className="rounded-xl border border-border/70 bg-secondary/35 p-3">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                <UserCheck className="h-3.5 w-3.5 text-indigo-400" /> Identity Exposure
              </div>
              <div className="font-mono text-xl font-bold text-indigo-300 mt-1">
                {activePath.identityExposure}%
              </div>
            </div>
            <div className="rounded-xl border border-border/70 bg-secondary/35 p-3">
              <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                <Cpu className="h-3.5 w-3.5 text-cyan-400" /> Threat Probability
              </div>
              <div className="font-mono text-xl font-bold text-cyan-300 mt-1">
                {activePath.threatProbability}%
              </div>
            </div>
            <div className="col-span-2 lg:col-span-1 rounded-xl border border-border/70 bg-secondary/35 p-3">
              <div className="text-[11px] text-muted-foreground font-semibold">Affected Assets</div>
              <div className="mt-1 flex flex-wrap gap-1">
                {activePath.affectedAssets.map((a) => (
                  <Badge key={a} variant="outline" className="text-[10px]">
                    {a}
                  </Badge>
                ))}
              </div>
            </div>
          </div>

          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5">
            <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5 mb-1.5">
              <ShieldCheck className="h-4 w-4" /> Prevention Recommendations (Break the Attack Chain at Step 1)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-xs text-muted-foreground">
              {activePath.recommendations.map((rec, i) => (
                <div key={i} className="rounded-lg bg-background/45 p-2.5 border border-border/50">
                  {rec}
                </div>
              ))}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Twin Score Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-muted-foreground">Digital Vulnerability Score</div>
            <div
              className="mt-2 font-mono text-3xl font-bold"
              style={{ color: riskGaugeColor(twin.vulnerabilityScore) }}
            >
              {twin.vulnerabilityScore}/100
            </div>
            <Progress value={twin.vulnerabilityScore} className="mt-3 h-2" />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-muted-foreground">Shield Resilience Score</div>
            <div className="mt-2 font-mono text-3xl font-bold text-emerald-400">
              {twin.resilienceScore}/100
            </div>
            <Progress
              value={twin.resilienceScore}
              className="mt-3 h-2"
              indicatorClassName="bg-gradient-to-r from-emerald-500 to-cyan-400"
            />
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-5">
            <div className="text-xs text-muted-foreground">Projected Annual Savings Protected</div>
            <div className="mt-2 font-mono text-3xl font-bold text-indigo-300">
              ${twin.simulatedSavingsUsd.toLocaleString()}
            </div>
            <p className="mt-2 text-[11px] text-muted-foreground">
              Modeled for {twin.persona} behavioral profile
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Protective Controls */}
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle>Interactive Defense Hardening Controls</CardTitle>
            <CardDescription>
              Toggle safeguards to dynamically recalculate your Risk Twin & Unified Risk Score
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {twin.protectiveControls.map((ctrl) => (
              <div
                key={ctrl.id}
                className={cn(
                  'flex items-center justify-between gap-3 rounded-xl border p-3.5 transition-all',
                  ctrl.enabled
                    ? 'border-emerald-500/40 bg-emerald-500/5'
                    : 'border-border bg-secondary/30'
                )}
              >
                <div className="space-y-0.5">
                  <div className="text-sm font-semibold flex items-center gap-2">
                    <Lock className={cn('h-3.5 w-3.5', ctrl.enabled ? 'text-emerald-400' : 'text-muted-foreground')} />
                    {ctrl.label}
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Reduces attack exposure by <span className="text-cyan-400 font-semibold">-{ctrl.riskReduction} pts</span>
                  </div>
                </div>
                <Button
                  size="sm"
                  variant={ctrl.enabled ? 'secondary' : 'default'}
                  onClick={() => toggleControl(ctrl.id, !ctrl.enabled)}
                >
                  {ctrl.enabled ? 'Enabled' : 'Enable'}
                </Button>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* Channel Exposure + Attack Simulator */}
        <div className="lg:col-span-6 space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Channel Vulnerability Vectors</CardTitle>
              <CardDescription>Where scammers most frequently target {twin.persona}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              {twin.topVulnerableChannels.map((ch) => (
                <div key={ch.channel} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold">{ch.channel}</span>
                    <span className="font-mono text-rose-300">{ch.exposure}% exposure</span>
                  </div>
                  <Progress value={ch.exposure} className="h-1.5" />
                  <p className="text-[11px] text-muted-foreground">{ch.reason}</p>
                </div>
              ))}
            </CardContent>
          </Card>

          <Card className="border-indigo-500/35">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Zap className="h-4 w-4 text-cyan-400" />
                What-If Scam Attack Simulator
              </CardTitle>
              <CardDescription>Test your current Twin defenses against modern AI scams</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  disabled={simulating}
                  onClick={() => runSimulation('AI_VOICE_CLONE')}
                >
                  <Play className="h-3.5 w-3.5" /> Deepfake Grandchild Call
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={simulating}
                  onClick={() => runSimulation('DIGITAL_ARREST')}
                >
                  <Play className="h-3.5 w-3.5" /> WhatsApp Digital Arrest
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={simulating}
                  onClick={() => runSimulation('QR_REVERSAL')}
                >
                  <Play className="h-3.5 w-3.5" /> QR Receive-Money Trap
                </Button>
              </div>

              {simulation && (
                <div className="rounded-xl border border-indigo-500/30 bg-secondary/40 p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold">{simulation.title}</span>
                    <Badge
                      variant="cyber"
                      className={
                        simulation.outcome === 'INTERCEPTED_BY_SHIELD'
                          ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                          : 'bg-rose-500/20 text-rose-300 border-rose-500/40'
                      }
                    >
                      {simulation.outcome === 'INTERCEPTED_BY_SHIELD' ? (
                        <span className="flex items-center gap-1">
                          <ShieldCheck className="h-3 w-3" /> Intercepted
                        </span>
                      ) : (
                        <span className="flex items-center gap-1">
                          <Shield className="h-3 w-3" /> Needs Hardening
                        </span>
                      )}
                    </Badge>
                  </div>
                  <div className="text-xs text-muted-foreground">
                    Raw Threat: <span className="font-mono text-rose-400">{simulation.rawExposure}/100</span>{' '}
                    → Residual Risk After Controls:{' '}
                    <span className="font-mono text-cyan-400">{simulation.mitigatedRisk}/100</span>
                  </div>
                  <p className="text-xs flex items-start gap-1.5 text-indigo-200">
                    <Sparkles className="h-3.5 w-3.5 shrink-0 mt-0.5 text-cyan-400" />
                    {simulation.lesson}
                  </p>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
