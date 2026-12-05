'use client';

import React, { Suspense, useCallback, useEffect, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  HelpCircle,
  MessageSquareWarning,
  Search,
  ShieldCheck,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import { cn, riskBadgeStyles } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface KnowledgeEntry {
  id: string;
  title: string;
  channel: string;
  severity: string;
  howItWorks: string;
  warningSigns: string[];
  recommendedActions: string[];
  exampleMessages: string[];
}

function KnowledgeInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { token } = useGauri();
  const [query, setQuery] = useState(searchParams?.get('q') ?? '');
  const [entries, setEntries] = useState<KnowledgeEntry[]>([]);

  const loadKnowledge = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ entries: KnowledgeEntry[] }>(
        `/api/knowledge?q=${encodeURIComponent(query)}`,
        {},
        token
      );
      setEntries(res.entries);
    } catch {
      // ignore
    }
  }, [token, query]);

  useEffect(() => {
    loadKnowledge();
  }, [loadKnowledge]);

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <BookOpen className="h-3 w-3 text-cyan-400" />
            Searchable Citizen Defense Library
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">Scam Knowledge Base</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Learn how modern scams work, spot warning signs early, and test real examples in G.A.U.R.I.
          </p>
        </div>

        <div className="relative w-full md:w-80">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            aria-label="Search Scam Knowledge Base"
            placeholder="Search Fake Bank, Digital Arrest, Courier, Job..."
            className="pl-9"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {entries.map((e) => (
          <Card key={e.id} className="cyber-card-hover flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2">
                <Badge variant="cyber">{e.channel}</Badge>
                <span
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                    riskBadgeStyles(e.severity)
                  )}
                >
                  {e.severity}
                </span>
              </div>
              <CardTitle className="text-lg pt-1">{e.title}</CardTitle>
              <CardDescription className="flex items-start gap-1.5 pt-1 text-xs">
                <HelpCircle className="h-3.5 w-3.5 text-indigo-400 shrink-0 mt-0.5" />
                <span>
                  <strong className="text-foreground/90">How It Works: </strong>
                  {e.howItWorks}
                </span>
              </CardDescription>
            </CardHeader>

            <CardContent className="space-y-3 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="rounded-xl border border-amber-500/25 bg-amber-500/5 p-3 space-y-1.5">
                  <div className="font-bold text-amber-300 flex items-center gap-1.5">
                    <AlertTriangle className="h-3.5 w-3.5" /> Warning Signs
                  </div>
                  <ul className="list-disc pl-4 text-[11px] text-muted-foreground space-y-1">
                    {e.warningSigns.map((w, i) => (
                      <li key={i}>{w}</li>
                    ))}
                  </ul>
                </div>

                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3 space-y-1.5">
                  <div className="font-bold text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="h-3.5 w-3.5" /> Recommended Actions
                  </div>
                  <ul className="list-disc pl-4 text-[11px] text-muted-foreground space-y-1">
                    {e.recommendedActions.map((a, i) => (
                      <li key={i}>{a}</li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-secondary/35 p-3 space-y-1.5">
                <div className="font-semibold text-indigo-300 flex items-center gap-1.5">
                  <MessageSquareWarning className="h-3.5 w-3.5" /> Example Message
                </div>
                <p className="italic text-[11px] text-muted-foreground">
                  &ldquo;{e.exampleMessages[0]}&rdquo;
                </p>
              </div>

              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] text-emerald-400 flex items-center gap-1">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Covered by G.A.U.R.I XAI
                </span>
                {e.channel === 'Voice Call' || e.channel === 'Deepfake Voice Call' ? (
                  <Button size="sm" variant="outline" onClick={() => router.push('/voice')}>
                    Test in Voice Intelligence <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() =>
                      router.push(
                        `/scanner?channel=${encodeURIComponent(e.channel)}&text=${encodeURIComponent(
                          e.exampleMessages[0] ?? ''
                        )}`
                      )
                    }
                  >
                    Test Example in Scanner <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}

export default function KnowledgeBasePage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-muted-foreground">Loading Scam Knowledge Base...</div>}>
      <KnowledgeInner />
    </Suspense>
  );
}
