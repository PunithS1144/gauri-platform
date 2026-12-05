'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Cpu,
  Database,
  Eye,
  Gauge,
  Radio,
  ServerCrash,
  Settings as SettingsIcon,
  ShieldCheck,
  Trash2,
  UserCog,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch, perfMetrics } from '@/lib/api';
import { UI_STRINGS } from '@/lib/i18n';
import type { AIProviderId, AIProviderStatus, UserPersona } from '@/lib/types';
import { cn } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function SettingsPage() {
  const {
    user,
    token,
    language,
    largeText,
    toggleLargeText,
    highContrast,
    toggleHighContrast,
    realtimeMode,
    preferSseFallback,
    setPreferSseFallback,
    clearUserData,
    refreshUser,
  } = useGauri();

  const [clearNotice, setClearNotice] = useState('');

  const [providers, setProviders] = useState<AIProviderStatus[]>([]);
  const [dbEngine, setDbEngine] = useState('PostgreSQL');
  const [realtimeStats, setRealtimeStats] = useState({ wsConnections: 0, sseConnections: 0 });
  const [persona, setPersona] = useState<UserPersona>(user?.persona ?? 'Elderly Parent');
  const [guardianEmail, setGuardianEmail] = useState(user?.guardianEmail ?? '');
  const [simpleMode, setSimpleMode] = useState(user?.simpleMode ?? true);
  const [savedNotice, setSavedNotice] = useState('');

  const loadSettings = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{
        providers: AIProviderStatus[];
        database: string;
        realtime: { wsConnections: number; sseConnections: number };
      }>('/api/settings/providers', {}, token);
      setProviders(res.providers);
      setDbEngine(res.database);
      setRealtimeStats(res.realtime);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  useEffect(() => {
    if (user) {
      setPersona(user.persona);
      setGuardianEmail(user.guardianEmail ?? '');
      setSimpleMode(user.simpleMode);
    }
  }, [user]);

  const toggleOutage = async (providerId: AIProviderId, outage: boolean) => {
    const res = await apiFetch<{ providers: AIProviderStatus[] }>(
      '/api/settings/providers/simulate',
      {
        method: 'POST',
        body: JSON.stringify({ providerId, outage }),
      }
    );
    setProviders(res.providers);
  };

  const saveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    await apiFetch('/api/auth/profile', {
      method: 'PATCH',
      body: JSON.stringify({ persona, guardianEmail, simpleMode }),
    });
    await refreshUser();
    setSavedNotice('Protection profile updated in PostgreSQL!');
    setTimeout(() => setSavedNotice(''), 3000);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div>
        <Badge variant="cyber" className="mb-1">
          <SettingsIcon className="h-3 w-3 text-cyan-400" />
          Orchestration, Failover & Protection Controls
        </Badge>
        <h1 className="font-display text-2xl font-bold tracking-tight">
          {UI_STRINGS[language].pages.settingsTitle}
        </h1>
        <p className="text-xs sm:text-sm text-muted-foreground">
          {UI_STRINGS[language].pages.settingsSubtitle}
        </p>
      </div>

      {/* AI Model Orchestration */}
      <Card className="border-indigo-500/35">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Cpu className="h-4 w-4 text-cyan-400" />
                AI Model Orchestration & Automatic Failover Chain
              </CardTitle>
              <CardDescription>
                Primary: Gemini → Fallback 1: GPT → Fallback 2: Claude → Fallback 3: Open Source Sentinel. Toggle &ldquo;Simulate Outage&rdquo; to test live failover.
              </CardDescription>
            </div>
          </div>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-3">
          {providers.map((p) => (
            <div
              key={p.id}
              className={cn(
                'rounded-2xl border p-4 space-y-3 transition-all',
                p.simulatedOutage
                  ? 'border-rose-500/40 bg-rose-500/5'
                  : p.configured
                    ? 'border-indigo-500/40 bg-indigo-500/10'
                    : 'border-border bg-secondary/35'
              )}
            >
              <div className="flex items-center justify-between">
                <Badge variant="cyber">{p.role}</Badge>
                <span
                  className={cn(
                    'text-[10px] font-bold px-2 py-0.5 rounded-full',
                    p.simulatedOutage
                      ? 'bg-rose-500/20 text-rose-300'
                      : p.configured
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : 'bg-amber-500/20 text-amber-300'
                  )}
                >
                  {p.simulatedOutage
                    ? 'OUTAGE SIMULATED'
                    : p.configured
                      ? 'ACTIVE READY'
                      : 'NO API KEY'}
                </span>
              </div>
              <div>
                <div className="font-display text-sm font-bold">{p.name}</div>
                <div className="font-mono text-[11px] text-muted-foreground">{p.model}</div>
              </div>
              <div className="text-[11px] text-muted-foreground flex justify-between">
                <span>Served: {p.requestsServed}</span>
                <span>{p.lastLatencyMs ? `${p.lastLatencyMs}ms` : 'Standby'}</span>
              </div>
              {p.id !== 'opensource' ? (
                <Button
                  size="sm"
                  variant={p.simulatedOutage ? 'default' : 'outline'}
                  className="w-full text-xs"
                  onClick={() => toggleOutage(p.id, !p.simulatedOutage)}
                >
                  <ServerCrash className="h-3.5 w-3.5" />
                  {p.simulatedOutage ? 'Restore Provider' : 'Simulate Outage'}
                </Button>
              ) : (
                <div className="rounded-lg bg-emerald-500/10 border border-emerald-500/30 py-1.5 text-center text-[11px] font-semibold text-emerald-300">
                  Always-On Local Failsafe
                </div>
              )}
            </div>
          ))}
        </CardContent>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* User Persona & Guardian Preferences */}
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <UserCog className="h-4 w-4 text-indigo-400" />
              User Protection Profile & Family Guardian
            </CardTitle>
            <CardDescription>
              Tailors AI Copilot explanations and Risk Twin™ vulnerability scoring
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={saveProfile} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium mb-1.5 block">Protected User Persona</label>
                  <select
                    value={persona}
                    onChange={(e) => setPersona(e.target.value as UserPersona)}
                    className="w-full h-9 rounded-lg border border-input bg-background/60 px-3 text-sm"
                  >
                    <option value="Elderly Parent">Elderly Parent</option>
                    <option value="Student">Student</option>
                    <option value="Job Seeker">Job Seeker</option>
                    <option value="First-Time Smartphone User">First-Time Smartphone User</option>
                    <option value="Non-Technical User">Non-Technical User</option>
                    <option value="Security Analyst">Security Analyst</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium mb-1.5 block">Family Guardian Email</label>
                  <Input
                    type="email"
                    value={guardianEmail}
                    onChange={(e) => setGuardianEmail(e.target.value)}
                    placeholder="guardian@family.com"
                  />
                </div>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-border bg-secondary/35 p-3.5">
                <div>
                  <div className="text-xs font-semibold">Plain-Language Family Mode</div>
                  <div className="text-[11px] text-muted-foreground">
                    Explains threats without technical jargon for non-technical & elderly users
                  </div>
                </div>
                <Button
                  type="button"
                  size="sm"
                  variant={simpleMode ? 'default' : 'outline'}
                  onClick={() => setSimpleMode(!simpleMode)}
                >
                  {simpleMode ? 'Enabled' : 'Disabled'}
                </Button>
              </div>

              <div className="flex items-center gap-3">
                <Button type="submit">
                  <ShieldCheck className="h-4 w-4" /> Save Protection Profile
                </Button>
                {savedNotice && <span className="text-xs text-emerald-400">{savedNotice}</span>}
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Realtime & Database Telemetry */}
        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Radio className="h-4 w-4 text-cyan-400" />
              Realtime Transport & Database
            </CardTitle>
            <CardDescription>WebSockets primary with automatic SSE fallback</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="rounded-xl border border-border bg-secondary/35 p-3.5 space-y-2 text-xs">
              <div className="flex justify-between">
                <span className="text-muted-foreground">Active Stream Mode</span>
                <Badge variant="cyber">{realtimeMode}</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-muted-foreground">Connected WS / SSE Clients</span>
                <span className="font-mono">
                  {realtimeStats.wsConnections} WS / {realtimeStats.sseConnections} SSE
                </span>
              </div>
              <Button
                size="sm"
                variant="outline"
                className="w-full mt-2"
                onClick={() => setPreferSseFallback(!preferSseFallback)}
              >
                {preferSseFallback
                  ? 'Switch Back to Primary WebSocket'
                  : 'Test Server-Sent Events (SSE) Fallback'}
              </Button>
            </div>

            <div className="rounded-xl border border-border bg-secondary/35 p-3.5 space-y-1.5 text-xs">
              <div className="flex items-center gap-2 font-semibold">
                <Database className="h-4 w-4 text-indigo-400" />
                Database Engine
              </div>
              <div className="font-mono text-indigo-300">{dbEngine}</div>
              <p className="text-[11px] text-muted-foreground">
                Tables: users, scan_records, voice_analyses, risk_snapshots, pipeline_events, alerts, copilot_messages, risk_twins, dataset_samples, reports, investigations, sms_deliveries, email_deliveries
              </p>
            </div>

            <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-indigo-300">
                <Eye className="h-4 w-4 text-cyan-400" />
                Accessibility & Performance Controls
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>Large Text Compatibility</span>
                <Button size="sm" variant={largeText ? 'default' : 'outline'} onClick={toggleLargeText}>
                  {largeText ? 'Enabled' : 'Enable'}
                </Button>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span>High Contrast Support</span>
                <Button size="sm" variant={highContrast ? 'default' : 'outline'} onClick={toggleHighContrast}>
                  {highContrast ? 'Enabled' : 'Enable'}
                </Button>
              </div>
              <div className="pt-1 border-t border-border/50 flex justify-between text-[11px] text-muted-foreground">
                <span className="flex items-center gap-1">
                  <Gauge className="h-3 w-3 text-cyan-400" /> Avg API Latency
                </span>
                <span className="font-mono text-cyan-300">{perfMetrics.avgLatencyMs}ms</span>
              </div>
            </div>

            <div className="rounded-xl border border-rose-500/30 bg-rose-500/5 p-3.5 space-y-2.5 text-xs">
              <div className="flex items-center gap-2 font-semibold text-rose-300">
                <Trash2 className="h-4 w-4" />
                Data Management &amp; Clear Workspace
              </div>
              <p className="text-[11px] text-muted-foreground">
                Clear test scans, chats, alerts, or reset your account to a clean 0/100 baseline.
              </p>
              <div className="flex flex-wrap gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="text-[11px]"
                  onClick={async () => {
                    await clearUserData('SCANS');
                    setClearNotice('Scans & voice history cleared.');
                  }}
                >
                  Clear Scans &amp; Voice
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-[11px]"
                  onClick={async () => {
                    await clearUserData('ALERTS');
                    setClearNotice('Alerts & delivery logs cleared.');
                  }}
                >
                  Clear Alerts
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  className="text-[11px]"
                  onClick={async () => {
                    await clearUserData('ALL');
                    setClearNotice('All workspace data cleared to fresh 0/100 baseline.');
                  }}
                >
                  <Trash2 className="h-3 w-3" /> Clear All Data
                </Button>
              </div>
              {clearNotice && <p className="text-[11px] text-emerald-400">{clearNotice}</p>}
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
