'use client';

import React, { useCallback, useEffect, useState } from 'react';
import { Download, FileText, Plus, Printer, ShieldCheck } from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import { UI_STRINGS } from '@/lib/i18n';
import type { InvestigationReport } from '@/lib/types';
import { cn, formatRelativeTime, riskBadgeStyles } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export default function ReportsPage() {
  const { token, language } = useGauri();
  const tp = UI_STRINGS[language].pages;
  const [reports, setReports] = useState<InvestigationReport[]>([]);
  const [selected, setSelected] = useState<InvestigationReport | null>(null);
  const [generating, setGenerating] = useState(false);

  const loadReports = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ reports: InvestigationReport[] }>('/api/reports', {}, token);
      setReports(res.reports);
      if (!selected && res.reports.length > 0) {
        setSelected(res.reports[0]);
      }
    } catch {
      // ignore
    }
  }, [token, selected]);

  useEffect(() => {
    loadReports();
  }, [loadReports]);

  const generateReport = async () => {
    setGenerating(true);
    try {
      const res = await apiFetch<{ report: InvestigationReport }>('/api/reports/generate', {
        method: 'POST',
        body: JSON.stringify({ reportType: 'FAMILY_SHIELD_BRIEF' }),
      });
      setReports((prev) => [res.report, ...prev]);
      setSelected(res.report);
    } finally {
      setGenerating(false);
    }
  };

  const downloadFile = (content: string, filename: string, mime: string) => {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
        <div>
          <Badge variant="cyber" className="mb-1">
            <FileText className="h-3 w-3 text-cyan-400" />
            Executive & Family Investigation Dossiers
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">{tp.reportsTitle}</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {tp.reportsSubtitle}
          </p>
        </div>

        <Button onClick={generateReport} disabled={generating} className="gap-1.5">
          <Plus className="h-4 w-4" />
          {generating ? 'Generating Dossier...' : 'Generate New Protection Report'}
        </Button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        {/* Report List */}
        <Card className="lg:col-span-4 no-print">
          <CardHeader>
            <CardTitle>Generated Dossiers</CardTitle>
            <CardDescription>{reports.length} reports stored in PostgreSQL</CardDescription>
          </CardHeader>
          <CardContent className="space-y-2 max-h-[600px] overflow-y-auto">
            {reports.map((r) => (
              <button
                key={r.id}
                onClick={() => setSelected(r)}
                className={cn(
                  'w-full text-left rounded-xl border p-3 text-xs space-y-1 transition-colors',
                  selected?.id === r.id
                    ? 'border-indigo-500 bg-indigo-500/15'
                    : 'border-border/70 bg-secondary/30 hover:bg-accent/50'
                )}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold truncate">{r.title}</span>
                  <span
                    className={cn(
                      'rounded-full border px-2 py-0.5 text-[10px] font-bold shrink-0',
                      riskBadgeStyles(r.riskLevel)
                    )}
                  >
                    {r.riskScore}
                  </span>
                </div>
                <div className="text-[11px] text-muted-foreground line-clamp-2">{r.summary}</div>
                <div className="text-[10px] text-muted-foreground/80 flex justify-between pt-0.5">
                  <span>{r.reportType}</span>
                  <span>{formatRelativeTime(r.createdAt)}</span>
                </div>
              </button>
            ))}
          </CardContent>
        </Card>

        {/* Report Viewer */}
        <Card className="lg:col-span-8">
          {selected ? (
            <CardContent className="p-6 space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3 pb-4 border-b border-border/70">
                <div>
                  <div className="flex items-center gap-2">
                    <Badge variant="cyber">{selected.reportType}</Badge>
                    <span
                      className={cn(
                        'rounded-full border px-2.5 py-0.5 text-[10px] font-bold',
                        riskBadgeStyles(selected.riskLevel)
                      )}
                    >
                      Risk {selected.riskScore}/100 ({selected.riskLevel})
                    </span>
                  </div>
                  <h2 className="font-display text-xl font-bold mt-2">{selected.title}</h2>
                  <p className="text-xs text-muted-foreground mt-1">
                    Created {new Date(selected.createdAt).toLocaleString()}
                  </p>
                </div>

                <div className="flex flex-wrap gap-2 no-print">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadFile(
                        selected.markdownBody,
                        `${selected.id}.md`,
                        'text/markdown'
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> Markdown
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() =>
                      downloadFile(
                        JSON.stringify(selected, null, 2),
                        `${selected.id}.json`,
                        'application/json'
                      )
                    }
                  >
                    <Download className="h-3.5 w-3.5" /> JSON
                  </Button>
                  <Button size="sm" onClick={() => window.print()}>
                    <Printer className="h-3.5 w-3.5" /> Print / PDF
                  </Button>
                </div>
              </div>

              <div className="rounded-xl border border-indigo-500/25 bg-secondary/35 p-4 text-xs sm:text-sm whitespace-pre-wrap leading-relaxed font-sans">
                {selected.markdownBody}
              </div>

              {selected.recommendations.length > 0 && (
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-4 space-y-2">
                  <div className="text-xs font-bold text-emerald-300 flex items-center gap-1.5">
                    <ShieldCheck className="h-4 w-4" /> Priority Protection Recommendations
                  </div>
                  <ul className="list-disc pl-5 text-xs space-y-1">
                    {selected.recommendations.map((rec, i) => (
                      <li key={i}>{rec}</li>
                    ))}
                  </ul>
                </div>
              )}
            </CardContent>
          ) : (
            <div className="p-10 text-center text-sm text-muted-foreground">
              Select a report to view or generate a new dossier.
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
