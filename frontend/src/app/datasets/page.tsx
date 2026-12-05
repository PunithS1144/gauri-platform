'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowRight, BookOpen, Database, Search, TrendingUp } from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import type { DatasetSample } from '@/lib/types';
import { cn, riskBadgeStyles } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

const CHANNEL_FILTERS = ['ALL', 'SMS', 'WhatsApp', 'Email', 'Voice Call', 'Deepfake Voice Call', 'Screenshot', 'Image'];

export default function DatasetCenterPage() {
  const router = useRouter();
  const { token } = useGauri();
  const [samples, setSamples] = useState<DatasetSample[]>([]);
  const [channel, setChannel] = useState('ALL');
  const [query, setQuery] = useState('');

  const loadSamples = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ samples: DatasetSample[] }>(
        `/api/datasets?channel=${encodeURIComponent(channel)}&q=${encodeURIComponent(query)}`,
        {},
        token
      );
      setSamples(res.samples);
    } catch {
      // ignore
    }
  }, [token, channel, query]);

  useEffect(() => {
    loadSamples();
  }, [loadSamples]);

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <Database className="h-3 w-3 text-cyan-400" />
            Curated Scam Signature Repository
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">Dataset Center</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Real-world AI scam patterns across SMS, WhatsApp, Email, Deepfake Voice, and Payment Screenshots.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 w-full md:w-auto">
          <Link href="/datasets/transparency">
            <Button variant="outline" size="sm" className="gap-1.5 border-indigo-500/40">
              <BookOpen className="h-3.5 w-3.5 text-cyan-400" />
              How Was This Trained?
            </Button>
          </Link>
          <div className="relative flex-1 md:w-72">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Filter scam signatures..."
              className="pl-9"
            />
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {CHANNEL_FILTERS.map((c) => (
          <button
            key={c}
            onClick={() => setChannel(c)}
            className={cn(
              'rounded-full border px-3 py-1 text-xs font-medium transition-colors',
              channel === c
                ? 'border-indigo-500 bg-indigo-600/25 text-foreground'
                : 'border-border bg-secondary/40 text-muted-foreground hover:text-foreground'
            )}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {samples.map((s) => (
          <Card key={s.id} className="cyber-card-hover flex flex-col justify-between">
            <CardHeader className="pb-2">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5">
                  <Badge variant="cyber">{s.channel}</Badge>
                  <Badge variant="outline">{s.targetGroup}</Badge>
                </div>
                <span
                  className={cn(
                    'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                    riskBadgeStyles(s.severity)
                  )}
                >
                  {s.severity}
                </span>
              </div>
              <CardTitle className="pt-1.5 text-base">{s.title}</CardTitle>
              <CardDescription>{s.category}</CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 flex-1 flex flex-col justify-between">
              <div className="rounded-xl border border-border/70 bg-secondary/35 p-3 text-xs italic text-foreground/90">
                &ldquo;{s.sampleText}&rdquo;
              </div>

              <div className="flex flex-wrap gap-1.5">
                {s.indicators.map((ind, idx) => (
                  <Badge key={idx} variant="outline" className="text-[10px]">
                    {ind}
                  </Badge>
                ))}
              </div>

              <div className="pt-2 border-t border-border/60 flex items-center justify-between gap-2 text-xs">
                <div className="flex items-center gap-3">
                  <span className="text-amber-300 font-mono font-semibold">
                    Avg Loss: ${s.avgFinancialLossUsd.toLocaleString()}
                  </span>
                  <span className="text-rose-400 flex items-center gap-0.5 text-[11px]">
                    <TrendingUp className="h-3 w-3" /> {s.prevalenceTrend}
                  </span>
                </div>

                {s.channel === 'Voice Call' || s.channel === 'Deepfake Voice Call' ? (
                  <Button size="sm" variant="outline" onClick={() => router.push('/voice')}>
                    Test in Voice Lab <ArrowRight className="h-3.5 w-3.5" />
                  </Button>
                ) : (
                  <Button
                    size="sm"
                    onClick={() =>
                      router.push(
                        `/scanner?channel=${encodeURIComponent(s.channel)}&text=${encodeURIComponent(
                          s.sampleText
                        )}`
                      )
                    }
                  >
                    Test in Scanner <ArrowRight className="h-3.5 w-3.5" />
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
