'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  ArrowRight,
  AudioWaveform,
  Bot,
  CheckCircle2,
  FileImage,
  Film,
  KeyRound,
  Landmark,
  Loader2,
  MessageSquareWarning,
  Mic,
  Network,
  ScanSearch,
  Send,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  TestTube2,
  Trash2,
  Upload,
  UserCheck,
  Zap,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import type {
  ChannelType,
  ExplainableAI,
  ScamPersonalityProfile,
  ScanRecord,
  VoiceAnalysisRecord,
} from '@/lib/types';
import { cn, riskBadgeStyles, riskGaugeColor } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Input, Textarea } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { TrustMeter } from '@/components/shared/TrustMeter';
import { ScamPersonalityPanel } from '@/components/shared/ScamPersonalityPanel';
import { ExplainableAIPanel } from '@/components/shared/ExplainableAIPanel';

type LabMode = 'TEXT' | 'VOICE' | 'VIDEO' | 'SCREENSHOT';

interface DemoScenario {
  id: string;
  name: string;
  mode: 'TEXT' | 'VOICE';
  channel: ChannelType;
  fileName?: string;
  text: string;
}

interface ScenariosResponse {
  scenarios: DemoScenario[];
  demoDatasets: {
    smsExamples: { label: string; channel: ChannelType; text: string }[];
    emailExamples: { label: string; channel: ChannelType; text: string }[];
    voiceExamples: { label: string; fileName: string; durationSec: number; transcript: string }[];
    videoExamples: { label: string; fileName: string; contextTranscript: string }[];
    screenshotExamples: { label: string; channel: ChannelType; fileName: string; ocrText: string }[];
  };
}

interface VideoResult {
  fileName: string;
  deepfakeProbability: number;
  manipulationIndicators: string[];
  identityConsistency: number;
  voiceConsistency: number;
  fraudRiskScore: number;
  verdictBadge: 'Safe' | 'Suspicious' | 'High Risk';
  aiSummary: string;
  personalityDetection: ScamPersonalityProfile;
  explainableAI: ExplainableAI;
  estimatedLossUsd: number;
}

interface ScreenshotResult {
  fileName: string;
  extractedText: string;
  riskScore: number;
  scamProbability: number;
  detectedScamType: string;
  recommendation: string;
  personalityDetection: ScamPersonalityProfile;
  explainableAI: ExplainableAI;
  estimatedLossUsd: number;
}

const RISK_TWIN_STAGES = [
  { title: 'Scam Message', subtitle: 'Deceptive lure arrives', Icon: MessageSquareWarning },
  { title: 'Victim Trust', subtitle: 'Urgency/fear overrides pause', Icon: UserCheck },
  { title: 'OTP Shared', subtitle: 'Credentials or PIN leaked', Icon: KeyRound },
  { title: 'Account Access', subtitle: 'Attacker hijacks bank/ID', Icon: Landmark },
  { title: 'Money Lost', subtitle: 'Irreversible funds drained', Icon: ShieldAlert },
];

export default function ScamLabPage() {
  const { token } = useGauri();
  const [mode, setMode] = useState<LabMode>('TEXT');
  const [scenariosData, setScenariosData] = useState<ScenariosResponse | null>(null);
  const [activeScenarioId, setActiveScenarioId] = useState<string>('');
  const [running, setRunning] = useState(false);

  // Text Mode
  const [textChannel, setTextChannel] = useState<ChannelType>('SMS');
  const [textInput, setTextInput] = useState(
    'ALERT: Your HDFC NetBanking & Debit Card will be SUSPENDED in 2 hours due to incomplete PAN/KYC update. Click http://hdfc-kyc-verify-now.top/update immediately to avoid Rs. 45,000 penalty.'
  );

  // Voice Mode
  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [voiceFileName, setVoiceFileName] = useState('grandson_clone.wav');
  const [voiceTranscript, setVoiceTranscript] = useState(
    "Grandma please help me! I crashed my car and police have my phone. Don't tell Mom, wire $2,400 right now!"
  );
  const [waveBars, setWaveBars] = useState<number[]>(Array.from({ length: 28 }, () => 20));
  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animRef = useRef<number | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);

  // Video Mode
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoFileName, setVideoFileName] = useState('digital_arrest_video_call.mp4');
  const [videoContext, setVideoContext] = useState(
    'Police Cyber Cell video call demanding Aadhaar verification and immediate wire transfer to stop arrest.'
  );

  // Screenshot Mode
  const [shotFile, setShotFile] = useState<File | null>(null);
  const [shotPreviewUrl, setShotPreviewUrl] = useState<string | null>(null);
  const [shotChannel, setShotChannel] = useState<ChannelType>('WhatsApp');
  const [shotFileName, setShotFileName] = useState('whatsapp_digital_arrest_screenshot.png');
  const [shotOcrHint, setShotOcrHint] = useState(
    'Officer R. Deshmukh (Customs Cyber Cell): Parcel in your Aadhaar name seized. Join WhatsApp video call within 30 minutes or arrest warrant issued.'
  );

  // Unified Results State
  const [textResult, setTextResult] = useState<ScanRecord | null>(null);
  const [voiceResult, setVoiceResult] = useState<VoiceAnalysisRecord | null>(null);
  const [videoResult, setVideoResult] = useState<VideoResult | null>(null);
  const [shotResult, setShotResult] = useState<ScreenshotResult | null>(null);

  // WOW Risk Twin Animation Stage
  const [twinStage, setTwinStage] = useState(0);

  // AI Scam Coach
  const [coachQuestion, setCoachQuestion] = useState('');
  const [coachAnswer, setCoachAnswer] = useState<string | null>(null);
  const [coachLoading, setCoachLoading] = useState(false);

  const loadScenarios = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<ScenariosResponse>('/api/scam-lab/scenarios', {}, token);
      setScenariosData(res);
    } catch {
      // ignore
    }
  }, [token]);

  useEffect(() => {
    loadScenarios();
  }, [loadScenarios]);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (animRef.current) cancelAnimationFrame(animRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
      audioCtxRef.current?.close().catch(() => {});
    };
  }, []);

  // Derive current unified metrics from active mode result
  const activeRiskScore =
    mode === 'TEXT'
      ? textResult?.riskScore ?? 0
      : mode === 'VOICE'
        ? voiceResult?.voiceRiskScore ?? 0
        : mode === 'VIDEO'
          ? videoResult?.fraudRiskScore ?? 0
          : shotResult?.riskScore ?? 0;

  const activeLossUsd =
    mode === 'TEXT'
      ? textResult?.estimatedLossUsd ?? 0
      : mode === 'VOICE'
        ? (voiceResult && voiceResult.voiceRiskScore >= 55 ? 3200 : 0)
        : mode === 'VIDEO'
          ? videoResult?.estimatedLossUsd ?? 0
          : shotResult?.estimatedLossUsd ?? 0;

  const activePersonality =
    mode === 'TEXT'
      ? textResult?.personalityDetection
      : mode === 'VOICE'
        ? voiceResult?.personalityDetection
        : mode === 'VIDEO'
          ? videoResult?.personalityDetection
          : shotResult?.personalityDetection;

  const activeXai =
    mode === 'TEXT'
      ? textResult?.explainableAI
      : mode === 'VOICE'
        ? voiceResult?.explainableAI
        : mode === 'VIDEO'
          ? videoResult?.explainableAI
          : shotResult?.explainableAI;

  const activeRecommendation =
    mode === 'TEXT'
      ? textResult?.fourQuestions.recommendedAction.join(' ')
      : mode === 'VOICE'
        ? voiceResult?.fourQuestions.recommendedAction.join(' ')
        : mode === 'VIDEO'
          ? videoResult?.explainableAI.whatVictimShouldDoNext
          : shotResult?.recommendation;

  const hasActiveResult = Boolean(
    (mode === 'TEXT' && textResult) ||
      (mode === 'VOICE' && voiceResult) ||
      (mode === 'VIDEO' && videoResult) ||
      (mode === 'SCREENSHOT' && shotResult)
  );

  // Auto-animate AI Risk Twin whenever a scam (risk >= 45) is detected
  useEffect(() => {
    if (!hasActiveResult || activeRiskScore < 45) {
      setTwinStage(0);
      return;
    }
    setTwinStage(0);
    const id = setInterval(() => {
      setTwinStage((prev) => (prev < 4 ? prev + 1 : 0));
    }, 1100);
    return () => clearInterval(id);
  }, [hasActiveResult, activeRiskScore, textResult, voiceResult, videoResult, shotResult]);

  // Analysis Runners
  const runTextAnalysis = async (ch = textChannel, txt = textInput) => {
    if (!txt.trim()) return;
    setRunning(true);
    try {
      const res = await apiFetch<{ scan: ScanRecord }>('/api/scanner/analyze', {
        method: 'POST',
        body: JSON.stringify({ channel: ch, content: txt }),
      });
      setTextResult(res.scan);
    } finally {
      setRunning(false);
    }
  };

  const runVoiceAnalysis = async (
    fName = voiceFileName,
    tr = voiceTranscript,
    blob = recordedBlob,
    upFile = audioFile
  ) => {
    setRunning(true);
    try {
      const fd = new FormData();
      if (upFile) {
        fd.append('audio', upFile);
        fd.append('sourceType', 'UPLOADED_AUDIO');
        fd.append('fileName', upFile.name);
      } else if (blob) {
        fd.append('audio', blob, fName);
        fd.append('sourceType', 'LIVE_RECORDING');
        fd.append('fileName', fName);
      } else {
        fd.append('sourceType', 'DEMO_SAMPLE');
        fd.append('fileName', fName);
      }
      fd.append('durationSec', String(recordSeconds || 16));
      fd.append('transcript', tr);

      const res = await apiFetch<{ analysis: VoiceAnalysisRecord }>('/api/voice/analyze', {
        method: 'POST',
        body: fd,
      });
      setVoiceResult(res.analysis);
    } finally {
      setRunning(false);
    }
  };

  const runVideoAnalysis = async (fName = videoFileName, ctx = videoContext, file = videoFile) => {
    setRunning(true);
    try {
      const fd = new FormData();
      if (file) {
        fd.append('video', file);
        fd.append('fileName', file.name);
      } else {
        fd.append('fileName', fName);
      }
      fd.append('contextTranscript', ctx);

      const res = await apiFetch<{ videoAnalysis: VideoResult }>('/api/scam-lab/video', {
        method: 'POST',
        body: fd,
      });
      setVideoResult(res.videoAnalysis);
    } finally {
      setRunning(false);
    }
  };

  const runScreenshotAnalysis = async (
    ch = shotChannel,
    fName = shotFileName,
    ocr = shotOcrHint,
    file = shotFile
  ) => {
    setRunning(true);
    try {
      const fd = new FormData();
      if (file) {
        fd.append('image', file);
        fd.append('fileName', file.name);
      } else {
        fd.append('fileName', fName);
      }
      fd.append('channel', ch);
      fd.append('ocrText', ocr);

      const res = await apiFetch<{ screenshotAnalysis: ScreenshotResult }>(
        '/api/scam-lab/screenshot',
        {
          method: 'POST',
          body: fd,
        }
      );
      setShotResult(res.screenshotAnalysis);
    } finally {
      setRunning(false);
    }
  };

  // Run Demo Scenario in 1 click
  const launchScenario = async (sc: DemoScenario) => {
    setActiveScenarioId(sc.id);
    if (sc.mode === 'VOICE') {
      setMode('VOICE');
      setAudioFile(null);
      setRecordedBlob(null);
      setVoiceFileName(sc.fileName || 'scenario_call.wav');
      setVoiceTranscript(sc.text);
      await runVoiceAnalysis(sc.fileName || 'scenario_call.wav', sc.text, null, null);
    } else {
      setMode('TEXT');
      setTextChannel(sc.channel);
      setTextInput(sc.text);
      await runTextAnalysis(sc.channel, sc.text);
    }
  };

  // Voice Mic Recording
  const startVoiceRecording = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const ctx = new AudioContext();
      audioCtxRef.current = ctx;
      const src = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 64;
      src.connect(analyser);
      const bins = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        analyser.getByteFrequencyData(bins);
        setWaveBars(
          Array.from({ length: 28 }, (_, i) =>
            Math.max(12, Math.min(100, Math.round(((bins[i % bins.length] ?? 20) / 255) * 100)))
          )
        );
        animRef.current = requestAnimationFrame(tick);
      };
      tick();

      const rec = new MediaRecorder(stream);
      mediaRecRef.current = rec;
      chunksRef.current = [];
      rec.ondataavailable = (ev) => ev.data.size > 0 && chunksRef.current.push(ev.data);
      rec.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(blob);
        setAudioFile(null);
        setVoiceFileName('scam_lab_live_recording.webm');
        if (timerRef.current) clearInterval(timerRef.current);
        if (animRef.current) cancelAnimationFrame(animRef.current);
        streamRef.current?.getTracks().forEach((t) => t.stop());
        audioCtxRef.current?.close().catch(() => {});
        setWaveBars(Array.from({ length: 28 }, () => 22));
      };
      rec.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => setRecordSeconds((s) => s + 1), 1000);
    } catch {
      // Fallback gracefully to demo transcript if mic denied
    }
  };

  const stopVoiceRecording = () => {
    if (mediaRecRef.current && recording) {
      mediaRecRef.current.stop();
      setRecording(false);
    }
  };

  // AI Scam Coach
  const askScamCoach = async (promptText?: string) => {
    const q = (promptText ?? coachQuestion).trim();
    if (!q) return;
    if (!promptText) setCoachQuestion('');
    setCoachLoading(true);
    try {
      const res = await apiFetch<{ assistantMessage: { content: string } }>('/api/copilot/chat', {
        method: 'POST',
        body: JSON.stringify({ message: q }),
      });
      setCoachAnswer(res.assistantMessage.content);
    } finally {
      setCoachLoading(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <TestTube2 className="h-3 w-3 text-cyan-400" />
            Interactive Multi-Modal Judge & Citizen Sandbox
          </Badge>
          <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight">
            G.A.U.R.I Scam Lab
          </h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Click any real-world scam scenario or test Text, Voice, Video & Screenshots in real time under 30 seconds.
          </p>
        </div>
        {hasActiveResult && (
          <Button
            size="sm"
            variant="outline"
            className="text-xs text-rose-300 border-rose-500/35 shrink-0"
            onClick={() => {
              setTextResult(null);
              setVoiceResult(null);
              setVideoResult(null);
              setShotResult(null);
              setActiveScenarioId('');
              setCoachAnswer(null);
            }}
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear Results
          </Button>
        )}
      </div>

      {/* Demo Media Library — Instant "Try Demo" Cards (No Upload Needed) */}
      <Card className="border-indigo-500/35">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-sm">
            <Zap className="h-4 w-4 text-amber-300" />
            Demo Media Library — Instant &ldquo;Try Demo&rdquo; Scenarios (No Account or Upload Required)
          </CardTitle>
          <CardDescription>
            Click &ldquo;Try Demo&rdquo; on any preloaded SMS, WhatsApp, Email, Voice, or Deepfake scenario for immediate live analysis
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {scenariosData?.scenarios.map((sc) => (
            <div
              key={sc.id}
              className={cn(
                'rounded-xl border p-3 flex flex-col justify-between gap-2 text-xs transition-all',
                activeScenarioId === sc.id
                  ? 'border-indigo-500 bg-indigo-500/15'
                  : 'border-border/70 bg-secondary/30'
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="font-bold flex items-center gap-1.5 truncate">
                  {sc.mode === 'VOICE' ? (
                    <Mic className="h-3.5 w-3.5 text-violet-400 shrink-0" />
                  ) : (
                    <MessageSquareWarning className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
                  )}
                  {sc.name}
                </span>
                <Badge variant="outline" className="text-[10px] shrink-0">
                  {sc.channel}
                </Badge>
              </div>
              <p className="text-[11px] text-muted-foreground line-clamp-2">{sc.text}</p>
              <Button
                size="sm"
                variant={activeScenarioId === sc.id ? 'default' : 'outline'}
                disabled={running}
                onClick={() => launchScenario(sc)}
                className="w-full h-7 text-[11px]"
              >
                Try Demo
              </Button>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* 4 Modality Tabs + Test Workbench */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Workbench */}
        <Card className="xl:col-span-5">
          <CardHeader className="pb-3">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5 bg-secondary/50 p-1 rounded-xl">
              {(
                [
                  { id: 'TEXT', label: 'Text Scam', icon: MessageSquareWarning },
                  { id: 'VOICE', label: 'Voice Scam', icon: Mic },
                  { id: 'VIDEO', label: 'Video Scam', icon: Film },
                  { id: 'SCREENSHOT', label: 'Screenshot', icon: FileImage },
                ] as const
              ).map((t) => {
                const Icon = t.icon;
                return (
                  <button
                    key={t.id}
                    onClick={() => setMode(t.id)}
                    className={cn(
                      'flex items-center justify-center gap-1.5 py-2 px-2 rounded-lg text-xs font-semibold transition-all',
                      mode === t.id
                        ? 'bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow'
                        : 'text-muted-foreground hover:text-foreground'
                    )}
                  >
                    <Icon className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{t.label}</span>
                  </button>
                );
              })}
            </div>
          </CardHeader>

          <CardContent className="space-y-4">
            {/* MODE 1: TEXT */}
            {mode === 'TEXT' && (
              <div className="space-y-3">
                <div className="flex gap-2">
                  {(['SMS', 'WhatsApp', 'Email'] as ChannelType[]).map((ch) => (
                    <Button
                      key={ch}
                      size="sm"
                      variant={textChannel === ch ? 'default' : 'outline'}
                      onClick={() => setTextChannel(ch)}
                      className="flex-1 text-xs"
                    >
                      {ch}
                    </Button>
                  ))}
                </div>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-muted-foreground">
                    Built-in SMS & Email Examples:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {[
                      ...(scenariosData?.demoDatasets.smsExamples ?? []),
                      ...(scenariosData?.demoDatasets.emailExamples ?? []),
                    ].map((ex) => (
                      <button
                        key={ex.label}
                        onClick={() => {
                          setTextChannel(ex.channel);
                          setTextInput(ex.text);
                        }}
                        className="rounded-full border border-border bg-secondary/45 px-2.5 py-1 text-[11px] hover:border-indigo-400"
                      >
                        {ex.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Textarea
                  value={textInput}
                  onChange={(e) => setTextInput(e.target.value)}
                  className="min-h-[140px] text-xs sm:text-sm"
                  placeholder="Paste SMS, WhatsApp, or Email message..."
                />

                <Button
                  size="lg"
                  className="w-full"
                  disabled={running}
                  onClick={() => runTextAnalysis()}
                >
                  {running ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Analyzing Text Scam...
                    </>
                  ) : (
                    <>
                      <ScanSearch className="h-4 w-4" /> Analyze {textChannel} Message
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* MODE 2: VOICE */}
            {mode === 'VOICE' && (
              <div className="space-y-3">
                <div className="rounded-xl border border-indigo-500/30 bg-slate-950/60 p-3.5 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold flex items-center gap-1.5 text-indigo-200">
                      <AudioWaveform className="h-4 w-4 text-cyan-400" />
                      {recording ? `Recording 00:${String(recordSeconds).padStart(2, '0')}` : voiceFileName}
                    </span>
                  </div>
                  <div className="h-14 flex items-end gap-1">
                    {waveBars.map((h, i) => (
                      <div
                        key={i}
                        className={cn(
                          'flex-1 rounded-full transition-all',
                          recording ? 'bg-rose-500' : 'bg-indigo-500/75'
                        )}
                        style={{ height: `${h}%` }}
                      />
                    ))}
                  </div>
                  <div className="flex gap-2">
                    {!recording ? (
                      <Button size="sm" onClick={startVoiceRecording} className="flex-1">
                        <Mic className="h-3.5 w-3.5" /> Record Voice
                      </Button>
                    ) : (
                      <Button size="sm" variant="destructive" onClick={stopVoiceRecording} className="flex-1">
                        <Square className="h-3.5 w-3.5" /> Stop Recording
                      </Button>
                    )}
                    <label className="flex-1">
                      <div className="h-8 rounded-md border border-border bg-secondary/50 px-3 flex items-center justify-center gap-1.5 text-xs cursor-pointer hover:bg-accent">
                        <Upload className="h-3.5 w-3.5" /> Upload Audio
                      </div>
                      <input
                        type="file"
                        accept="audio/*"
                        className="hidden"
                        onChange={(e) => {
                          const f = e.target.files?.[0] ?? null;
                          if (f) {
                            setAudioFile(f);
                            setRecordedBlob(null);
                            setVoiceFileName(f.name);
                          }
                        }}
                      />
                    </label>
                  </div>
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {scenariosData?.demoDatasets.voiceExamples.map((ve) => (
                    <button
                      key={ve.label}
                      onClick={() => {
                        setAudioFile(null);
                        setRecordedBlob(null);
                        setVoiceFileName(ve.fileName);
                        setVoiceTranscript(ve.transcript);
                      }}
                      className="rounded-full border border-border bg-secondary/45 px-2.5 py-1 text-[11px] hover:border-violet-400"
                    >
                      {ve.label}
                    </button>
                  ))}
                </div>

                <Textarea
                  value={voiceTranscript}
                  onChange={(e) => setVoiceTranscript(e.target.value)}
                  className="min-h-[100px] text-xs"
                  placeholder="Call transcript / voice context..."
                />

                <Button
                  size="lg"
                  className="w-full"
                  disabled={running}
                  onClick={() => runVoiceAnalysis()}
                >
                  {running ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Running Voice Forensics...
                    </>
                  ) : (
                    <>
                      <Mic className="h-4 w-4" /> Analyze Voice Call & Deepfake
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* MODE 3: VIDEO */}
            {mode === 'VIDEO' && (
              <div className="space-y-3">
                <label className="block rounded-xl border border-dashed border-indigo-500/40 bg-indigo-950/15 p-4 cursor-pointer text-center space-y-1.5">
                  <Film className="h-6 w-6 text-indigo-400 mx-auto" />
                  <div className="text-xs font-semibold">
                    {videoFile ? videoFile.name : 'Upload Video Call Clip (.mp4, .webm, .mov)'}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Analyzes Deepfake Probability, Identity & Voice Consistency
                  </div>
                  <input
                    type="file"
                    accept="video/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      if (f) {
                        setVideoFile(f);
                        setVideoFileName(f.name);
                      }
                    }}
                  />
                </label>

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-muted-foreground">
                    Demo Video Samples:
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {scenariosData?.demoDatasets.videoExamples.map((vid) => (
                      <button
                        key={vid.label}
                        onClick={() => {
                          setVideoFile(null);
                          setVideoFileName(vid.fileName);
                          setVideoContext(vid.contextTranscript);
                        }}
                        className="rounded-full border border-border bg-secondary/45 px-2.5 py-1 text-[11px] hover:border-cyan-400"
                      >
                        {vid.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Textarea
                  value={videoContext}
                  onChange={(e) => setVideoContext(e.target.value)}
                  className="min-h-[95px] text-xs"
                  placeholder="Spoken dialogue or video call context..."
                />

                <Button
                  size="lg"
                  className="w-full"
                  disabled={running}
                  onClick={() => runVideoAnalysis()}
                >
                  {running ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Inspecting Video Frames...
                    </>
                  ) : (
                    <>
                      <Film className="h-4 w-4" /> Analyze Video for Deepfake Fraud
                    </>
                  )}
                </Button>
              </div>
            )}

            {/* MODE 4: SCREENSHOT OCR */}
            {mode === 'SCREENSHOT' && (
              <div className="space-y-3">
                <label className="block rounded-xl border border-dashed border-indigo-500/40 bg-indigo-950/15 p-4 cursor-pointer text-center space-y-1.5">
                  <FileImage className="h-6 w-6 text-cyan-400 mx-auto" />
                  <div className="text-xs font-semibold">
                    {shotFile ? shotFile.name : 'Upload Screenshot (WhatsApp, SMS, Bank, Email)'}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Runs OCR extraction + Scam Indicator Classification
                  </div>
                  <input
                    type="file"
                    accept="image/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      if (shotPreviewUrl) URL.revokeObjectURL(shotPreviewUrl);
                      if (f) {
                        setShotFile(f);
                        setShotFileName(f.name);
                        setShotPreviewUrl(URL.createObjectURL(f));
                      }
                    }}
                  />
                </label>

                {shotPreviewUrl && (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={shotPreviewUrl}
                    alt="Uploaded screenshot preview"
                    className="w-full h-36 object-contain rounded-xl border border-border bg-black/40"
                  />
                )}

                <div className="space-y-1.5">
                  <div className="text-[11px] font-semibold text-muted-foreground">
                    Sample Scam Screenshots (No Upload Needed):
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {scenariosData?.demoDatasets.screenshotExamples.map((sh) => (
                      <button
                        key={sh.label}
                        onClick={() => {
                          setShotFile(null);
                          setShotPreviewUrl(null);
                          setShotChannel(sh.channel);
                          setShotFileName(sh.fileName);
                          setShotOcrHint(sh.ocrText);
                        }}
                        className="rounded-full border border-border bg-secondary/45 px-2.5 py-1 text-[11px] hover:border-indigo-400"
                      >
                        {sh.label}
                      </button>
                    ))}
                  </div>
                </div>

                <Textarea
                  value={shotOcrHint}
                  onChange={(e) => setShotOcrHint(e.target.value)}
                  className="min-h-[90px] text-xs"
                  placeholder="OCR text or screenshot message context..."
                />

                <Button
                  size="lg"
                  className="w-full"
                  disabled={running}
                  onClick={() => runScreenshotAnalysis()}
                >
                  {running ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" /> Running OCR & Scam Analysis...
                    </>
                  ) : (
                    <>
                      <FileImage className="h-4 w-4" /> Run Screenshot OCR Analyzer
                    </>
                  )}
                </Button>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Right Live Output Area */}
        <div className="xl:col-span-7 space-y-4">
          {/* Large Visual Trust Meter */}
          <TrustMeter
            riskScore={hasActiveResult ? activeRiskScore : 12}
            title="Scam Lab Live Trust Meter"
          />

          {/* Mode-Specific Output Card */}
          {!hasActiveResult ? (
            <Card className="p-8 text-center space-y-2 border-indigo-500/25">
              <Sparkles className="h-8 w-8 text-indigo-400 mx-auto" />
              <h2 className="font-display text-lg font-bold">
                Ready for Real-Time Scam Testing
              </h2>
              <p className="text-xs text-muted-foreground max-w-md mx-auto">
                Click any of the 8 Demo Scenarios above or click the Analyze button on the left to inspect Trust Meter, AI Risk Twin animation, Scam Personality, and Explainable AI in seconds.
              </p>
            </Card>
          ) : (
            <>
              {/* Summary Metrics by Modality */}
              {mode === 'TEXT' && textResult && (
                <Card className="border-indigo-500/35">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Badge variant="cyber">{textResult.threatCategory}</Badge>
                        <h3 className="font-display text-base font-bold mt-1">
                          {textResult.simpleSummary}
                        </h3>
                      </div>
                      <span
                        className={cn(
                          'rounded-full border px-3 py-1 text-xs font-bold',
                          riskBadgeStyles(textResult.riskLevel)
                        )}
                      >
                        Risk {textResult.riskScore}/100 · Prob {textResult.scamProbability}%
                      </span>
                    </div>
                  </CardContent>
                </Card>
              )}

              {mode === 'VOICE' && voiceResult && (
                <Card className="border-violet-500/35">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Badge variant="cyber">{voiceResult.emotion}</Badge>
                        <h3 className="font-display text-base font-bold mt-1">
                          {voiceResult.fourQuestions.isThisAScam}
                        </h3>
                      </div>
                      <span className="font-mono text-sm font-bold text-rose-300">
                        Risk Score: {voiceResult.voiceRiskScore}/100
                      </span>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-secondary/35 p-3 text-xs">
                      <div className="text-[10px] uppercase text-muted-foreground font-semibold mb-1">
                        Transcription
                      </div>
                      <p className="italic text-foreground/90">&ldquo;{voiceResult.transcript}&rdquo;</p>
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-6 gap-2 text-center text-xs">
                      {[
                        { label: 'Risk Score', val: `${voiceResult.voiceRiskScore}/100` },
                        { label: 'Deepfake Prob', val: `${voiceResult.deepfakeProbability}%` },
                        { label: 'Urgency Score', val: `${voiceResult.urgencyDetection}%` },
                        { label: 'Pressure Score', val: `${voiceResult.pressureTactics}%` },
                        {
                          label: 'Manipulation',
                          val: `${Math.round(
                            (voiceResult.fearDetection +
                              voiceResult.urgencyDetection +
                              voiceResult.pressureTactics) /
                              3
                          )}%`,
                        },
                        { label: 'Authenticity', val: `${voiceResult.voiceAuthenticity}%` },
                      ].map((m) => (
                        <div key={m.label} className="rounded-xl border border-border bg-secondary/35 p-2">
                          <div className="text-[10px] text-muted-foreground">{m.label}</div>
                          <div className="font-mono font-bold text-sm">{m.val}</div>
                        </div>
                      ))}
                    </div>
                    <div className="rounded-xl border border-indigo-500/25 bg-indigo-500/5 p-3 text-xs">
                      <strong className="text-indigo-300">AI Explanation: </strong>
                      {voiceResult.fourQuestions.whyDangerous}
                    </div>
                  </CardContent>
                </Card>
              )}

              {mode === 'VIDEO' && videoResult && (
                <Card className="border-cyan-500/35">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Badge
                          className={cn(
                            'text-xs font-bold',
                            videoResult.verdictBadge === 'High Risk'
                              ? 'bg-rose-500/20 text-rose-300'
                              : videoResult.verdictBadge === 'Suspicious'
                                ? 'bg-amber-500/20 text-amber-300'
                                : 'bg-emerald-500/20 text-emerald-300'
                          )}
                        >
                          {videoResult.verdictBadge}
                        </Badge>
                        <h3 className="font-display text-base font-bold mt-1">
                          {videoResult.aiSummary}
                        </h3>
                      </div>
                      <div className="font-mono text-xl font-bold" style={{ color: riskGaugeColor(videoResult.fraudRiskScore) }}>
                        {videoResult.fraudRiskScore}/100
                      </div>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                      <div className="rounded-xl border border-border bg-secondary/35 p-2.5">
                        <div className="text-[10px] text-muted-foreground">Face Authenticity</div>
                        <div className="font-mono font-bold text-cyan-300">{videoResult.identityConsistency}%</div>
                      </div>
                      <div className="rounded-xl border border-border bg-secondary/35 p-2.5">
                        <div className="text-[10px] text-muted-foreground">Voice Consistency</div>
                        <div className="font-mono font-bold text-indigo-300">{videoResult.voiceConsistency}%</div>
                      </div>
                      <div className="rounded-xl border border-border bg-secondary/35 p-2.5">
                        <div className="text-[10px] text-muted-foreground">Deepfake Risk</div>
                        <div className="font-mono font-bold text-rose-300">{videoResult.deepfakeProbability}%</div>
                      </div>
                      <div className="rounded-xl border border-border bg-secondary/35 p-2.5">
                        <div className="text-[10px] text-muted-foreground">Risk Score</div>
                        <div className="font-mono font-bold text-amber-300">{videoResult.fraudRiskScore}/100</div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1.5">
                      {videoResult.manipulationIndicators.map((ind, idx) => (
                        <Badge key={idx} variant="outline" className="text-[10px]">
                          {ind}
                        </Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              )}

              {mode === 'SCREENSHOT' && shotResult && (
                <Card className="border-indigo-500/35">
                  <CardContent className="p-4 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <Badge variant="cyber">{shotResult.detectedScamType}</Badge>
                        <h3 className="font-display text-base font-bold mt-1">
                          Screenshot OCR Extraction & Classification
                        </h3>
                      </div>
                      <span className="font-mono text-lg font-bold text-rose-400">
                        Risk {shotResult.riskScore}/100
                      </span>
                    </div>
                    <div className="rounded-xl border border-border/70 bg-secondary/40 p-3 text-xs">
                      <div className="text-[10px] uppercase text-muted-foreground font-semibold mb-1">
                        OCR Extracted Text
                      </div>
                      <p className="font-mono text-[11px] leading-relaxed">{shotResult.extractedText}</p>
                    </div>
                    <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3 text-xs">
                      <strong className="text-emerald-300">Recommendation: </strong>
                      {shotResult.recommendation}
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* WOW FACTOR: Auto-Animated AI Risk Twin Consequence Path */}
              {activeRiskScore >= 45 && (
                <Card className="border-rose-500/40 bg-gradient-to-r from-rose-950/25 via-slate-950/40 to-indigo-950/25">
                  <CardHeader className="pb-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <CardTitle className="flex items-center gap-2 text-sm text-rose-200">
                        <Network className="h-4 w-4 text-rose-400 animate-pulse" />
                        AI Risk Twin™ — Live Attack Consequence Simulation
                      </CardTitle>
                      <div className="flex items-center gap-2 text-xs">
                        <Badge className="bg-amber-500/20 text-amber-300">
                          Potential Loss: ${activeLossUsd.toLocaleString()}
                        </Badge>
                        <Badge className="bg-rose-500/20 text-rose-300">
                          Risk {activeRiskScore}/100
                        </Badge>
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-2">
                      {RISK_TWIN_STAGES.map((st, idx) => {
                        const Icon = st.Icon;
                        const active = idx === twinStage;
                        const passed = idx <= twinStage;
                        return (
                          <div
                            key={st.title}
                            className={cn(
                              'rounded-xl border p-2.5 text-xs transition-all duration-300',
                              active
                                ? 'border-rose-400 bg-rose-500/25 scale-[1.03] shadow-[0_0_20px_rgba(244,63,94,0.35)]'
                                : passed
                                  ? 'border-indigo-500/45 bg-indigo-500/15'
                                  : 'border-border/60 bg-secondary/25 opacity-60'
                            )}
                          >
                            <div className="flex items-center justify-between mb-1">
                              <Icon className={cn('h-4 w-4', active ? 'text-rose-300' : 'text-indigo-300')} />
                              {idx < 4 && <ArrowRight className="h-3 w-3 text-muted-foreground" />}
                            </div>
                            <div className="font-bold text-[11px]">{st.title}</div>
                            <div className="text-[10px] text-muted-foreground">{st.subtitle}</div>
                          </div>
                        );
                      })}
                    </div>
                    {activeRecommendation && (
                      <div className="text-xs text-emerald-300 flex items-center gap-1.5">
                        <ShieldCheck className="h-4 w-4 shrink-0" />
                        <span>
                          <strong>Stop the chain now:</strong> {activeRecommendation}
                        </span>
                      </div>
                    )}
                  </CardContent>
                </Card>
              )}

              {/* Scam Personality Detector */}
              <ScamPersonalityPanel personality={activePersonality} />

              {/* Trust & Explainability Panel */}
              <ExplainableAIPanel xai={activeXai} />
            </>
          )}

          {/* AI Scam Coach (Educational Mode) */}
          <Card className="border-cyan-500/35">
            <CardHeader className="pb-2">
              <CardTitle className="flex items-center gap-2 text-sm">
                <Bot className="h-4 w-4 text-cyan-400" />
                AI Scam Coach (Educational Mode)
              </CardTitle>
              <CardDescription>
                Ask everyday questions in simple language for yourself or your parents
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="flex flex-wrap gap-1.5">
                {[
                  'Why is this dangerous?',
                  'How does this scam work?',
                  'How can I protect my parents?',
                ].map((q) => (
                  <button
                    key={q}
                    onClick={() => askScamCoach(q)}
                    className="rounded-full border border-cyan-500/35 bg-cyan-500/10 px-3 py-1 text-xs text-cyan-300 hover:bg-cyan-500/20 transition-colors"
                  >
                    {q}
                  </button>
                ))}
              </div>

              {coachLoading && (
                <div className="text-xs text-cyan-300 animate-pulse">
                  AI Scam Coach is preparing a clear explanation...
                </div>
              )}

              {coachAnswer && !coachLoading && (
                <div className="rounded-xl border border-border/70 bg-secondary/40 p-3.5 text-xs whitespace-pre-wrap leading-relaxed">
                  {coachAnswer}
                </div>
              )}

              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  askScamCoach();
                }}
                className="flex gap-2"
              >
                <Input
                  value={coachQuestion}
                  onChange={(e) => setCoachQuestion(e.target.value)}
                  placeholder="Ask the AI Scam Coach anything..."
                />
                <Button type="submit" disabled={coachLoading}>
                  <Send className="h-3.5 w-3.5" /> Ask
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
