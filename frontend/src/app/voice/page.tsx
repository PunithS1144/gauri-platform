'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Activity,
  AudioWaveform,
  FileAudio,
  FileText,
  Mic,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Square,
  Upload,
  Volume2,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import type { VoiceAnalysisRecord } from '@/lib/types';
import { cn, formatRelativeTime, riskBadgeStyles, riskGaugeColor } from '@/lib/utils';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Textarea } from '@/components/ui/input';
import { Progress } from '@/components/ui/progress';
import { ExplainableAIPanel } from '@/components/shared/ExplainableAIPanel';
import { TrustMeter } from '@/components/shared/TrustMeter';

const VOICE_PRESETS = [
  {
    label: 'AI Cloned Grandson Call',
    fileName: 'grandson_emergency_clone.wav',
    durationSec: 18.4,
    transcript:
      "Grandma please help me! I got into a terrible car crash near the highway and the police are holding my phone. Please don't tell Mom, just wire $2,400 right now to my lawyer's instant account before they lock me up!",
  },
  {
    label: 'Fake Tax Enforcement Call',
    fileName: 'irs_robocall_spoof.mp3',
    durationSec: 22.0,
    transcript:
      'This is an urgent compliance call from Federal Tax Enforcement. Your Social Security number is suspended for tax evasion. Press 1 immediately or pay via Apple Gift Cards to prevent arrest today.',
  },
  {
    label: 'Legitimate Pharmacy Call',
    fileName: 'city_pharmacy_reminder.wav',
    durationSec: 11.2,
    transcript:
      'Hello, this is City Pharmacy calling with a routine reminder that your monthly prescription is ready for pickup anytime before 7 PM today.',
  },
];

export default function VoiceIntelligencePage() {
  const router = useRouter();
  const { token } = useGauri();

  const [recording, setRecording] = useState(false);
  const [recordSeconds, setRecordSeconds] = useState(0);
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null);
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [transcript, setTranscript] = useState(VOICE_PRESETS[0].transcript);
  const [fileName, setFileName] = useState(VOICE_PRESETS[0].fileName);
  const [durationSec, setDurationSec] = useState(VOICE_PRESETS[0].durationSec);
  const [waveformBars, setWaveformBars] = useState<number[]>(Array.from({ length: 32 }, () => 18));
  const [analyzing, setAnalyzing] = useState(false);
  const [reportSaving, setReportSaving] = useState(false);
  const [reportSavedMsg, setReportSavedMsg] = useState('');
  const [error, setError] = useState('');
  const [result, setResult] = useState<VoiceAnalysisRecord | null>(null);
  const [history, setHistory] = useState<VoiceAnalysisRecord[]>([]);

  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const animRef = useRef<number | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const loadHistory = useCallback(async () => {
    if (!token) return;
    try {
      const res = await apiFetch<{ analyses: VoiceAnalysisRecord[] }>('/api/voice/history', {}, token);
      setHistory(res.analyses);
      if (!result && res.analyses.length > 0) {
        setResult(res.analyses[0]);
      }
    } catch {
      // ignore
    }
  }, [token, result]);

  useEffect(() => {
    loadHistory();
  }, [loadHistory]);

  const stopTracksAndTimers = () => {
    if (timerRef.current) clearInterval(timerRef.current);
    if (animRef.current) cancelAnimationFrame(animRef.current);
    streamRef.current?.getTracks().forEach((t) => t.stop());
    audioCtxRef.current?.close().catch(() => {});
  };

  useEffect(() => {
    return () => stopTracksAndTimers();
  }, []);

  const startRecording = async () => {
    setError('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const audioCtx = new AudioContext();
      audioCtxRef.current = audioCtx;
      const source = audioCtx.createMediaStreamSource(stream);
      const analyser = audioCtx.createAnalyser();
      analyser.fftSize = 64;
      source.connect(analyser);

      const dataArray = new Uint8Array(analyser.frequencyBinCount);
      const updateWave = () => {
        analyser.getByteFrequencyData(dataArray);
        const bars = Array.from({ length: 32 }, (_, idx) => {
          const val = dataArray[idx % dataArray.length] ?? 20;
          return Math.max(12, Math.min(100, Math.round((val / 255) * 100)));
        });
        setWaveformBars(bars);
        animRef.current = requestAnimationFrame(updateWave);
      };
      updateWave();

      const recorder = new MediaRecorder(stream);
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      recorder.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };

      recorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' });
        setRecordedBlob(blob);
        setUploadedFile(null);
        setFileName(`live_call_${new Date().toISOString().slice(11, 19).replace(/:/g, '-')}.webm`);
        stopTracksAndTimers();
        setWaveformBars(Array.from({ length: 32 }, () => 22));
      };

      recorder.start();
      setRecording(true);
      setRecordSeconds(0);
      timerRef.current = setInterval(() => {
        setRecordSeconds((s) => {
          setDurationSec(s + 1);
          return s + 1;
        });
      }, 1000);
    } catch {
      setError('Microphone permission unavailable in this browser. You can upload an audio file or run a demo call preset below.');
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && recording) {
      mediaRecorderRef.current.stop();
      setRecording(false);
    }
  };

  const runAnalysis = async () => {
    setError('');
    setReportSavedMsg('');
    if (!recordedBlob && !uploadedFile && !transcript.trim()) {
      setError('Record audio, upload an audio file, or provide call transcript.');
      return;
    }

    setAnalyzing(true);
    try {
      const fd = new FormData();
      if (uploadedFile) {
        fd.append('audio', uploadedFile);
        fd.append('sourceType', 'UPLOADED_AUDIO');
        fd.append('fileName', uploadedFile.name);
      } else if (recordedBlob) {
        fd.append('audio', recordedBlob, fileName);
        fd.append('sourceType', 'LIVE_RECORDING');
        fd.append('fileName', fileName);
      } else {
        fd.append('sourceType', 'DEMO_SAMPLE');
        fd.append('fileName', fileName);
      }
      fd.append('durationSec', String(durationSec));
      fd.append('transcript', transcript);

      const res = await apiFetch<{ analysis: VoiceAnalysisRecord }>('/api/voice/analyze', {
        method: 'POST',
        body: fd,
      });
      setResult(res.analysis);
      setHistory((prev) => [res.analysis, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Voice analysis failed');
    } finally {
      setAnalyzing(false);
    }
  };

  const generateReport = async () => {
    if (!result) return;
    setReportSaving(true);
    try {
      await apiFetch(`/api/voice/${result.id}/report`, { method: 'POST' });
      setReportSavedMsg('Voice Investigation Report saved to Reports Center!');
    } finally {
      setReportSaving(false);
    }
  };

  return (
    <div className="space-y-5 animate-fade-up">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div>
          <Badge variant="cyber" className="mb-1">
            <AudioWaveform className="h-3 w-3 text-cyan-400" />
            Deepfake Voice & Coercion Forensics
          </Badge>
          <h1 className="font-display text-2xl font-bold tracking-tight">Voice Intelligence</h1>
          <p className="text-xs sm:text-sm text-muted-foreground">
            Record live calls or upload audio to detect AI voice cloning, fear tactics, urgency, and scam intent.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-5">
        {/* Left Studio Controls */}
        <Card className="xl:col-span-5">
          <CardHeader>
            <CardTitle>Live Acoustic Capture & Upload</CardTitle>
            <CardDescription>Start/Stop Recording, Upload Audio, or test a Deepfake Call</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* Live Waveform Visualizer */}
            <div className="rounded-2xl border border-indigo-500/30 bg-gradient-to-br from-slate-950/90 via-indigo-950/40 to-violet-950/40 p-4">
              <div className="flex items-center justify-between mb-3 text-xs">
                <span className="flex items-center gap-1.5 font-semibold text-indigo-200">
                  <Volume2 className="h-4 w-4 text-cyan-400" />
                  {recording ? 'Live Microphone Spectrum' : 'Acoustic Waveform Monitor'}
                </span>
                <span className="font-mono text-xs text-cyan-300">
                  {recording ? `REC 00:${String(recordSeconds).padStart(2, '0')}` : fileName}
                </span>
              </div>

              <div className="h-20 flex items-end justify-between gap-1 px-1">
                {waveformBars.map((h, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      'flex-1 rounded-full transition-all duration-100',
                      recording
                        ? 'bg-gradient-to-t from-rose-500 via-violet-500 to-cyan-400'
                        : 'bg-gradient-to-t from-blue-600/60 to-indigo-400/70'
                    )}
                    style={{ height: `${h}%` }}
                  />
                ))}
              </div>

              <div className="mt-4 flex flex-wrap gap-2">
                {!recording ? (
                  <Button onClick={startRecording} className="flex-1 gap-1.5">
                    <Mic className="h-4 w-4" /> Start Recording
                  </Button>
                ) : (
                  <Button variant="destructive" onClick={stopRecording} className="flex-1 gap-1.5">
                    <Square className="h-4 w-4" /> Stop Recording
                  </Button>
                )}

                <label className="flex-1">
                  <div className="h-9 rounded-lg border border-border bg-secondary/50 hover:bg-accent/60 px-3 flex items-center justify-center gap-1.5 text-xs font-medium cursor-pointer transition-colors">
                    <Upload className="h-3.5 w-3.5 text-indigo-400" />
                    Upload Audio
                  </div>
                  <input
                    type="file"
                    accept="audio/*"
                    className="hidden"
                    onChange={(e) => {
                      const f = e.target.files?.[0] ?? null;
                      if (f) {
                        setUploadedFile(f);
                        setRecordedBlob(null);
                        setFileName(f.name);
                        setDurationSec(15);
                      }
                    }}
                  />
                </label>
              </div>
            </div>

            {/* Call Scenarios */}
            <div>
              <div className="text-[11px] font-semibold text-muted-foreground mb-1.5">
                Instant Demo Voice Scenarios:
              </div>
              <div className="flex flex-wrap gap-1.5">
                {VOICE_PRESETS.map((p) => (
                  <button
                    key={p.label}
                    type="button"
                    onClick={() => {
                      setUploadedFile(null);
                      setRecordedBlob(null);
                      setFileName(p.fileName);
                      setDurationSec(p.durationSec);
                      setTranscript(p.transcript);
                    }}
                    className="rounded-full border border-border bg-secondary/45 px-2.5 py-1 text-[11px] hover:border-violet-400/60 hover:text-violet-300 transition-colors"
                  >
                    {p.label}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-xs font-medium mb-1.5 block">
                Call Transcript / Speech Context (Optional for Live Mic)
              </label>
              <Textarea
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                placeholder="Paste or edit spoken call transcript..."
                className="min-h-[115px] text-xs sm:text-sm"
              />
            </div>

            {error && <p className="text-xs text-rose-400">{error}</p>}

            <Button onClick={runAnalysis} size="lg" className="w-full" disabled={analyzing}>
              {analyzing ? (
                <>
                  <Sparkles className="h-4 w-4 animate-spin" /> Running Deepfake & Emotion Forensics...
                </>
              ) : (
                <>
                  <FileAudio className="h-4 w-4" /> Run Voice Deepfake Analysis
                </>
              )}
            </Button>
          </CardContent>
        </Card>

        {/* Right Forensics Results */}
        <div className="xl:col-span-7 space-y-4">
          {result && (
            <Card className="border-violet-500/35 overflow-hidden">
              <div
                className="h-1 w-full"
                style={{ backgroundColor: riskGaugeColor(result.voiceRiskScore) }}
              />
              <CardContent className="p-5 space-y-4">
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span
                        className={cn(
                          'rounded-full border px-2.5 py-0.5 text-xs font-bold',
                          riskBadgeStyles(result.riskLevel)
                        )}
                      >
                        {result.riskLevel}
                      </span>
                      <Badge variant="cyber">{result.emotion}</Badge>
                      <Badge variant="outline">{result.fileName}</Badge>
                    </div>
                    <h2 className="font-display text-lg font-bold pt-1">
                      {result.fourQuestions.isThisAScam}
                    </h2>
                  </div>

                  {/* Voice Risk Score vs Voice Trust Score */}
                  <div className="flex items-center gap-3 bg-secondary/40 rounded-2xl p-3 border border-border/70 shrink-0">
                    <div className="text-center">
                      <div className="text-[10px] uppercase text-muted-foreground flex items-center gap-1">
                        <ShieldAlert className="h-3 w-3 text-rose-400" /> Voice Risk
                      </div>
                      <div
                        className="font-mono text-2xl font-bold"
                        style={{ color: riskGaugeColor(result.voiceRiskScore) }}
                      >
                        {result.voiceRiskScore}
                      </div>
                    </div>
                    <div className="h-8 w-px bg-border" />
                    <div className="text-center">
                      <div className="text-[10px] uppercase text-muted-foreground flex items-center gap-1">
                        <ShieldCheck className="h-3 w-3 text-emerald-400" /> Voice Trust
                      </div>
                      <div className="font-mono text-2xl font-bold text-emerald-400">
                        {result.voiceTrustScore}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Voice Trust Meter */}
                <TrustMeter riskScore={result.voiceRiskScore} title="Voice Trust Meter" compact />

                {/* Primary Deepfake & Psychological Metrics */}
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {[
                    { label: 'Deepfake Probability', val: result.deepfakeProbability, invert: false },
                    { label: 'Voice Authenticity', val: result.voiceAuthenticity, invert: true },
                    { label: 'Scam Probability', val: result.scamProbability, invert: false },
                    { label: 'Fear Detection', val: result.fearDetection, invert: false },
                    { label: 'Urgency Detection', val: result.urgencyDetection, invert: false },
                    { label: 'Pressure Tactics', val: result.pressureTactics, invert: false },
                  ].map((m) => (
                    <div
                      key={m.label}
                      className="rounded-xl border border-border/70 bg-secondary/30 p-3 space-y-1.5"
                    >
                      <div className="flex justify-between text-xs">
                        <span className="text-muted-foreground">{m.label}</span>
                        <span className="font-mono font-bold">{m.val}%</span>
                      </div>
                      <Progress
                        value={m.val}
                        className="h-1.5"
                        indicatorClassName={
                          m.invert
                            ? 'bg-gradient-to-r from-emerald-500 to-cyan-400'
                            : m.val >= 70
                              ? 'bg-gradient-to-r from-orange-500 to-rose-500'
                              : 'bg-indigo-500'
                        }
                      />
                    </div>
                  ))}
                </div>

                {/* Acoustic Telemetry Markers */}
                <div className="rounded-xl border border-border/70 bg-secondary/25 p-3.5">
                  <div className="text-xs font-semibold flex items-center gap-1.5 mb-2.5">
                    <Activity className="h-3.5 w-3.5 text-cyan-400" />
                    Neural Vocoder & Acoustic Forensics
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-center">
                    <div className="rounded-lg bg-background/50 p-2">
                      <div className="text-[10px] text-muted-foreground">Spectral Flatness</div>
                      <div className="font-mono text-sm font-bold text-indigo-300">
                        {result.acousticMarkers.spectralFlatness}
                      </div>
                    </div>
                    <div className="rounded-lg bg-background/50 p-2">
                      <div className="text-[10px] text-muted-foreground">Pitch Jitter</div>
                      <div className="font-mono text-sm font-bold text-indigo-300">
                        {result.acousticMarkers.pitchJitterMs}ms
                      </div>
                    </div>
                    <div className="rounded-lg bg-background/50 p-2">
                      <div className="text-[10px] text-muted-foreground">HNR Ratio</div>
                      <div className="font-mono text-sm font-bold text-indigo-300">
                        {result.acousticMarkers.harmonicToNoiseDb} dB
                      </div>
                    </div>
                    <div className="rounded-lg bg-background/50 p-2">
                      <div className="text-[10px] text-muted-foreground">Cadence Uniformity</div>
                      <div className="font-mono text-sm font-bold text-violet-300">
                        {result.acousticMarkers.cadenceUniformity}
                      </div>
                    </div>
                    <div className="rounded-lg bg-background/50 p-2">
                      <div className="text-[10px] text-muted-foreground">Spoof Artifact</div>
                      <div className="font-mono text-sm font-bold text-rose-300">
                        {result.acousticMarkers.backgroundSpoofArtifact}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Explainable AI Glass-Box Reasoning */}
                <ExplainableAIPanel xai={result.explainableAI} />

                {/* Plain Language Advice + Generate Report Button */}
                <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/5 p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="text-xs font-bold text-emerald-300">Recommended Action</div>
                    <p className="text-xs text-muted-foreground">
                      {result.fourQuestions.recommendedAction.join(' • ')}
                    </p>
                  </div>
                  <Button
                    onClick={generateReport}
                    disabled={reportSaving}
                    className="shrink-0 gap-1.5"
                  >
                    <FileText className="h-4 w-4" />
                    {reportSaving ? 'Generating...' : 'Generate Voice Investigation Report'}
                  </Button>
                </div>

                {reportSavedMsg && (
                  <div className="flex items-center justify-between rounded-xl border border-cyan-500/40 bg-cyan-500/10 px-3.5 py-2 text-xs text-cyan-300">
                    <span>{reportSavedMsg}</span>
                    <button onClick={() => router.push('/reports')} className="underline font-semibold">
                      Open Reports →
                    </button>
                  </div>
                )}
              </CardContent>
            </Card>
          )}

          {/* Voice History */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle>Voice Investigation History</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 max-h-56 overflow-y-auto">
              {history.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setResult(v)}
                  className={cn(
                    'w-full text-left flex items-center justify-between gap-3 rounded-xl border p-2.5 text-xs transition-colors',
                    result?.id === v.id
                      ? 'border-violet-500/50 bg-violet-500/10'
                      : 'border-border/70 bg-secondary/25 hover:bg-accent/50'
                  )}
                >
                  <div className="min-w-0">
                    <div className="font-semibold truncate">
                      {v.fileName} · Deepfake {v.deepfakeProbability}%
                    </div>
                    <div className="text-[11px] text-muted-foreground truncate">{v.transcript}</div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span className="text-[10px] text-muted-foreground">
                      {formatRelativeTime(v.createdAt)}
                    </span>
                    <span
                      className={cn(
                        'rounded-full border px-2 py-0.5 text-[10px] font-bold',
                        riskBadgeStyles(v.riskLevel)
                      )}
                    >
                      {v.voiceRiskScore}
                    </span>
                  </div>
                </button>
              ))}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
