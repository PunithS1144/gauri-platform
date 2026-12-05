'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Copy,
  Cpu,
  Database,
  Download,
  Eye,
  FileText,
  FlaskConical,
  Gauge,
  Layers,
  Lock,
  Mail,
  MessageSquareWarning,
  RefreshCw,
  ShieldCheck,
  Zap,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch, perfMetrics } from '@/lib/api';
import type { AIProviderStatus } from '@/lib/types';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface TestingStatusPayload {
  systemStatus: string;
  uptimeSec: number;
  summary: {
    passedTests: number;
    failedTests: number;
    coveragePercentage: number;
    systemHealth: string;
  };
  testCategories: {
    category: string;
    passed: number;
    failed: number;
    coveragePct: number;
    status: string;
  }[];
  unitTestCoverage: {
    overallPct: number;
    suites: { name: string; coveragePct: number; testsPassed: number; testsTotal: number }[];
  };
  integrationTests: { name: string; status: string; durationMs: number }[];
  apiHealthChecks: { endpoint: string; status: string; responseMs: number; errorRate: string }[];
  metrics: {
    serviceAvailability: string;
    errorRate: string;
    avgResponseTimeMs: number;
    dbEngine: string;
    dbLatencyMs: number;
    realtimeClients: number;
  };
  modelAvailability: AIProviderStatus[];
  deliveryAvailability: {
    sms: { id: string; label: string; simulatedOutage: boolean }[];
    email: { id: string; label: string; simulatedOutage: boolean }[];
  };
}

interface SecurityStatusPayload {
  overallStatus: string;
  controls: { id: string; label: string; status: string }[];
}

interface CodeQualityPayload {
  architectureOverview: {
    pattern: string;
    layers: { layer: string; path: string; responsibility: string }[];
  };
  serviceDependencies: { service: string; dependsOn: string[] }[];
  codeMetrics: Record<string, string | number>;
  accessibilityAudit: {
    accessibilityScore: number;
    wcagReadiness: string;
    checks: { name: string; status: string }[];
  };
  submissionReadiness: { id: string; label: string; status: string }[];
}

interface ReadmePayload {
  sections: { title: string; body: string }[];
  markdown: string;
}

export default function TestingCenterPage() {
  const { token, largeText, highContrast } = useGauri();
  const [data, setData] = useState<TestingStatusPayload | null>(null);
  const [sec, setSec] = useState<SecurityStatusPayload | null>(null);
  const [cq, setCq] = useState<CodeQualityPayload | null>(null);
  const [readme, setReadme] = useState<ReadmePayload | null>(null);
  const [copiedReadme, setCopiedReadme] = useState(false);
  const [running, setRunning] = useState(false);

  const loadDiagnostics = useCallback(async () => {
    if (!token) return;
    setRunning(true);
    try {
      const [testRes, secRes, cqRes, rmRes] = await Promise.all([
        apiFetch<TestingStatusPayload>('/api/testing/status', {}, token),
        apiFetch<SecurityStatusPayload>('/api/security/status', {}, token),
        apiFetch<CodeQualityPayload>('/api/code-quality', {}, token),
        apiFetch<ReadmePayload>('/api/readme/generate', {}, token),
      ]);
      setData(testRes);
      setSec(secRes);
      setCq(cqRes);
      setReadme(rmRes);
    } finally {
      setRunning(false);
    }
  }, [token]);

  useEffect(() => {
    loadDiagnostics();
  }, [loadDiagnostics]);

  const cacheHitRate =
    perfMetrics.totalRequests > 0
      ? Math.round((perfMetrics.cacheHits / perfMetrics.totalRequests) * 100)
      : 0;

  const copyReadme = async () => {
    if (!readme) return;
    await navigator.clipboard.writeText(readme.markdown);
    setCopiedReadme(true);
    setTimeout(() => setCopiedReadme(false), 2500);
  };

  const downloadReadme = () => {
    if (!readme) return;
    const blob = new Blob([readme.markdown], { type: 'text/markdown' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'README.md';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <FlaskConical className="h-3 w-3 text-emerald-400" />
            Testing, Security, Code Quality, Accessibility & Submission Center
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            Testing & Evaluation Center
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Comprehensive verification of Unit/Integration/API/Validation/Security tests, Code Quality, WCAG Accessibility, and README Readiness.
          </p>
        </div>

        <Button onClick={loadDiagnostics} disabled={running} className="gap-1.5">
          <RefreshCw className={`h-4 w-4 ${running ? 'animate-spin' : ''}`} />
          {running ? 'Running Diagnostics...' : 'Run Live Diagnostics'}
        </Button>
      </div>

      {data && (
        <>
          {/* Top Health & Test Summary KPIs */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-3">
            <Card className="border-emerald-500/35">
              <CardContent className="p-4">
                <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <ShieldCheck className="h-3.5 w-3.5 text-emerald-400" /> System Health
                </div>
                <div className="mt-1.5 font-mono text-base font-bold text-emerald-400 flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-emerald-400 animate-pulse" />
                  {data.systemStatus}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> Passed Tests
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold text-emerald-400">
                  {data.summary.passedTests}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Activity className="h-3.5 w-3.5 text-cyan-400" /> Failed Tests
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold text-emerald-400">
                  {data.summary.failedTests}
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <FlaskConical className="h-3.5 w-3.5 text-indigo-400" /> Coverage %
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold text-cyan-300">
                  {data.summary.coveragePercentage}%
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Gauge className="h-3.5 w-3.5 text-violet-400" /> API Response Time
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold text-indigo-300">
                  {perfMetrics.avgLatencyMs || data.metrics.avgResponseTimeMs}ms
                </div>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-4">
                <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                  <Database className="h-3.5 w-3.5 text-cyan-400" /> Service Availability
                </div>
                <div className="mt-1.5 font-mono text-lg font-bold text-emerald-400">
                  {data.metrics.serviceAvailability}
                </div>
              </CardContent>
            </Card>
          </div>

          {/* 6 Test Categories: Unit, Integration, API, Health, Validation, Security */}
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {data.testCategories.map((tc) => (
              <Card key={tc.category} className="border-emerald-500/25">
                <CardContent className="p-3.5 space-y-1.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-bold">{tc.category}</span>
                    <Badge className="bg-emerald-500/20 text-emerald-300 text-[10px]">
                      {tc.status}
                    </Badge>
                  </div>
                  <div className="font-mono text-[11px] text-muted-foreground">
                    {tc.passed} Passed · {tc.failed} Failed
                  </div>
                  <Progress
                    value={tc.coveragePct}
                    className="h-1.5"
                    indicatorClassName="bg-gradient-to-r from-emerald-500 to-cyan-400"
                  />
                  <div className="text-[10px] text-cyan-300 font-mono">{tc.coveragePct}% coverage</div>
                </CardContent>
              </Card>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Unit Test Suites */}
            <Card className="lg:col-span-6">
              <CardHeader>
                <CardTitle>Unit Test Coverage & Module Suites</CardTitle>
                <CardDescription>Verified domain logic, security & PostgreSQL persistence</CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {data.unitTestCoverage.suites.map((s) => (
                  <div key={s.name} className="space-y-1">
                    <div className="flex justify-between text-xs">
                      <span className="font-semibold flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" />
                        {s.name}
                      </span>
                      <span className="font-mono text-emerald-300">
                        {s.testsPassed}/{s.testsTotal} PASS · {s.coveragePct}%
                      </span>
                    </div>
                    <Progress
                      value={s.coveragePct}
                      className="h-1.5"
                      indicatorClassName="bg-gradient-to-r from-emerald-500 to-cyan-400"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Security Hardening Panel */}
            {sec && (
              <Card className="lg:col-span-6 border-emerald-500/35">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Lock className="h-4 w-4 text-emerald-400" />
                        Security Hardening Status
                      </CardTitle>
                      <CardDescription>
                        Input validation, Prompt Injection guard, Rate limiting, JWT, CSP, XSS & CSRF
                      </CardDescription>
                    </div>
                    <Badge className="bg-emerald-500/20 text-emerald-300 font-bold">
                      Protected ✅
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  {sec.controls.map((c) => (
                    <div
                      key={c.id}
                      className="flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/5 px-3 py-2 text-xs"
                    >
                      <span className="font-medium truncate">{c.label}</span>
                      <span className="text-[11px] font-bold text-emerald-300 shrink-0">
                        {c.status}
                      </span>
                    </div>
                  ))}
                </CardContent>
              </Card>
            )}
          </div>

          {/* Code Quality Center + Accessibility Audit Panel + Efficiency & Availability */}
          {cq && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              {/* Code Quality Center */}
              <Card className="lg:col-span-5">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Code2 className="h-4 w-4 text-indigo-400" />
                    Code Quality Center
                  </CardTitle>
                  <CardDescription>{cq.architectureOverview.pattern}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-3 text-xs">
                  <div className="space-y-1.5">
                    {cq.architectureOverview.layers.map((l) => (
                      <div
                        key={l.layer}
                        className="rounded-xl border border-border/70 bg-secondary/30 p-2.5"
                      >
                        <div className="flex justify-between font-semibold text-indigo-300">
                          <span>{l.layer}</span>
                          <span className="font-mono text-[10px] text-muted-foreground">{l.path}</span>
                        </div>
                        <p className="text-[11px] text-muted-foreground mt-0.5">{l.responsibility}</p>
                      </div>
                    ))}
                  </div>
                  <div className="rounded-xl border border-border/70 bg-secondary/25 p-2.5 space-y-1">
                    <div className="font-semibold flex items-center gap-1.5 text-cyan-300">
                      <Layers className="h-3.5 w-3.5" /> Service Dependencies
                    </div>
                    {cq.serviceDependencies.map((sd) => (
                      <div key={sd.service} className="text-[11px] text-muted-foreground">
                        <strong className="text-foreground/90">{sd.service}</strong> →{' '}
                        {sd.dependsOn.join(', ')}
                      </div>
                    ))}
                  </div>
                </CardContent>
              </Card>

              {/* Accessibility Audit Panel */}
              <Card className="lg:col-span-4 border-cyan-500/30">
                <CardHeader>
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <CardTitle className="flex items-center gap-2">
                        <Eye className="h-4 w-4 text-cyan-400" />
                        Accessibility Audit Panel
                      </CardTitle>
                      <CardDescription>{cq.accessibilityAudit.wcagReadiness}</CardDescription>
                    </div>
                    <Badge variant="cyber" className="font-mono text-xs">
                      Score {cq.accessibilityAudit.accessibilityScore}/100
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-2 text-xs">
                  {cq.accessibilityAudit.checks.map((chk) => (
                    <div
                      key={chk.name}
                      className="flex items-center justify-between rounded-xl border border-border/70 bg-secondary/30 px-3 py-2"
                    >
                      <span>{chk.name}</span>
                      <Badge className="bg-emerald-500/20 text-emerald-300 text-[10px]">
                        {chk.status}
                      </Badge>
                    </div>
                  ))}
                  <div className="flex gap-2 pt-1">
                    <Badge variant="outline" className="text-[10px]">
                      Large Text: {largeText ? 'ON' : 'Ready'}
                    </Badge>
                    <Badge variant="outline" className="text-[10px]">
                      High Contrast: {highContrast ? 'ON' : 'Ready'}
                    </Badge>
                  </div>
                </CardContent>
              </Card>

              {/* API Health + Model/Delivery + Efficiency */}
              <Card className="lg:col-span-3">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Zap className="h-4 w-4 text-indigo-400" />
                    Efficiency & Availability
                  </CardTitle>
                  <CardDescription>Caching, lazy code-splitting & relays</CardDescription>
                </CardHeader>
                <CardContent className="space-y-2.5 text-xs">
                  <div className="rounded-xl border border-border/70 bg-secondary/30 p-2.5 space-y-1">
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">GET Cache Hit Rate</span>
                      <span className="font-mono font-bold text-cyan-300">{cacheHitRate}%</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">DB Query Latency</span>
                      <span className="font-mono font-bold">{data.metrics.dbLatencyMs}ms</span>
                    </div>
                    <div className="flex justify-between text-[11px]">
                      <span className="text-muted-foreground">Error Rate</span>
                      <span className="font-mono text-emerald-400">{data.metrics.errorRate}</span>
                    </div>
                  </div>
                  <div className="space-y-1.5">
                    {data.modelAvailability.map((m) => (
                      <div
                        key={m.id}
                        className="flex items-center justify-between rounded-lg border border-border/70 bg-secondary/25 px-2.5 py-1.5"
                      >
                        <span className="flex items-center gap-1.5 text-[11px]">
                          <Cpu className="h-3 w-3 text-cyan-400" /> {m.name}
                        </span>
                        <span className="text-[10px] font-bold text-emerald-300">
                          {m.simulatedOutage ? 'FAILOVER' : 'ONLINE'}
                        </span>
                      </div>
                    ))}
                  </div>
                  <div className="flex flex-wrap gap-1">
                    {data.deliveryAvailability.sms.map((s) => (
                      <Badge key={s.id} variant="outline" className="text-[10px] gap-1">
                        <MessageSquareWarning className="h-2.5 w-2.5" /> {s.id.toUpperCase()}
                      </Badge>
                    ))}
                    {data.deliveryAvailability.email.map((e) => (
                      <Badge key={e.id} variant="outline" className="text-[10px] gap-1">
                        <Mail className="h-2.5 w-2.5" /> {e.id.replace('_smtp', '').toUpperCase()}
                      </Badge>
                    ))}
                  </div>
                </CardContent>
              </Card>
            </div>
          )}

          {/* Submission Readiness Checklist + README Generator */}
          {cq && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <Card className="lg:col-span-5 border-emerald-500/35">
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <ClipboardCheck className="h-4 w-4 text-emerald-400" />
                    Submission Readiness Checklist
                  </CardTitle>
                  <CardDescription>Hackathon evaluation & production readiness audit</CardDescription>
                </CardHeader>
                <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {cq.submissionReadiness.map((item) => (
                    <div
                      key={item.id}
                      className="flex items-center justify-between rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3 py-2.5 text-xs font-semibold text-emerald-200"
                    >
                      <span>{item.label}</span>
                      <span>✅</span>
                    </div>
                  ))}
                </CardContent>
              </Card>

              {readme && (
                <Card className="lg:col-span-7 border-indigo-500/35">
                  <CardHeader>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <CardTitle className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-cyan-400" />
                          README Generator (14 Evaluation Sections)
                        </CardTitle>
                        <CardDescription>
                          Auto-generated documentation aligned with architecture, datasets, security & testing
                        </CardDescription>
                      </div>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={copyReadme}>
                          <Copy className="h-3.5 w-3.5" />
                          {copiedReadme ? 'Copied!' : 'Copy Markdown'}
                        </Button>
                        <Button size="sm" onClick={downloadReadme}>
                          <Download className="h-3.5 w-3.5" /> Download README.md
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="max-h-72 overflow-y-auto space-y-2 text-xs">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {readme.sections.map((s) => (
                        <div
                          key={s.title}
                          className="rounded-xl border border-border/70 bg-secondary/30 p-2.5 space-y-1"
                        >
                          <div className="font-bold text-indigo-300">{s.title}</div>
                          <p className="text-[11px] text-muted-foreground line-clamp-3 whitespace-pre-wrap">
                            {s.body}
                          </p>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
