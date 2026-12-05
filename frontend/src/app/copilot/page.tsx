'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { Bot, FileText, Send, ShieldCheck, Sparkles, Trash2, User } from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import { UI_STRINGS } from '@/lib/i18n';
import type { CopilotMessage } from '@/lib/types';
import { cn, formatRelativeTime } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';

const QUICK_PROMPTS = [
  'Is this a scam?',
  'Why is this risky?',
  'What should I do next?',
  'Explain this risk score.',
  'Generate a report.',
];

export default function CopilotPage() {
  const { user, token, language, clearUserData } = useGauri();
  const [messages, setMessages] = useState<CopilotMessage[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  const loadMessages = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ messages: CopilotMessage[] }>('/api/copilot/messages', {}, token);
      setMessages(res.messages);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadMessages();
  }, [loadMessages]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const sendMessage = async (text?: string) => {
    const content = (text ?? input).trim();
    if (!content || sending) return;
    if (!text) setInput('');
    setSending(true);
    try {
      const res = await apiFetch<{
        userMessage: CopilotMessage;
        assistantMessage: CopilotMessage;
      }>('/api/copilot/chat', {
        method: 'POST',
        body: JSON.stringify({ message: content, language }),
      });
      setMessages((prev) => [...prev, res.userMessage, res.assistantMessage]);
    } finally {
      setSending(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-up h-[calc(100vh-7.5rem)] flex flex-col">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 shrink-0">
        <div>
          <Badge variant="cyber" className="mb-1">
            <Sparkles className="h-3 w-3 text-cyan-400" />
            Plain-Language AI Security Advisor
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">
            {UI_STRINGS[language].pages.copilotTitle}
          </h1>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Badge variant="outline">Mode: {user?.simpleMode ? 'Simple Plain-Language' : 'Analyst'}</Badge>
          <Badge variant="outline">Persona: {user?.persona}</Badge>
          <Button
            size="sm"
            variant="outline"
            className="h-7 text-xs text-rose-300 border-rose-500/35"
            onClick={async () => {
              await clearUserData('CHAT');
              setMessages([]);
            }}
          >
            <Trash2 className="h-3 w-3" /> Clear Chat
          </Button>
        </div>
      </div>

      <Card className="flex-1 flex flex-col overflow-hidden">
        <CardHeader className="py-3 border-b border-border/70 shrink-0">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <CardTitle className="text-sm">Interactive Threat Guidance</CardTitle>
              <CardDescription>
                Grounded in your live PostgreSQL scan history, voice forensics, and Unified Risk Score
              </CardDescription>
            </div>
            <div className="flex flex-wrap gap-1.5">
              {QUICK_PROMPTS.map((q) => (
                <button
                  key={q}
                  onClick={() => sendMessage(q)}
                  className="rounded-full border border-indigo-500/35 bg-indigo-500/10 px-3 py-1 text-[11px] font-medium text-indigo-300 hover:bg-indigo-500/20 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>
          </div>
        </CardHeader>

        <CardContent className="flex-1 overflow-y-auto p-4 space-y-4">
          {messages.length === 0 && (
            <div className="text-center py-12 text-sm text-muted-foreground">
              Ask me anything — e.g. &ldquo;Is this a scam?&rdquo; or &ldquo;Explain this risk score.&rdquo;
            </div>
          )}

          {messages.map((m) => (
            <div
              key={m.id}
              className={cn(
                'flex gap-3 max-w-3xl',
                m.role === 'user' ? 'ml-auto flex-row-reverse' : ''
              )}
            >
              <div
                className={cn(
                  'h-8 w-8 rounded-xl flex items-center justify-center shrink-0',
                  m.role === 'assistant'
                    ? 'bg-gradient-to-br from-blue-500 to-violet-600 text-white'
                    : 'bg-secondary border border-border'
                )}
              >
                {m.role === 'assistant' ? <Bot className="h-4 w-4" /> : <User className="h-4 w-4" />}
              </div>

              <div
                className={cn(
                  'rounded-2xl p-4 text-xs sm:text-sm space-y-3 border',
                  m.role === 'assistant'
                    ? 'bg-secondary/45 border-indigo-500/25'
                    : 'bg-indigo-600/20 border-indigo-500/40'
                )}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{m.content}</div>

                {m.structuredCard && (
                  <div className="rounded-xl border border-border/80 bg-background/55 p-3 space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-indigo-300 flex items-center gap-1.5">
                        <ShieldCheck className="h-3.5 w-3.5 text-cyan-400" />
                        {m.structuredCard.verdict}
                      </span>
                      {m.structuredCard.riskScore !== undefined && (
                        <Badge variant="cyber" className="font-mono">
                          Risk {m.structuredCard.riskScore}/100
                        </Badge>
                      )}
                    </div>

                    {m.structuredCard.whyRisky && m.structuredCard.whyRisky.length > 0 && (
                      <div className="text-[11px] text-muted-foreground">
                        <span className="font-semibold text-foreground/90">Key Drivers: </span>
                        {m.structuredCard.whyRisky.join(' · ')}
                      </div>
                    )}

                    {m.structuredCard.nextSteps && m.structuredCard.nextSteps.length > 0 && (
                      <ul className="text-[11px] text-emerald-300/95 space-y-0.5 list-disc pl-4">
                        {m.structuredCard.nextSteps.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    )}

                    {m.structuredCard.reportId && (
                      <Link
                        href="/reports"
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-cyan-400 hover:underline pt-1"
                      >
                        <FileText className="h-3 w-3" /> View Generated Report in Reports Center →
                      </Link>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>{m.modelName ? `Model: ${m.modelName}` : 'You'}</span>
                  <span>{formatRelativeTime(m.createdAt)}</span>
                </div>
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex items-center gap-2 text-xs text-indigo-300 animate-pulse">
              <Bot className="h-4 w-4" /> G.A.U.R.I Copilot is analyzing your threat context...
            </div>
          )}
          <div ref={bottomRef} />
        </CardContent>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="p-3.5 border-t border-border/70 flex gap-2 shrink-0 bg-background/40"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Ask in simple words: Is this message a scam? What should I do next?"
            className="h-10"
          />
          <Button type="submit" disabled={sending} className="h-10 px-5">
            <Send className="h-4 w-4" /> Send
          </Button>
        </form>
      </Card>
    </div>
  );
}
