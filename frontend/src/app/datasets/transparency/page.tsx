'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  BookOpen,
  Brain,
  CheckCircle2,
  Database,
  Layers,
  Sparkles,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Progress } from '@/components/ui/progress';

interface TransparencyDataset {
  id: string;
  name: string;
  organization: string;
  purpose: string;
  recordCount: string;
  features: string[];
  accuracy: number;
  precision: number;
  recall: number;
  f1Score: number;
  explainabilityMetrics: {
    shapCoverage: number;
    ruleFidelity: number;
    calibrationScore: number;
  };
  featureImportance: { feature: string; importance: number }[];
}

interface TransparencyPayload {
  datasets: TransparencyDataset[];
  overallEnsemble: {
    accuracy: number;
    precision: number;
    recall: number;
    f1Score: number;
    falsePositiveRate: number;
    xaiAttributionCoverage: number;
  };
}

export default function DatasetTransparencyPage() {
  const { token } = useGauri();
  const [data, setData] = useState<TransparencyPayload | null>(null);

  const loadTransparency = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<TransparencyPayload>('/api/datasets/transparency', {}, token);
      setData(res);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadTransparency();
  }, [loadTransparency]);

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <BookOpen className="h-3 w-3 text-cyan-400" />
            Dataset Transparency Center
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">How Was This Trained?</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Transparent audit of benchmark cybersecurity & financial fraud datasets, evaluation metrics, and feature importance.
          </p>
        </div>

        <Link href="/datasets">
          <Button variant="outline" size="sm" className="gap-1.5">
            <ArrowLeft className="h-3.5 w-3.5" /> Back to Dataset Center
          </Button>
        </Link>
      </div>

      {data && (
        <>
          {/* Ensemble Metrics */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            {[
              { label: 'Ensemble Accuracy', val: `${data.overallEnsemble.accuracy}%` },
              { label: 'Precision', val: `${data.overallEnsemble.precision}%` },
              { label: 'Recall', val: `${data.overallEnsemble.recall}%` },
              { label: 'F1 Score', val: `${data.overallEnsemble.f1Score}%` },
              { label: 'False Positive Rate', val: `${data.overallEnsemble.falsePositiveRate}%` },
              { label: 'XAI Attribution', val: `${data.overallEnsemble.xaiAttributionCoverage}%` },
            ].map((m) => (
              <Card key={m.label}>
                <CardContent className="p-4">
                  <div className="text-[11px] text-muted-foreground flex items-center gap-1">
                    <CheckCircle2 className="h-3 w-3 text-emerald-400" /> {m.label}
                  </div>
                  <div className="mt-1.5 font-mono text-2xl font-bold text-indigo-300">{m.val}</div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Per-Dataset Breakdown: CIC-IDS2017, UNSW-NB15, Credit Card Fraud */}
          <div className="space-y-5">
            {data.datasets.map((ds) => (
              <Card key={ds.id} className="border-indigo-500/30">
                <CardHeader className="pb-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <Badge variant="cyber">
                          <Database className="h-3 w-3 text-cyan-400" /> {ds.organization}
                        </Badge>
                        <Badge variant="outline">{ds.recordCount}</Badge>
                      </div>
                      <CardTitle className="text-lg pt-1.5">{ds.name}</CardTitle>
                      <CardDescription className="pt-0.5">{ds.purpose}</CardDescription>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="grid grid-cols-1 lg:grid-cols-12 gap-5 pt-2">
                  {/* Metrics + Explainability */}
                  <div className="lg:col-span-5 space-y-4">
                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
                      {[
                        { label: 'Accuracy', val: ds.accuracy },
                        { label: 'Precision', val: ds.precision },
                        { label: 'Recall', val: ds.recall },
                        { label: 'F1 Score', val: ds.f1Score },
                      ].map((stat) => (
                        <div
                          key={stat.label}
                          className="rounded-xl border border-border/70 bg-secondary/35 p-2.5"
                        >
                          <div className="text-[10px] text-muted-foreground">{stat.label}</div>
                          <div className="font-mono text-base font-bold text-emerald-400">
                            {stat.val}%
                          </div>
                        </div>
                      ))}
                    </div>

                    <div className="rounded-xl border border-border/70 bg-secondary/30 p-3 space-y-1.5 text-xs">
                      <div className="font-semibold flex items-center gap-1.5 text-indigo-300">
                        <Layers className="h-3.5 w-3.5" /> Engineered Features
                      </div>
                      <ul className="list-disc pl-4 text-[11px] text-muted-foreground space-y-0.5">
                        {ds.features.map((f) => (
                          <li key={f}>{f}</li>
                        ))}
                      </ul>
                    </div>

                    <div className="rounded-xl border border-cyan-500/25 bg-cyan-500/5 p-3 space-y-1.5 text-xs">
                      <div className="font-semibold flex items-center gap-1.5 text-cyan-300">
                        <Brain className="h-3.5 w-3.5" /> Explainability Metrics
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">SHAP Feature Coverage</span>
                        <span className="font-mono font-bold">
                          {ds.explainabilityMetrics.shapCoverage}%
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Surrogate Rule Fidelity</span>
                        <span className="font-mono font-bold">
                          {ds.explainabilityMetrics.ruleFidelity}%
                        </span>
                      </div>
                      <div className="flex justify-between text-[11px]">
                        <span className="text-muted-foreground">Probability Calibration</span>
                        <span className="font-mono font-bold">
                          {ds.explainabilityMetrics.calibrationScore}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Feature Importance Chart + Bars */}
                  <div className="lg:col-span-7 space-y-3">
                    <div className="text-xs font-semibold flex items-center gap-1.5">
                      <Sparkles className="h-3.5 w-3.5 text-indigo-400" />
                      Feature Importance Attribution
                    </div>
                    <div className="h-[190px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={ds.featureImportance} layout="vertical" margin={{ left: 10, right: 20 }}>
                          <CartesianGrid strokeDasharray="3 3" stroke="rgba(148,163,184,0.12)" />
                          <XAxis type="number" domain={[0, 0.4]} tick={{ fontSize: 10, fill: '#94A3B8' }} />
                          <YAxis
                            type="category"
                            dataKey="feature"
                            width={175}
                            tick={{ fontSize: 10, fill: '#CBD5E1' }}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#0B1024',
                              borderColor: 'rgba(99,102,241,0.4)',
                              borderRadius: 10,
                              fontSize: 12,
                            }}
                          />
                          <Bar dataKey="importance" name="Weight" fill="#6366F1" radius={[0, 6, 6, 0]} />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {ds.featureImportance.map((fi) => (
                        <div key={fi.feature} className="space-y-1 text-[11px]">
                          <div className="flex justify-between">
                            <span className="truncate">{fi.feature}</span>
                            <span className="font-mono font-bold text-indigo-300">
                              {Math.round(fi.importance * 100)}%
                            </span>
                          </div>
                          <Progress value={fi.importance * 250} className="h-1" />
                        </div>
                      ))}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
