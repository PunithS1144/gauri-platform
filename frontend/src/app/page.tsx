'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  AudioWaveform,
  Bell,
  Bot,
  Brain,
  Clock,
  Cpu,
  Landmark,
  Mail,
  MessageSquareWarning,
  Mic,
  Network,
  ScanSearch,
  ShieldCheck,
  ShieldAlert,
  Sparkles,
  TrendingUp,
  UserCheck,
  Zap,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import { UI_STRINGS } from '@/lib/i18n';
import type { DashboardPayload } from '@/lib/types';
import { cn, formatRelativeTime, riskBadgeStyles, riskGaugeColor } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';
import { TrustMeter } from '@/components/shared/TrustMeter';

export default function DashboardPage() {
  const { user, token, language, liveEvents, lastEventTick, setCopilotDrawerOpen } = useGauri();
  const td = UI_STRINGS[language].dashboard;
  const [data, setData] = useState<DashboardPayload | null>(null);
  const [loading, setLoading] = useState(true);

  const loadDashboard = useCallback(async () => {
    if (!token) return;
    try {
      const payload = await apiFetch<DashboardPayload>('/api/dashboard', {}, token);
      setData(payload);
    } catch (err) {
      console.error('Failed to load dashboard:', err);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard, lastEventTick]);

  if (loading || !data) {
    return (
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-5 gap-4">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i} className="h-32 animate-pulse bg-secondary/40" />
        ))}
      </div>
    );
  }

  const { kpis, riskSnapshot, threatTrends, scamTrends, riskForecast, alertHistory, aiInsights, providers } =
    data;
  const activeProvider = providers.find((p) => !p.simulatedOutage && p.configured) ?? providers[3];
  const gaugeColor = riskGaugeColor(kpis.scamRiskScore);

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Command Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 flex-wrap">
            <Badge variant="cyber" className="text-[11px]">
              <Zap className="h-3 w-3 text-cyan-400" />
              G.A.U.R.I Unified Risk Command
            </Badge>
            <Badge variant="outline" className="text-[11px]">
              Protecting: {user?.persona}
            </Badge>
            <Badge variant="outline" className="text-[11px] text-cyan-400 border-cyan-500/30">
              Engine: {activeProvider?.name}
            </Badge>
          </div>
          <h1 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {td.title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {td.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/scanner">
            <Button size="sm" className="gap-1.5">
              <ScanSearch className="h-4 w-4" /> {td.scanBtn}
            </Button>
          </Link>
          <Link href="/voice">
            <Button size="sm" variant="outline" className="gap-1.5 border-indigo-500/40">
              <Mic className="h-4 w-4 text-violet-400" /> {td.voiceBtn}
            </Button>
          </Link>
          <Button
            size="sm"
            variant="secondary"
            className="gap-1.5"
            onClick={() => setCopilotDrawerOpen(true)}
          >
            <Bot className="h-4 w-4 text-cyan-400" /> {td.copilotBtn}
          </Button>
        </div>
      </div>

      {/* 5 Hero KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        {/* KPI 1: Scam Risk Score */}
        <Card className="cyber-card-hover relative overflow-hidden">
          <div
            className="absolute inset-x-0 top-0 h-0.5"
            style={{ backgroundColor: gaugeColor }}
          />
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground flex items-center gap-1.5">
                <ShieldAlert className="h-3.5 w-3.5 text-rose-400" />
                {td.scamRiskScore}
              </span>
              <span
                className={cn(
                  'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                  riskBadgeStyles(kpis.riskLevel)
                )}
              >
                {kpis.riskLevel}
              </span>
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div className="font-mono text-3xl font-bold tracking-tight" style={{ color: gaugeColor }}>
                {kpis.scamRiskScore}
                <span className="text-sm text-muted-foreground font-normal">/100</span>
              </div>
              <div
                className={cn(
                  'flex items-center gap-0.5 text-xs font-semibold',
                  kpis.scoreDelta > 0 ? 'text-rose-400' : 'text-emerald-400'
                )}
              >
                {kpis.scoreDelta >= 0 ? (
                  <ArrowUpRight className="h-3.5 w-3.5" />
                ) : (
                  <ArrowDownRight className="h-3.5 w-3.5" />
                )}
                {kpis.scoreDelta >= 0 ? `+${kpis.scoreDelta}` : kpis.scoreDelta} pts
              </div>
            </div>
            <Progress
              value={kpis.scamRiskScore}
              className="mt-3 h-1.5"
              indicatorClassName="bg-gradient-to-r from-amber-500 to-rose-500"
            />
          </CardContent>
        </Card>

        {/* KPI 2: Trust Score */}
        <Card className="cyber-card-hover relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-emerald-400 to-cyan-400" />
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{td.trustScore}</span>
              <ShieldCheck className="h-4 w-4 text-emerald-400" />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div className="font-mono text-3xl font-bold text-emerald-400">
                {kpis.trustScore}
                <span className="text-sm text-muted-foreground font-normal">/100</span>
              </div>
              <span className="text-[11px] text-muted-foreground">Digital Safety</span>
            </div>
            <Progress
              value={kpis.trustScore}
              className="mt-3 h-1.5"
              indicatorClassName="bg-gradient-to-r from-emerald-500 to-cyan-400"
            />
          </CardContent>
        </Card>

        {/* KPI 3: Threat Count */}
        <Card className="cyber-card-hover relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-blue-500 to-indigo-500" />
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{td.threatCount}</span>
              <AlertTriangle className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div className="font-mono text-3xl font-bold">{kpis.threatCount}</div>
              <Badge variant="outline" className="text-[10px] border-rose-500/30 text-rose-400">
                {kpis.openAlerts} Open Alerts
              </Badge>
            </div>
            <p className="mt-2.5 text-[11px] text-muted-foreground">
              Blocked across SMS, WhatsApp, Voice & Media
            </p>
          </CardContent>
        </Card>

        {/* KPI 4: AI Confidence */}
        <Card className="cyber-card-hover relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-violet-500 to-fuchsia-500" />
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{td.aiConfidence}</span>
              <Brain className="h-4 w-4 text-violet-400" />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div className="font-mono text-3xl font-bold text-indigo-300">
                {kpis.aiConfidence}%
              </div>
              <span className="text-[11px] text-cyan-400 font-medium">Failover Ready</span>
            </div>
            <Progress value={kpis.aiConfidence} className="mt-3 h-1.5" />
          </CardContent>
        </Card>

        {/* KPI 5: Potential Financial Loss */}
        <Card className="cyber-card-hover relative overflow-hidden">
          <div className="absolute inset-x-0 top-0 h-0.5 bg-gradient-to-r from-cyan-400 to-blue-500" />
          <CardContent className="p-4">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground">{td.potentialLoss}</span>
              <Landmark className="h-4 w-4 text-amber-400" />
            </div>
            <div className="mt-3 flex items-end justify-between">
              <div className="font-mono text-3xl font-bold text-amber-300">
                ${kpis.potentialFinancialLoss.toLocaleString()}
              </div>
              <span className="text-[11px] text-emerald-400 font-medium">Shielded</span>
            </div>
            <p className="mt-2.5 text-[11px] text-muted-foreground">
              Cumulative exposure prevented before transfer
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Live Trust Meter */}
      <TrustMeter riskScore={kpis.scamRiskScore} title="Unified Platform Trust Meter" compact />

      {/* Unified Risk Engine Explanation Banner */}
      {riskSnapshot && (
        <Card className="border-indigo-500/35 bg-gradient-to-r from-blue-950/35 via-indigo-950/35 to-violet-950/35">
          <CardContent className="p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 text-xs font-semibold text-indigo-300">
                <Cpu className="h-4 w-4 text-cyan-400" />
                Unified Explainable Risk Engine — Why Your Score Is {kpis.scamRiskScore}/100
              </div>
              <p className="text-xs sm:text-sm text-foreground/95 leading-relaxed">
                {riskSnapshot.scoreChangeExplanation}
              </p>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <Link href="/alerts">
                <Button size="sm" variant="outline" className="text-xs border-indigo-400/40">
                  <Bell className="h-3.5 w-3.5" /> Mitigate Open Threats
                </Button>
              </Link>
              <Link href="/risk-twin">
                <Button size="sm" className="text-xs">
                  <Network className="h-3.5 w-3.5" /> Harden AI Risk Twin™
                </Button>
              </Link>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Charts Row: Threat Trends + Scam Trends + Risk Forecast */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Threat Trends */}
        <Card className="lg:col-span-5">
          <CardHeader className="pb-1">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Threat Trends</CardTitle>
                <CardDescription>Scam Risk Score vs Trust Score trajectory</CardDescription>
              </div>
              <Badge variant="cyber">Live Telemetry</Badge>
            </div>
          </CardHeader>
          <CardContent className="h-[250px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={threatTrends}>
                <defs>
                  <linearGradient id="riskFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#8B5CF6" stopOpacity={0.45} />
                    <stop offset="95%" stopColor="#8B5CF6" stopOpacity={0.02} />
                  </linearGradient>
                  <linearGradient id="trustFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#06B6D4" stopOpacity={0.35} />
                    <stop offset="95%" stopColor="#06B6D4" stopOpacity={0.02} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="label" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1024',
                    borderColor: 'rgba(99,102,241,0.4)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Area
                  type="monotone"
                  dataKey="riskScore"
                  name="Scam Risk"
                  stroke="#8B5CF6"
                  strokeWidth={2.5}
                  fill="url(#riskFill)"
                />
                <Area
                  type="monotone"
                  dataKey="trustScore"
                  name="Trust Score"
                  stroke="#06B6D4"
                  strokeWidth={2}
                  fill="url(#trustFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Scam Trends by Channel */}
        <Card className="lg:col-span-3">
          <CardHeader className="pb-1">
            <CardTitle>Scam Trends</CardTitle>
            <CardDescription>Avg risk intensity by channel</CardDescription>
          </CardHeader>
          <CardContent className="h-[250px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={scamTrends}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="channel" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1024',
                    borderColor: 'rgba(99,102,241,0.4)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Bar dataKey="avgRisk" name="Avg Risk" fill="#6366F1" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        {/* Risk Forecast */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-1">
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Risk Forecast (7-Day)</CardTitle>
                <CardDescription>Unmitigated exposure vs G.A.U.R.I Shield</CardDescription>
              </div>
              <TrendingUp className="h-4 w-4 text-cyan-400" />
            </div>
          </CardHeader>
          <CardContent className="h-[250px] pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={riskForecast}>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                <XAxis dataKey="day" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#0B1024',
                    borderColor: 'rgba(99,102,241,0.4)',
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                />
                <Line
                  type="monotone"
                  dataKey="unmitigated"
                  name="Without Protection"
                  stroke="#F43F5E"
                  strokeWidth={2}
                  strokeDasharray="4 4"
                />
                <Line
                  type="monotone"
                  dataKey="withGauriShield"
                  name="With G.A.U.R.I Shield"
                  stroke="#10B981"
                  strokeWidth={2.5}
                />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {/* Bottom Dense Grid: Contributing Factors + AI Insights + Alert History + Event Pipeline */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Unified Risk Factors */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle>Contributing Risk Inputs</CardTitle>
            <CardDescription>Weighted attribution across 6 telemetry signals</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {riskSnapshot?.contributingFactors.map((f) => {
              const FactorIcon =
                f.key === 'messageRisk'
                  ? MessageSquareWarning
                  : f.key === 'deepfakeRisk'
                    ? AudioWaveform
                    : f.key === 'voiceRisk'
                      ? Mic
                      : f.key === 'financialRisk'
                        ? Landmark
                        : f.key === 'identityRisk'
                          ? UserCheck
                          : Brain;
              return (
              <div key={f.key} className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-medium flex items-center gap-1.5">
                    <FactorIcon className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    {f.label}
                  </span>
                  <span className="font-mono font-semibold text-indigo-300">
                    {f.score}/100{' '}
                    <span className="text-[10px] text-muted-foreground">
                      (+{f.weightedContribution}w)
                    </span>
                  </span>
                </div>
                <Progress
                  value={f.score}
                  className="h-1.5"
                  indicatorClassName={
                    f.score >= 75
                      ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                      : f.score >= 45
                        ? 'bg-gradient-to-r from-amber-400 to-orange-500'
                        : 'bg-gradient-to-r from-blue-500 to-cyan-400'
                  }
                />
                <p className="text-[11px] text-muted-foreground">{f.reason}</p>
              </div>
              );
            })}
          </CardContent>
        </Card>

        {/* AI Insights & Alert History */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>AI Insights & Alert History</CardTitle>
                <CardDescription>Actionable intelligence & recent intercepts</CardDescription>
              </div>
              <Link href="/alerts" className="text-xs text-indigo-400 hover:underline">
                View All
              </Link>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="space-y-2">
              {aiInsights.map((ins) => (
                <div
                  key={ins.id}
                  className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3 text-xs"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                      {ins.title}
                    </span>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                        riskBadgeStyles(ins.severity)
                      )}
                    >
                      {ins.severity}
                    </span>
                  </div>
                  <p className="mt-1 text-[11px] text-muted-foreground leading-relaxed">
                    {ins.summary}
                  </p>
                </div>
              ))}
            </div>

            <div className="pt-2 border-t border-border/60 space-y-2">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                Recent Alert History
              </div>
              {alertHistory.slice(0, 3).map((a) => (
                <div
                  key={a.id}
                  className="flex items-center justify-between gap-2 rounded-xl border border-border/70 bg-secondary/30 p-2.5 text-xs"
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate flex items-center gap-1.5">
                      <AlertTriangle className="h-3.5 w-3.5 text-rose-400 shrink-0" />
                      {a.title}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {a.channel} · {formatRelativeTime(a.createdAt)}
                    </div>
                  </div>
                  <Badge variant="outline" className="shrink-0 text-[10px]">
                    {a.status}
                  </Badge>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Live Centralized Event Pipeline */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle className="flex items-center gap-1.5">
                  <Clock className="h-4 w-4 text-cyan-400" />
                  Centralized Event Pipeline
                </CardTitle>
                <CardDescription>Real-time WebSocket / SSE audit timeline</CardDescription>
              </div>
              <Activity className="h-4 w-4 text-cyan-400 animate-pulse" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-[385px] overflow-y-auto pr-1">
            {liveEvents.slice(0, 10).map((ev) => (
              <div
                key={ev.id}
                className="relative pl-4 border-l-2 border-indigo-500/40 pb-2 text-xs"
              >
                <span className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-indigo-400" />
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">{ev.title}</span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatRelativeTime(ev.createdAt)}
                  </span>
                </div>
                <p className="mt-0.5 text-[11px] text-muted-foreground">{ev.description}</p>
                <div className="mt-1 flex items-center gap-1.5">
                  <span className="font-mono text-[9px] text-indigo-300 bg-indigo-500/10 px-1.5 py-0.5 rounded">
                    {ev.type}
                  </span>
                  {ev.channel && (
                    <span className="text-[9px] text-muted-foreground">{ev.channel}</span>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Problem Alignment Center: How G.A.U.R.I Stops Scams */}
      <Card className="border-indigo-500/30">
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2 text-base">
                <ShieldCheck className="h-4 w-4 text-emerald-400" />
                How G.A.U.R.I Stops Scams
              </CardTitle>
              <CardDescription>
                Problem Alignment Center — Protecting everyday users before money or personal identity is lost
              </CardDescription>
            </div>
            <Link href="/knowledge">
              <Button size="sm" variant="outline" className="text-xs border-indigo-500/40">
                Explore Scam Knowledge Base →
              </Button>
            </Link>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5 space-y-1">
              <div className="font-bold text-rose-300 flex items-center gap-1.5">
                <AlertTriangle className="h-4 w-4" /> Problem
              </div>
              <p className="text-muted-foreground leading-relaxed">
                Modern scams use SMS, WhatsApp, voice calls, fake bank messages, fake police messages, urgency, fear, and manipulation.
              </p>
            </div>
            <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 space-y-1">
              <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4" /> Solution
              </div>
              <p className="text-muted-foreground leading-relaxed">
                G.A.U.R.I detects scam patterns before money or data is lost — explaining why it was flagged, how the scam works, and what to do next.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
            {[
              { name: 'Fake Bank Scam', icon: Landmark },
              { name: 'Fake Police Scam', icon: ShieldAlert },
              { name: 'Digital Arrest Scam', icon: Bell },
              { name: 'KYC Scam', icon: UserCheck },
              { name: 'Courier Scam', icon: Mail },
              { name: 'Job Scam', icon: Sparkles },
              { name: 'Investment Scam', icon: TrendingUp },
              { name: 'Deepfake Voice Scam', icon: AudioWaveform },
            ].map((cat) => {
              const Icon = cat.icon;
              return (
                <Link
                  key={cat.name}
                  href={`/knowledge?q=${encodeURIComponent(cat.name)}`}
                  className="rounded-xl border border-border/70 bg-secondary/30 hover:border-indigo-500/50 hover:bg-indigo-500/10 p-2.5 text-center transition-all flex flex-col items-center gap-1.5"
                >
                  <Icon className="h-4 w-4 text-indigo-400" />
                  <span className="text-[11px] font-semibold leading-tight">{cat.name}</span>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
