'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Ban,
  Bell,
  CheckCircle2,
  Clock,
  Eye,
  Mail,
  MessageSquareWarning,
  PhoneCall,
  Send,
  ServerCrash,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import { UI_STRINGS } from '@/lib/i18n';
import type {
  AlertItem,
  EmailDeliveryRecord,
  InvestigationRecord,
  SmsDeliveryRecord,
} from '@/lib/types';
import { cn, formatRelativeTime, riskBadgeStyles } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface DeliveryProviderInfo {
  id: string;
  label: string;
  role: string;
  simulatedOutage: boolean;
  requestsServed: number;
}

interface AlertContactsConfig {
  primaryPhone: string;
  secondaryPhone: string;
  primaryEmail: string;
  secondaryEmail: string;
  emergencyContact: string;
  familyContact: string;
}

export default function AlertCenterPage() {
  const { token, language, liveEvents, lastEventTick, clearUserData } = useGauri();
  const tp = UI_STRINGS[language].pages;
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [smsDeliveries, setSmsDeliveries] = useState<SmsDeliveryRecord[]>([]);
  const [emailDeliveries, setEmailDeliveries] = useState<EmailDeliveryRecord[]>([]);
  const [investigations, setInvestigations] = useState<InvestigationRecord[]>([]);
  const [smsProviders, setSmsProviders] = useState<DeliveryProviderInfo[]>([]);
  const [emailProviders, setEmailProviders] = useState<DeliveryProviderInfo[]>([]);
  const [contacts, setContacts] = useState<AlertContactsConfig>({
    primaryPhone: '+1-555-0142',
    secondaryPhone: '+1-555-0188',
    primaryEmail: 'meera.sharma@gauri.ai',
    secondaryEmail: 'arjun.sharma@gauri.ai',
    emergencyContact: '+1-555-911-GUARD',
    familyContact: 'arjun.sharma@gauri.ai',
  });
  const [contactsSaved, setContactsSaved] = useState('');
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'BLOCKED' | 'RESOLVED'>('ALL');

  const loadAlerts = useCallback(async () => {
    if (!token) return;
    try {
      const [alertRes, delivRes, contactRes] = await Promise.all([
        apiFetch<{ alerts: AlertItem[] }>('/api/alerts', {}, token),
        apiFetch<{
          smsDeliveries: SmsDeliveryRecord[];
          emailDeliveries: EmailDeliveryRecord[];
          investigations: InvestigationRecord[];
          providers: { sms: DeliveryProviderInfo[]; email: DeliveryProviderInfo[] };
        }>('/api/deliveries', {}, token),
        apiFetch<{ contacts: AlertContactsConfig }>('/api/alerts/contacts', {}, token),
      ]);
      setAlerts(alertRes.alerts);
      setSmsDeliveries(delivRes.smsDeliveries);
      setEmailDeliveries(delivRes.emailDeliveries);
      setInvestigations(delivRes.investigations);
      setSmsProviders(delivRes.providers.sms);
      setEmailProviders(delivRes.providers.email);
      setContacts(contactRes.contacts);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadAlerts();
  }, [loadAlerts, lastEventTick]);

  const triggerTestSms = async (target: 'ME' | 'FAMILY' | 'EMERGENCY' = 'ME') => {
    await apiFetch('/api/deliveries/sms/test', {
      method: 'POST',
      body: JSON.stringify({ target }),
    });
    await loadAlerts();
  };

  const triggerTestEmail = async (target: 'ME' | 'FAMILY' | 'EMERGENCY' = 'ME') => {
    await apiFetch('/api/deliveries/email/test', {
      method: 'POST',
      body: JSON.stringify({ target }),
    });
    await loadAlerts();
  };

  const saveContacts = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await apiFetch<{ contacts: AlertContactsConfig }>('/api/alerts/contacts', {
      method: 'PATCH',
      body: JSON.stringify(contacts),
    });
    setContacts(res.contacts);
    setContactsSaved('Alert contacts saved!');
    setTimeout(() => setContactsSaved(''), 3000);
  };

  const toggleDeliveryOutage = async (
    kind: 'sms' | 'email',
    providerId: string,
    outage: boolean
  ) => {
    await apiFetch('/api/deliveries/providers/simulate', {
      method: 'POST',
      body: JSON.stringify({ kind, providerId, outage }),
    });
    await loadAlerts();
  };

  const updateStatus = async (id: string, status: AlertItem['status']) => {
    const res = await apiFetch<{ alert: AlertItem }>(`/api/alerts/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
    setAlerts((prev) => prev.map((a) => (a.id === id ? res.alert : a)));
  };

  const filtered = alerts.filter((a) => (filter === 'ALL' ? true : a.status === filter));

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <Bell className="h-3 w-3 text-rose-400" />
            Real-Time Threat Triage, Auto-Investigations & SMS/Email Relay
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">{tp.alertsTitle}</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {tp.alertsSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex gap-1.5 bg-secondary/50 p-1 rounded-xl">
            {(['ALL', 'OPEN', 'BLOCKED', 'RESOLVED'] as const).map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={cn(
                  'px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                  filter === f ? 'bg-indigo-600 text-white' : 'text-muted-foreground hover:text-foreground'
                )}
              >
                {f}
              </button>
            ))}
          </div>
          <Button
            size="sm"
            variant="outline"
            className="text-xs text-rose-300 border-rose-500/35"
            onClick={async () => {
              await clearUserData('ALERTS');
              await loadAlerts();
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Alerts
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        <div className="xl:col-span-7 space-y-3">
          {filtered.length === 0 ? (
            <Card className="p-8 text-center text-sm text-muted-foreground">
              No alerts matching filter &ldquo;{filter}&rdquo;.
            </Card>
          ) : (
            filtered.map((a) => (
              <Card key={a.id} className="cyber-card-hover">
                <CardContent className="p-4 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span
                          className={cn(
                            'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                            riskBadgeStyles(a.severity)
                          )}
                        >
                          {a.severity}
                        </span>
                        <Badge variant="cyber">{a.channel}</Badge>
                        <Badge variant="outline">{a.status}</Badge>
                      </div>
                      <h3 className="font-display text-sm sm:text-base font-bold pt-1">{a.title}</h3>
                      <p className="text-xs text-muted-foreground">{a.description}</p>
                    </div>
                    <div className="text-right shrink-0">
                      <div className="font-mono text-lg font-bold text-rose-400">{a.riskScore}/100</div>
                      <div className="text-[11px] text-amber-300">
                        ~${a.estimatedLossUsd.toLocaleString()} at risk
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-border/60">
                    <span className="text-[11px] text-emerald-300">
                      Action: {a.recommendedAction}
                    </span>
                    <div className="flex gap-1.5">
                      {a.status !== 'ACKNOWLEDGED' && a.status !== 'BLOCKED' && (
                        <Button
                          size="sm"
                          variant="outline"
                          className="h-7 text-[11px]"
                          onClick={() => updateStatus(a.id, 'ACKNOWLEDGED')}
                        >
                          <Eye className="h-3 w-3" /> Acknowledge
                        </Button>
                      )}
                      {a.status !== 'BLOCKED' && (
                        <Button
                          size="sm"
                          variant="destructive"
                          className="h-7 text-[11px]"
                          onClick={() => updateStatus(a.id, 'BLOCKED')}
                        >
                          <Ban className="h-3 w-3" /> Block Sender
                        </Button>
                      )}
                      {a.status !== 'RESOLVED' && (
                        <Button
                          size="sm"
                          variant="secondary"
                          className="h-7 text-[11px]"
                          onClick={() => updateStatus(a.id, 'RESOLVED')}
                        >
                          <CheckCircle2 className="h-3 w-3 text-emerald-400" /> Resolve
                        </Button>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>

        {/* Event Pipeline Audit Log */}
        <Card className="xl:col-span-5 h-fit">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Centralized Event Pipeline History</CardTitle>
                <CardDescription>Immutable timeline stored in PostgreSQL</CardDescription>
              </div>
              <Activity className="h-4 w-4 text-cyan-400 animate-pulse" />
            </div>
          </CardHeader>
          <CardContent className="space-y-2.5 max-h-[580px] overflow-y-auto">
            {liveEvents.map((ev) => (
              <div
                key={ev.id}
                className="rounded-xl border border-border/70 bg-secondary/30 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5 text-indigo-400 shrink-0" />
                    {ev.title}
                  </span>
                  <span className="text-[10px] text-muted-foreground shrink-0">
                    {formatRelativeTime(ev.createdAt)}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">{ev.description}</p>
                <div className="flex items-center gap-2 pt-0.5">
                  <Badge variant="outline" className="text-[9px] font-mono">
                    {ev.type}
                  </Badge>
                  {ev.riskDelta !== undefined && ev.riskDelta !== 0 && (
                    <span
                      className={cn(
                        'font-mono text-[10px] font-bold',
                        ev.riskDelta > 0 ? 'text-rose-400' : 'text-emerald-400'
                      )}
                    >
                      {ev.riskDelta > 0 ? `+${ev.riskDelta}` : ev.riskDelta} risk pts
                    </span>
                  )}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Critical >=90% Automated Investigations + SMS Delivery + Email Delivery */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Investigations & Response Timeline */}
        <Card className="lg:col-span-4">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-4 w-4 text-cyan-400" />
              Auto-Investigations (Score ≥ 90%)
            </CardTitle>
            <CardDescription>Response timeline & containment status</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 max-h-[380px] overflow-y-auto">
            {investigations.map((inv) => (
              <div
                key={inv.id}
                className="rounded-xl border border-indigo-500/30 bg-secondary/35 p-3 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-bold truncate">{inv.title}</span>
                  <Badge variant="cyber" className="shrink-0 text-[10px]">
                    {inv.status}
                  </Badge>
                </div>
                <div className="text-[11px] text-emerald-300 font-medium">
                  Mitigation: {inv.mitigationStatus}
                </div>
                <div className="space-y-1.5 border-l-2 border-cyan-500/40 pl-3 pt-1">
                  {inv.responseTimeline.map((t, idx) => (
                    <div key={idx} className="text-[11px]">
                      <div className="font-semibold text-foreground/90">{t.step}</div>
                      <div className="text-muted-foreground">{t.detail}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </CardContent>
        </Card>

        {/* SMS Delivery (Twilio -> MSG91 -> Fast2SMS) */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <MessageSquareWarning className="h-4 w-4 text-indigo-400" />
                  SMS Delivery Pipeline
                </CardTitle>
                <CardDescription>Twilio → MSG91 → Fast2SMS</CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => triggerTestSms('ME')}>
                <Send className="h-3 w-3" /> Send SMS To Me
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => triggerTestSms('FAMILY')}>
                <Send className="h-3 w-3" /> Send To Family
              </Button>
              <Button size="sm" variant="destructive" className="h-7 text-[10px]" onClick={() => triggerTestSms('EMERGENCY')}>
                <Send className="h-3 w-3" /> Emergency Contact
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {smsProviders.map((sp) => (
                <button
                  key={sp.id}
                  onClick={() => toggleDeliveryOutage('sms', sp.id, !sp.simulatedOutage)}
                  className={cn(
                    'rounded-lg border px-2 py-1 text-[10px] font-semibold flex items-center gap-1 transition-colors',
                    sp.simulatedOutage
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  )}
                  title="Click to simulate outage / failover"
                >
                  <ServerCrash className="h-3 w-3" />
                  {sp.id.toUpperCase()} ({sp.simulatedOutage ? 'DOWN' : 'UP'})
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[290px] overflow-y-auto">
              {smsDeliveries.map((s) => (
                <div
                  key={s.id}
                  className="rounded-xl border border-border/70 bg-secondary/30 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-indigo-300">{s.providerLabel}</span>
                    <Badge className="bg-emerald-500/15 text-emerald-300 text-[10px]">
                      {s.status}
                    </Badge>
                  </div>
                  <p className="text-[11px] text-muted-foreground line-clamp-2">{s.message}</p>
                  <div className="flex flex-wrap justify-between gap-1 text-[10px] text-muted-foreground pt-1">
                    <span>Queue: {s.queueStatus} · {s.deliveredStatus}</span>
                    <span>{formatRelativeTime(s.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Email Delivery (SendGrid -> Gmail SMTP -> Outlook SMTP) */}
        <Card className="lg:col-span-4">
          <CardHeader className="pb-2">
            <div className="flex items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <Mail className="h-4 w-4 text-violet-400" />
                  Email Delivery Pipeline
                </CardTitle>
                <CardDescription>SendGrid → Gmail SMTP → Outlook SMTP</CardDescription>
              </div>
            </div>
            <div className="flex flex-wrap gap-1.5 pt-2">
              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => triggerTestEmail('ME')}>
                <Send className="h-3 w-3" /> Send Email To Me
              </Button>
              <Button size="sm" variant="outline" className="h-7 text-[10px]" onClick={() => triggerTestEmail('FAMILY')}>
                <Send className="h-3 w-3" /> Send To Family
              </Button>
              <Button size="sm" variant="destructive" className="h-7 text-[10px]" onClick={() => triggerTestEmail('EMERGENCY')}>
                <Send className="h-3 w-3" /> Emergency Contact
              </Button>
            </div>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex flex-wrap gap-1.5">
              {emailProviders.map((ep) => (
                <button
                  key={ep.id}
                  onClick={() => toggleDeliveryOutage('email', ep.id, !ep.simulatedOutage)}
                  className={cn(
                    'rounded-lg border px-2 py-1 text-[10px] font-semibold flex items-center gap-1 transition-colors',
                    ep.simulatedOutage
                      ? 'border-rose-500/40 bg-rose-500/15 text-rose-300'
                      : 'border-emerald-500/35 bg-emerald-500/10 text-emerald-300'
                  )}
                  title="Click to simulate outage / failover"
                >
                  <ServerCrash className="h-3 w-3" />
                  {ep.id.replace('_smtp', '').toUpperCase()} ({ep.simulatedOutage ? 'DOWN' : 'UP'})
                </button>
              ))}
            </div>

            <div className="space-y-2 max-h-[290px] overflow-y-auto">
              {emailDeliveries.map((e) => (
                <div
                  key={e.id}
                  className="rounded-xl border border-border/70 bg-secondary/30 p-3 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-violet-300">{e.providerLabel}</span>
                    <Badge className="bg-emerald-500/15 text-emerald-300 text-[10px]">
                      {e.deliveryStatus}
                    </Badge>
                  </div>
                  <div className="font-medium truncate">{e.subject}</div>
                  <div className="flex justify-between text-[10px] text-muted-foreground pt-0.5">
                    <span>To: {e.recipient}</span>
                    <span>{formatRelativeTime(e.timestamp)}</span>
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* User-Controlled Real Alert Contacts Configuration */}
      <Card className="border-indigo-500/35">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <PhoneCall className="h-4 w-4 text-cyan-400" />
            Real Alert Contact Configuration
          </CardTitle>
          <CardDescription>
            Configure where SMS and Email alerts are routed when threats are detected
          </CardDescription>
        </CardHeader>
        <CardContent>
          <form onSubmit={saveContacts} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 text-xs">
            <div>
              <label className="font-medium mb-1 block">Primary Phone</label>
              <Input
                value={contacts.primaryPhone}
                onChange={(e) => setContacts({ ...contacts, primaryPhone: e.target.value })}
                aria-label="Primary Phone"
              />
            </div>
            <div>
              <label className="font-medium mb-1 block">Secondary Phone</label>
              <Input
                value={contacts.secondaryPhone}
                onChange={(e) => setContacts({ ...contacts, secondaryPhone: e.target.value })}
                aria-label="Secondary Phone"
              />
            </div>
            <div>
              <label className="font-medium mb-1 block">Primary Email</label>
              <Input
                type="email"
                value={contacts.primaryEmail}
                onChange={(e) => setContacts({ ...contacts, primaryEmail: e.target.value })}
                aria-label="Primary Email"
              />
            </div>
            <div>
              <label className="font-medium mb-1 block">Secondary Email</label>
              <Input
                type="email"
                value={contacts.secondaryEmail}
                onChange={(e) => setContacts({ ...contacts, secondaryEmail: e.target.value })}
                aria-label="Secondary Email"
              />
            </div>
            <div>
              <label className="font-medium mb-1 block">Emergency Contact</label>
              <Input
                value={contacts.emergencyContact}
                onChange={(e) => setContacts({ ...contacts, emergencyContact: e.target.value })}
                aria-label="Emergency Contact"
              />
            </div>
            <div>
              <label className="font-medium mb-1 block">Family Contact</label>
              <Input
                value={contacts.familyContact}
                onChange={(e) => setContacts({ ...contacts, familyContact: e.target.value })}
                aria-label="Family Contact"
              />
            </div>
            <div className="sm:col-span-2 lg:col-span-3 flex items-center gap-3 pt-1">
              <Button type="submit" size="sm">
                <ShieldCheck className="h-3.5 w-3.5" /> Save Alert Contacts
              </Button>
              {contactsSaved && <span className="text-xs text-emerald-400">{contactsSaved}</span>}
            </div>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
