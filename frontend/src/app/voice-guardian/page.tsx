'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AudioWaveform,
  Bell,
  Bot,
  CheckCircle2,
  Clock,
  Crown,
  FileText,
  Globe,
  Headphones,
  Loader2,
  Mail,
  MessageSquareWarning,
  Mic,
  MicOff,
  PhoneCall,
  Play,
  Send,
  ShieldAlert,
  ShieldCheck,
  Siren,
  Sparkles,
  Trash2,
  User,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import { UI_STRINGS } from '@/lib/i18n';
import type { SupportedLanguage, VoiceGuardianResponse } from '@/lib/types';
import { cn, riskBadgeStyles, riskGaugeColor } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { TrustMeter } from '@/components/shared/TrustMeter';

type InteractionMode = 'PUSH_TO_TALK' | 'CONTINUOUS' | 'HYBRID';

interface VoiceDemoItem {
  id: string;
  title: string;
  callerScript: string;
  userQuestion: string;
}

interface ChatTurn {
  id: string;
  role: 'user' | 'guardian' | 'caller';
  text: string;
  threatType?: string;
  scamRisk?: number;
  emergency?: boolean;
  steps?: string[];
}

const LANG_LOCALES: Record<SupportedLanguage, { label: string; bcp47: string }> = {
  en: { label: 'English', bcp47: 'en-US' },
  hi: { label: 'हिन्दी (Hindi)', bcp47: 'hi-IN' },
  kn: { label: 'ಕನ್ನಡ (Kannada)', bcp47: 'kn-IN' },
  te: { label: 'తెలుగు (Telugu)', bcp47: 'te-IN' },
  ta: { label: 'தமிழ் (Tamil)', bcp47: 'ta-IN' },
};

const EXAMPLE_QUESTIONS = [
  'Is this bank call safe?',
  'They are asking for an OTP. What should I do?',
  'They claim to be police. Should I trust them?',
  'I received a WhatsApp message about KYC.',
  'Can you analyze this message?',
];

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  continuous: boolean;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((ev: { error?: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

export default function VoiceGuardianPage() {
  const router = useRouter();
  const { token, language, setLanguage } = useGauri();
  const tv = UI_STRINGS[language].voiceGuardian;

  const [mode, setMode] = useState<InteractionMode>('HYBRID');
  const [voiceOutputEnabled, setVoiceOutputEnabled] = useState(true);
  const [listening, setListening] = useState(false);
  const [speaking, setSpeaking] = useState(false);
  const [analyzing, setAnalyzing] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(true);
  const [micStatusNote, setMicStatusNote] = useState('');

  const [textInput, setTextInput] = useState('');
  const [demos, setDemos] = useState<VoiceDemoItem[]>([]);
  const [activeDemoId, setActiveDemoId] = useState('');
  const [turns, setTurns] = useState<ChatTurn[]>([
    {
      id: 'vg-welcome',
      role: 'guardian',
      text: UI_STRINGS[language].voiceGuardian.welcome,
      steps: UI_STRINGS[language].voiceGuardian.welcomeSteps,
    },
  ]);

  // Keep the welcome card synced immediately when the user switches application language
  useEffect(() => {
    setTurns((prev) =>
      prev.map((t) =>
        t.id === 'vg-welcome'
          ? {
              ...t,
              text: UI_STRINGS[language].voiceGuardian.welcome,
              steps: UI_STRINGS[language].voiceGuardian.welcomeSteps,
            }
          : t
      )
    );
  }, [language]);

  const [latestAnalysis, setLatestAnalysis] = useState<VoiceGuardianResponse | null>(null);
  const [actionToast, setActionToast] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const continuousActiveRef = useRef(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    if (!win.SpeechRecognition && !win.webkitSpeechRecognition) {
      setSpeechSupported(false);
    }
    return () => {
      continuousActiveRef.current = false;
      recognitionRef.current?.stop();
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [turns]);

  const loadDemos = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ demos: VoiceDemoItem[] }>('/api/voice-guardian/demos', {}, token);
      setDemos(res.demos);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadDemos();
  }, [loadDemos]);

  const speakText = useCallback(
    (text: string, lang: SupportedLanguage, onDone?: () => void) => {
      if (!voiceOutputEnabled || typeof window === 'undefined' || !('speechSynthesis' in window)) {
        onDone?.();
        return;
      }
      window.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      const bcp = LANG_LOCALES[lang].bcp47;
      utter.lang = bcp;
      utter.rate = 0.96;
      utter.pitch = 1.02;

      const voices = window.speechSynthesis.getVoices();
      const matched = voices.find((v) => v.lang.toLowerCase().startsWith(lang));
      if (matched) utter.voice = matched;

      utter.onstart = () => setSpeaking(true);
      utter.onend = () => {
        setSpeaking(false);
        onDone?.();
      };
      utter.onerror = () => {
        setSpeaking(false);
        onDone?.();
      };

      window.speechSynthesis.speak(utter);
    },
    [voiceOutputEnabled]
  );

  const sendUtterance = useCallback(
    async (utterance: string, callerTranscript?: string) => {
      const clean = utterance.trim();
      if (!clean && !callerTranscript) return;

      if (callerTranscript) {
        setTurns((prev) => [
          ...prev,
          { id: `caller-${Date.now()}`, role: 'caller', text: callerTranscript },
        ]);
      }
      if (clean) {
        setTurns((prev) => [
          ...prev,
          { id: `user-${Date.now()}`, role: 'user', text: clean },
        ]);
      }

      setAnalyzing(true);
      setActionToast(null);
      try {
        const res = await apiFetch<{ guardian: VoiceGuardianResponse }>(
          '/api/voice-guardian/converse',
          {
            method: 'POST',
            body: JSON.stringify({
              utterance: clean,
              callerTranscript: callerTranscript ?? '',
              language,
              mode,
            }),
          }
        );

        const g = res.guardian;
        setLatestAnalysis(g);
        setTurns((prev) => [
          ...prev,
          {
            id: `vg-${Date.now()}`,
            role: 'guardian',
            text: g.spokenReply,
            threatType: g.threatType,
            scamRisk: g.scamRisk,
            emergency: g.emergencyTriggered,
            steps: g.simpleStepByStep,
          },
        ]);

        speakText(g.spokenReply, g.language, () => {
          if (mode === 'CONTINUOUS' && continuousActiveRef.current) {
            startListeningInternal();
          }
        });
      } finally {
        setAnalyzing(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [language, mode, speakText]
  );

  const startListeningInternal = () => {
    setMicStatusNote('');
    const win = window as unknown as {
      SpeechRecognition?: new () => BrowserSpeechRecognition;
      webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      setSpeechSupported(false);
      setMicStatusNote(
        'Live SpeechRecognition is unavailable in this browser; use Voice + Text Hybrid or Play Demo below.'
      );
      return;
    }

    try {
      const rec = new Rec();
      recognitionRef.current = rec;
      rec.lang = LANG_LOCALES[language].bcp47;
      rec.interimResults = false;
      rec.continuous = false;

      rec.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript ?? '';
        setListening(false);
        if (transcript.trim()) {
          void sendUtterance(transcript);
        }
      };

      rec.onerror = (ev) => {
        setListening(false);
        if (ev.error === 'not-allowed') {
          setMicStatusNote('Microphone blocked. Allow mic permission or type your question below.');
          continuousActiveRef.current = false;
        }
      };

      rec.onend = () => {
        setListening(false);
      };

      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  };

  const toggleMic = () => {
    if (listening || continuousActiveRef.current) {
      continuousActiveRef.current = false;
      recognitionRef.current?.stop();
      setListening(false);
      return;
    }
    if (mode === 'CONTINUOUS') {
      continuousActiveRef.current = true;
    }
    startListeningInternal();
  };

  const stopSpeaking = () => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setSpeaking(false);
  };

  const playDemo = async (demo: VoiceDemoItem) => {
    setActiveDemoId(demo.id);
    await sendUtterance(demo.userQuestion, demo.callerScript);
  };

  const triggerEmergencyAction = async (
    kind: 'SMS' | 'EMAIL' | 'REPORT' | 'CONTACT'
  ) => {
    if (kind === 'SMS') {
      const r = await apiFetch<{ smsDelivery: { providerLabel: string } }>(
        '/api/deliveries/sms/test',
        {
          method: 'POST',
          body: JSON.stringify({
            message: `GAURI Voice Guardian Alert: User needs immediate scam assistance (${latestAnalysis?.threatType ?? 'Suspicious Call'}).`,
          }),
        }
      );
      setActionToast(`SMS Alert dispatched via ${r.smsDelivery.providerLabel}`);
    } else if (kind === 'EMAIL') {
      const r = await apiFetch<{ emailDelivery: { providerLabel: string } }>(
        '/api/deliveries/email/test',
        { method: 'POST', body: JSON.stringify({}) }
      );
      setActionToast(`Email Alert dispatched via ${r.emailDelivery.providerLabel}`);
    } else if (kind === 'REPORT') {
      const r = await apiFetch<{ report: { id: string } }>('/api/reports/generate', {
        method: 'POST',
        body: JSON.stringify({ reportType: 'USER_PROTECTION_BRIEF' }),
      });
      setActionToast(`Protection Report ${r.report.id} saved in Reports Center`);
    } else {
      const r = await apiFetch<{ guardianTarget: string }>(
        '/api/voice-guardian/emergency-contact',
        { method: 'POST', body: JSON.stringify({}) }
      );
      setActionToast(`Emergency Family Contact notified (${r.guardianTarget})`);
    }
  };

  const riskVal = latestAnalysis?.scamRisk ?? 12;

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header + Language Switcher */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <Headphones className="h-3 w-3 text-cyan-400" />
            {tv.badge}
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            {tv.title}
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            {tv.subtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex items-center gap-1.5 rounded-xl border border-indigo-500/40 bg-secondary/45 px-3 py-1.5 text-xs">
            <Globe className="h-3.5 w-3.5 text-cyan-400" />
            <span className="text-muted-foreground">Voice Language:</span>
            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as SupportedLanguage)}
              aria-label="Select Voice Guardian Language"
              className="bg-transparent font-semibold text-indigo-300 focus:outline-none cursor-pointer"
            >
              {Object.entries(LANG_LOCALES).map(([code, info]) => (
                <option key={code} value={code} className="bg-slate-900 text-white">
                  {info.label}
                </option>
              ))}
            </select>
          </div>

          <Button
            size="sm"
            variant="outline"
            onClick={() => {
              if (voiceOutputEnabled) stopSpeaking();
              setVoiceOutputEnabled(!voiceOutputEnabled);
            }}
            aria-label={voiceOutputEnabled ? 'Mute voice responses' : 'Enable voice responses'}
          >
            {voiceOutputEnabled ? (
              <>
                <Volume2 className="h-4 w-4 text-emerald-400" /> Voice On
              </>
            ) : (
              <>
                <VolumeX className="h-4 w-4 text-muted-foreground" /> Muted
              </>
            )}
          </Button>
        </div>
      </div>

      {/* Emergency Voice Protection Banner (> 90% Scam Risk) */}
      {latestAnalysis?.emergencyTriggered && (
        <Card
          className="border-rose-500/60 bg-gradient-to-r from-rose-950/60 via-red-950/45 to-amber-950/35"
          aria-live="assertive"
        >
          <CardContent className="p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-rose-200 font-bold text-sm">
                <Siren className="h-5 w-5 text-rose-400 animate-pulse" />
                EMERGENCY VOICE PROTECTION ACTIVE (Scam Risk {latestAnalysis.scamRisk}% &gt; 90%)
              </div>
              <Badge className="bg-rose-500/25 text-rose-200 border-rose-400/40">
                {latestAnalysis.threatType}
              </Badge>
            </div>
            <p className="text-xs sm:text-sm text-rose-100 leading-relaxed">
              {latestAnalysis.emergencyWarning}
            </p>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="destructive"
                onClick={() => triggerEmergencyAction('SMS')}
                className="gap-1.5 text-xs"
              >
                <Bell className="h-3.5 w-3.5" /> Send SMS Alert
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => triggerEmergencyAction('EMAIL')}
                className="gap-1.5 text-xs border-rose-400/40"
              >
                <Mail className="h-3.5 w-3.5" /> Send Email Alert
              </Button>
              <Button
                size="sm"
                variant="outline"
                onClick={() => triggerEmergencyAction('REPORT')}
                className="gap-1.5 text-xs border-rose-400/40"
              >
                <FileText className="h-3.5 w-3.5" /> Generate Report
              </Button>
              <Button
                size="sm"
                onClick={() => triggerEmergencyAction('CONTACT')}
                className="gap-1.5 text-xs"
              >
                <PhoneCall className="h-3.5 w-3.5" /> Contact Emergency Contact
              </Button>
            </div>
            {actionToast && (
              <div className="rounded-lg border border-emerald-500/40 bg-emerald-500/15 px-3 py-1.5 text-xs text-emerald-200 flex items-center justify-between">
                <span className="flex items-center gap-1.5">
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-400" /> {actionToast}
                </span>
                <button onClick={() => router.push('/alerts')} className="underline font-semibold">
                  View in Alert Center →
                </button>
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Main Split: Voice Companion Studio + Live Conversation Telemetry */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left: Interactive Voice Studio */}
        <Card className="xl:col-span-7 flex flex-col">
          <CardHeader className="pb-3 border-b border-border/60">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <CardTitle className="flex items-center gap-2">
                  <PhoneCall className="h-4 w-4 text-cyan-400" />
                  Live Conversation Studio
                </CardTitle>
                <CardDescription>
                  Select an interaction mode and speak or type naturally
                </CardDescription>
              </div>

              {/* 3 Interaction Modes + Clear Chat */}
              <div className="flex flex-wrap items-center gap-2">
                <div className="flex gap-1 bg-secondary/55 p-1 rounded-xl">
                  {(
                    [
                      { id: 'PUSH_TO_TALK', label: tv.pushToTalk },
                      { id: 'CONTINUOUS', label: tv.continuous },
                      { id: 'HYBRID', label: tv.hybrid },
                    ] as const
                  ).map((m) => (
                    <button
                      key={m.id}
                      onClick={() => {
                        continuousActiveRef.current = false;
                        setMode(m.id);
                      }}
                      className={cn(
                        'px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors',
                        mode === m.id
                          ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white'
                          : 'text-muted-foreground hover:text-foreground'
                      )}
                    >
                      {m.label}
                    </button>
                  ))}
                </div>
                <Button
                  size="sm"
                  variant="ghost"
                  className="text-xs text-muted-foreground hover:text-rose-400"
                  onClick={() => {
                    stopSpeaking();
                    setLatestAnalysis(null);
                    setActiveDemoId('');
                    setActionToast(null);
                    setTurns([
                      {
                        id: 'vg-welcome',
                        role: 'guardian',
                        text: tv.welcome,
                        steps: tv.welcomeSteps,
                      },
                    ]);
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5" /> {tv.clearChat}
                </Button>
              </div>
            </div>
          </CardHeader>

          <CardContent className="p-4 flex-1 flex flex-col gap-4">
            {/* Animated Voice Guardian Orb & Mic Button */}
            <div className="rounded-2xl border border-indigo-500/35 bg-gradient-to-br from-slate-950/75 via-indigo-950/35 to-violet-950/35 p-4 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <button
                  type="button"
                  onClick={toggleMic}
                  aria-label={listening ? 'Stop microphone' : 'Start talking to GAURI'}
                  className={cn(
                    'relative h-16 w-16 rounded-full flex items-center justify-center transition-all shadow-xl',
                    listening
                      ? 'bg-rose-600 text-white scale-105 shadow-[0_0_30px_rgba(244,63,94,0.65)] animate-pulse'
                      : speaking
                        ? 'bg-cyan-600 text-white shadow-[0_0_26px_rgba(6,182,212,0.55)]'
                        : 'bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-600 text-white hover:scale-105'
                  )}
                >
                  {listening ? <MicOff className="h-7 w-7" /> : <Mic className="h-7 w-7" />}
                </button>
                <div>
                  <div className="font-display text-sm font-bold flex items-center gap-2">
                    {listening
                      ? 'Listening to You...'
                      : analyzing
                        ? 'Analyzing Scam Signals...'
                        : speaking
                          ? 'GAURI Voice Guardian™ Speaking...'
                          : mode === 'PUSH_TO_TALK'
                            ? 'Tap Mic to Talk (Push To Talk)'
                            : mode === 'CONTINUOUS'
                              ? 'Tap Mic for Continuous Hands-Free Mode'
                              : 'Speak or Type Your Question'}
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    Active Language: <strong className="text-cyan-300">{LANG_LOCALES[language].label}</strong>
                    {!speechSupported && ' · Browser Speech Mic unavailable; text & demo modes active'}
                  </p>
                  {micStatusNote && (
                    <p className="text-[11px] text-amber-300 mt-1">{micStatusNote}</p>
                  )}
                </div>
              </div>

              {speaking && (
                <Button size="sm" variant="outline" onClick={stopSpeaking} className="shrink-0">
                  <VolumeX className="h-3.5 w-3.5" /> Stop Speaking
                </Button>
              )}
            </div>

            {/* Example Questions */}
            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold text-muted-foreground">
                {tv.examplesLabel}
              </div>
              <div className="flex flex-wrap gap-1.5">
                {tv.examples.map((q) => (
                  <button
                    key={q}
                    onClick={() => void sendUtterance(q)}
                    className="rounded-full border border-indigo-500/35 bg-indigo-500/10 px-3 py-1 text-[11px] text-indigo-200 hover:bg-indigo-500/20 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>
            </div>

            {/* Conversation Feed */}
            <div className="flex-1 min-h-[260px] max-h-[340px] overflow-y-auto space-y-3 pr-1">
              {turns.map((t) => (
                <div
                  key={t.id}
                  className={cn(
                    'flex gap-2.5 max-w-[92%]',
                    t.role === 'user' ? 'ml-auto flex-row-reverse' : ''
                  )}
                >
                  <div
                    className={cn(
                      'h-8 w-8 rounded-xl flex items-center justify-center shrink-0',
                      t.role === 'guardian'
                        ? 'bg-gradient-to-br from-blue-500 to-violet-600 text-white'
                        : t.role === 'caller'
                          ? 'bg-rose-500/20 border border-rose-500/40 text-rose-300'
                          : 'bg-secondary border border-border'
                    )}
                  >
                    {t.role === 'guardian' ? (
                      <Bot className="h-4 w-4" />
                    ) : t.role === 'caller' ? (
                      <MessageSquareWarning className="h-4 w-4" />
                    ) : (
                      <User className="h-4 w-4" />
                    )}
                  </div>
                  <div
                    className={cn(
                      'rounded-2xl p-3 text-xs space-y-2 border',
                      t.role === 'guardian'
                        ? t.emergency
                          ? 'border-rose-500/50 bg-rose-500/10'
                          : 'border-indigo-500/30 bg-secondary/45'
                        : t.role === 'caller'
                          ? 'border-amber-500/35 bg-amber-500/10'
                          : 'border-indigo-500/40 bg-indigo-600/20'
                    )}
                  >
                    {t.role === 'caller' && (
                      <div className="text-[10px] font-bold uppercase text-amber-300">
                        Simulated Incoming Caller
                      </div>
                    )}
                    {t.threatType && (
                      <div className="flex items-center gap-2">
                        <Badge variant="cyber" className="text-[10px]">
                          {t.threatType}
                        </Badge>
                        {t.scamRisk !== undefined && (
                          <span className="font-mono text-[10px] font-bold text-rose-300">
                            Risk {t.scamRisk}%
                          </span>
                        )}
                      </div>
                    )}
                    <p className="leading-relaxed">{t.text}</p>
                    {t.steps && t.steps.length > 0 && (
                      <ul className="list-disc pl-4 text-[11px] text-emerald-300 space-y-0.5">
                        {t.steps.map((s, idx) => (
                          <li key={idx}>{s}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                </div>
              ))}
              {analyzing && (
                <div className="flex items-center gap-2 text-xs text-cyan-300 animate-pulse">
                  <Loader2 className="h-4 w-4 animate-spin" /> GAURI Voice Guardian™ is evaluating risk...
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            {/* Hybrid Text Input */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const val = textInput;
                setTextInput('');
                void sendUtterance(val);
              }}
              className="flex gap-2 pt-2 border-t border-border/60"
            >
              <Input
                value={textInput}
                onChange={(e) => setTextInput(e.target.value)}
                aria-label="Ask GAURI Voice Guardian via text"
                placeholder={tv.askPlaceholder}
              />
              <Button type="submit" disabled={analyzing}>
                <Send className="h-4 w-4" /> {tv.askButton}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Right: Real-Time Conversation Telemetry & Trust Meter */}
        <div className="xl:col-span-5 space-y-4">
          <TrustMeter
            riskScore={riskVal}
            title="Live Conversation Trust Meter"
            compact
          />

          <Card className="border-indigo-500/35">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Activity className="h-4 w-4 text-cyan-400" />
                {tv.liveAnalysisTitle}
              </CardTitle>
              <CardDescription>
                Real-time psychological & deepfake signals detected while speaking
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl border border-border/70 bg-secondary/35 p-3">
                  <div className="text-[10px] text-muted-foreground">{tv.scamRisk}</div>
                  <div
                    className="font-mono text-2xl font-bold mt-0.5"
                    style={{ color: riskGaugeColor(riskVal) }}
                  >
                    {latestAnalysis ? `${latestAnalysis.scamRisk}/100` : '12/100'}
                  </div>
                </div>
                <div className="rounded-xl border border-border/70 bg-secondary/35 p-3">
                  <div className="text-[10px] text-muted-foreground">{tv.confidenceScore}</div>
                  <div className="font-mono text-2xl font-bold text-indigo-300 mt-0.5">
                    {latestAnalysis ? `${latestAnalysis.confidenceScore}%` : '96%'}
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-border/70 bg-secondary/30 p-3 text-xs space-y-1.5">
                <div className="flex items-center justify-between">
                  <span className="text-muted-foreground">Threat Type</span>
                  <span
                    className={cn(
                      'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                      riskBadgeStyles(
                        riskVal >= 82
                          ? 'CRITICAL'
                          : riskVal >= 62
                            ? 'HIGH'
                            : riskVal >= 38
                              ? 'ELEVATED'
                              : 'SAFE'
                      )
                    )}
                  >
                    {latestAnalysis?.threatType ?? 'Listening / Ready'}
                  </span>
                </div>
                <div className="pt-1 border-t border-border/50">
                  <span className="font-semibold text-emerald-300 flex items-center gap-1">
                    <ShieldCheck className="h-3.5 w-3.5" /> Recommended Action
                  </span>
                  <p className="text-[11px] text-muted-foreground mt-0.5">
                    {latestAnalysis?.recommendedAction ??
                      'Talk to GAURI anytime a caller pressures you for OTPs, money, or secrecy.'}
                  </p>
                </div>
              </div>

              {/* 6 Live Detection Signals */}
              <div className="space-y-2">
                {[
                  { label: 'Urgency', val: latestAnalysis?.signals.urgency ?? 10, Icon: Clock },
                  { label: 'Fear', val: latestAnalysis?.signals.fear ?? 8, Icon: ShieldAlert },
                  { label: 'Pressure', val: latestAnalysis?.signals.pressure ?? 9, Icon: Sparkles },
                  {
                    label: 'Authority Impersonation',
                    val: latestAnalysis?.signals.authorityImpersonation ?? 5,
                    Icon: Crown,
                  },
                  {
                    label: 'Manipulation Signals',
                    val: latestAnalysis?.signals.manipulationSignals ?? 9,
                    Icon: Bot,
                  },
                  {
                    label: 'Deepfake Indicators',
                    val: latestAnalysis?.signals.deepfakeIndicators ?? 6,
                    Icon: AudioWaveform,
                  },
                ].map((sig) => (
                  <div key={sig.label} className="space-y-1 text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground flex items-center gap-1.5 text-[11px]">
                        <sig.Icon className="h-3.5 w-3.5 text-indigo-400" />
                        {sig.label}
                      </span>
                      <span className="font-mono font-bold text-[11px]">{sig.val}%</span>
                    </div>
                    <Progress
                      value={sig.val}
                      className="h-1.5"
                      indicatorClassName={
                        sig.val >= 70
                          ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                          : 'bg-gradient-to-r from-blue-500 to-cyan-400'
                      }
                    />
                  </div>
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Voice Demo Mode — 6 Scenarios with "Play Demo" */}
      <Card className="border-indigo-500/35">
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-base">
            <Play className="h-4 w-4 text-emerald-400" />
            {tv.demoTitle}
          </CardTitle>
          <CardDescription>
            Click &ldquo;Play Demo&rdquo; on any scenario to simulate a live scam call and hear GAURI Voice Guardian™ analyze and explain it in {LANG_LOCALES[language].label}
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
          {demos.map((d) => (
            <div
              key={d.id}
              className={cn(
                'rounded-xl border p-3.5 flex flex-col justify-between gap-2.5 text-xs transition-all',
                activeDemoId === d.id
                  ? 'border-indigo-500 bg-indigo-500/15'
                  : 'border-border/70 bg-secondary/30'
              )}
            >
              <div>
                <div className="font-bold text-sm flex items-center gap-1.5">
                  <PhoneCall className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  {d.title}
                </div>
                <p className="mt-1.5 italic text-[11px] text-amber-200/90 line-clamp-2">
                  Caller: &ldquo;{d.callerScript}&rdquo;
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                  User asks: &ldquo;{d.userQuestion}&rdquo;
                </p>
              </div>
              <Button
                size="sm"
                onClick={() => playDemo(d)}
                disabled={analyzing}
                className="w-full gap-1.5"
              >
                <Play className="h-3.5 w-3.5" /> {tv.playDemo}
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}
