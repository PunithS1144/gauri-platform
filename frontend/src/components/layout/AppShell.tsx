'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  Activity,
  AlertTriangle,
  Award,
  Bell,
  BookOpen,
  Bot,
  Database,
  FileText,
  FlaskConical,
  Globe,
  LayoutDashboard,
  Lock,
  Menu,
  Mic,
  Moon,
  Network,
  PhoneCall,
  Play,
  Radio,
  ScanSearch,
  Search,
  Settings,
  Shield,
  ShieldAlert,
  Sparkles,
  Sun,
  TestTube2,
  Trash2,
  UserCheck,
  X,
} from 'lucide-react';
import { useGauri } from '@/context/GauriContext';
import { apiFetch } from '@/lib/api';
import { UI_STRINGS } from '@/lib/i18n';
import { cn, formatRelativeTime, riskBadgeStyles } from '@/lib/utils';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { PwaManager } from '@/components/shared/PwaManager';

const JuryModeModal = dynamic(
  () => import('@/components/modals/JuryModeModal').then((m) => m.JuryModeModal),
  { ssr: false }
);
const ExecutiveDemoModal = dynamic(
  () => import('@/components/modals/ExecutiveDemoModal').then((m) => m.ExecutiveDemoModal),
  { ssr: false }
);

const NAV_ITEMS = [
  { href: '/', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/voice-guardian', label: 'Voice Guardian™', icon: PhoneCall },
  { href: '/scam-lab', label: 'Scam Lab', icon: TestTube2 },
  { href: '/scanner', label: 'Scam Scanner', icon: ScanSearch },
  { href: '/voice', label: 'Voice Intelligence', icon: Mic },
  { href: '/copilot', label: 'AI Copilot', icon: Sparkles },
  { href: '/risk-twin', label: 'AI Risk Twin™', icon: Network },
  { href: '/alerts', label: 'Alert Center', icon: Bell },
  { href: '/knowledge', label: 'Scam Knowledge Base', icon: BookOpen },
  { href: '/datasets', label: 'Dataset Center', icon: Database },
  { href: '/datasets/transparency', label: 'How Was This Trained?', icon: Activity },
  { href: '/reports', label: 'Reports', icon: FileText },
  { href: '/testing', label: 'Testing & Readiness', icon: FlaskConical },
  { href: '/settings', label: 'Settings', icon: Settings },
];

const DEMO_PERSONAS = [
  { id: 'user-elderly-01', label: 'Meera Sharma · Elderly Parent' },
  { id: 'user-student-02', label: 'Rohan Verma · Student' },
  { id: 'user-jobseeker-03', label: 'Ananya Iyer · Job Seeker' },
  { id: 'user-analyst-04', label: 'Vikram Rao · Security Analyst' },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    user,
    token,
    authLoading,
    theme,
    toggleTheme,
    language,
    setLanguage,
    realtimeMode,
    liveEvents,
    unreadCount,
    clearUnread,
    copilotDrawerOpen,
    setCopilotDrawerOpen,
    authModalOpen,
    setAuthModalOpen,
    setJuryModalOpen,
    setExecDemoModalOpen,
    switchDemoPersona,
    loginWithEmail,
    registerAccount,
    clearUserData,
    logout,
  } = useGauri();

  const t = UI_STRINGS[language];

  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  // Global Search
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<
    { id: string; type: string; title: string; subtitle: string; href: string; score: number }[]
  >([]);
  const [searchOpen, setSearchOpen] = useState(false);

  // Quick Copilot Slide-over
  const [quickPrompt, setQuickPrompt] = useState('');
  const [quickAnswer, setQuickAnswer] = useState<{
    content: string;
    verdict?: string;
    nextSteps?: string[];
  } | null>(null);
  const [quickLoading, setQuickLoading] = useState(false);

  // Auth Modal state
  const [authTab, setAuthTab] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('meera.sharma@gauri.ai');
  const [authPassword, setAuthPassword] = useState('GauriDemo2026!');
  const [authName, setAuthName] = useState('');
  const [authPersona, setAuthPersona] = useState('Elderly Parent');
  const [authError, setAuthError] = useState('');

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === 'Escape') {
        setSearchOpen(false);
        setNotifOpen(false);
        setProfileOpen(false);
        setCopilotDrawerOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [setCopilotDrawerOpen]);

  useEffect(() => {
    if (!searchQuery.trim() || !token) {
      setSearchResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      try {
        const res = await apiFetch<{
          results: {
            id: string;
            type: string;
            title: string;
            subtitle: string;
            href: string;
            score: number;
          }[];
        }>(`/api/search?q=${encodeURIComponent(searchQuery)}`, {}, token);
        setSearchResults(res.results);
        setSearchOpen(true);
      } catch {
        // ignore search errors
      }
    }, 220);
    return () => clearTimeout(timer);
  }, [searchQuery, token]);

  const sendQuickCopilot = async (q?: string) => {
    const text = (q ?? quickPrompt).trim();
    if (!text) return;
    setQuickLoading(true);
    try {
      const res = await apiFetch<{
        assistantMessage: {
          content: string;
          structuredCard?: { verdict?: string; nextSteps?: string[] };
        };
      }>('/api/copilot/chat', {
        method: 'POST',
        body: JSON.stringify({ message: text, language }),
      });
      setQuickAnswer({
        content: res.assistantMessage.content,
        verdict: res.assistantMessage.structuredCard?.verdict,
        nextSteps: res.assistantMessage.structuredCard?.nextSteps,
      });
      if (!q) setQuickPrompt('');
    } finally {
      setQuickLoading(false);
    }
  };

  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    try {
      if (authTab === 'login') {
        await loginWithEmail(authEmail, authPassword);
      } else {
        await registerAccount({
          name: authName || 'Protected User',
          email: authEmail,
          password: authPassword,
          persona: authPersona,
        });
      }
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed');
    }
  };

  return (
    <div className="cyber-shell-bg min-h-screen flex text-foreground overflow-x-hidden">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-lg focus:bg-indigo-600 focus:px-4 focus:py-2 focus:text-xs focus:font-bold focus:text-white"
      >
        Skip to main content
      </a>
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-[264px] shrink-0 flex-col border-r border-border/70 bg-card/55 backdrop-blur-2xl sticky top-0 h-screen z-30">
        <div className="p-5 pb-4 border-b border-border/60">
          <Link href="/" className="flex items-center gap-3 group">
            <div className="relative flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-500 via-indigo-600 to-violet-600 shadow-[0_0_24px_rgba(99,102,241,0.55)]">
              <Shield className="h-5 w-5 text-white" />
              <span className="absolute -right-1 -top-1 h-3 w-3 rounded-full bg-cyan-400 ring-2 ring-background animate-pulse" />
            </div>
            <div>
              <div className="font-display text-lg font-bold tracking-wider bg-gradient-to-r from-blue-400 via-indigo-300 to-violet-400 bg-clip-text text-transparent">
                G.A.U.R.I
              </div>
              <p className="text-[10px] uppercase tracking-widest text-muted-foreground">
                Unified Risk AI
              </p>
            </div>
          </Link>
          <p className="mt-2.5 text-[11px] font-medium text-indigo-400/90">
            {t.tagline}
          </p>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href;
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition-all',
                  active
                    ? 'bg-gradient-to-r from-blue-600/25 via-indigo-600/20 to-violet-600/15 text-foreground border border-indigo-500/40 shadow-[0_0_20px_rgba(99,102,241,0.18)]'
                    : 'text-muted-foreground hover:text-foreground hover:bg-accent/50 border border-transparent'
                )}
              >
                <Icon
                  className={cn(
                    'h-4 w-4 shrink-0',
                    active ? 'text-indigo-400' : 'text-muted-foreground'
                  )}
                />
                <span>{t.nav[item.href] || item.label}</span>
                {item.href === '/alerts' && unreadCount > 0 && (
                  <span className="ml-auto rounded-full bg-rose-500/20 px-2 py-0.5 text-[10px] font-bold text-rose-400 border border-rose-500/30">
                    {unreadCount}
                  </span>
                )}
              </Link>
            );
          })}
        </nav>

        {/* Bottom Protection Status Card */}
        <div className="p-3.5 border-t border-border/60">
          <div className="rounded-xl border border-indigo-500/30 bg-gradient-to-br from-indigo-950/50 via-slate-900/60 to-violet-950/40 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-indigo-200 flex items-center gap-1.5">
                <Radio className="h-3.5 w-3.5 text-cyan-400 animate-pulse" />
                Live Telemetry
              </span>
              <span
                className={cn(
                  'rounded-full px-2 py-0.5 text-[10px] font-mono font-bold',
                  realtimeMode === 'WEBSOCKET'
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : realtimeMode === 'SSE_FALLBACK'
                      ? 'bg-amber-500/20 text-amber-300'
                      : 'bg-slate-500/20 text-slate-300'
                )}
              >
                {realtimeMode === 'WEBSOCKET'
                  ? 'WS LIVE'
                  : realtimeMode === 'SSE_FALLBACK'
                    ? 'SSE FALLBACK'
                    : realtimeMode}
              </span>
            </div>
            <p className="mt-1.5 text-[11px] text-slate-300/80">
              AI Chain: <span className="text-cyan-300 font-medium">Gemini → GPT → Claude → OSS</span>
            </p>
          </div>
        </div>
      </aside>

      {/* Mobile Sidebar Drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setMobileNavOpen(false)}
          />
          <aside className="relative z-10 w-72 bg-card border-r border-border flex flex-col p-4">
            <div className="flex items-center justify-between pb-4 border-b border-border">
              <span className="font-display text-lg font-bold text-indigo-400">G.A.U.R.I</span>
              <Button variant="ghost" size="icon" onClick={() => setMobileNavOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
            <nav className="mt-4 space-y-1 flex-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileNavOpen(false)}
                    className={cn(
                      'flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium',
                      active
                        ? 'bg-indigo-600/20 text-foreground border border-indigo-500/40'
                        : 'text-muted-foreground hover:bg-accent/60'
                    )}
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation */}
        <header className="sticky top-0 z-20 h-16 border-b border-border/70 bg-background/75 backdrop-blur-xl px-4 lg:px-6 flex items-center gap-3 justify-between">
          <div className="flex items-center gap-3 flex-1 max-w-xl">
            <Button
              variant="ghost"
              size="icon"
              className="lg:hidden"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu className="h-5 w-5" />
            </Button>

            {/* Global Search */}
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
              <Input
                ref={searchInputRef}
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
                aria-label="Global Intelligence Search (Ctrl+K)"
                placeholder="Search scans, alerts, deepfake signatures, reports... (Ctrl+K)"
                className="pl-9 pr-4 bg-secondary/40 border-border/70 h-9 text-xs sm:text-sm"
              />
              {searchOpen && searchResults.length > 0 && (
                <div className="absolute left-0 right-0 mt-2 rounded-xl border border-border bg-popover/95 backdrop-blur-xl shadow-2xl p-2 z-50">
                  <div className="flex items-center justify-between px-2 py-1 text-[10px] uppercase tracking-wider text-muted-foreground">
                    <span>Intelligence Matches</span>
                    <button onClick={() => setSearchOpen(false)} className="hover:text-foreground">
                      Close
                    </button>
                  </div>
                  {searchResults.map((r) => (
                    <button
                      key={`${r.type}-${r.id}`}
                      onClick={() => {
                        setSearchOpen(false);
                        setSearchQuery('');
                        router.push(r.href);
                      }}
                      className="w-full text-left flex items-center justify-between gap-3 rounded-lg px-2.5 py-2 hover:bg-accent/70 transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{r.title}</div>
                        <div className="text-[11px] text-muted-foreground truncate">{r.subtitle}</div>
                      </div>
                      <Badge variant="cyber" className="shrink-0 text-[10px]">
                        {r.type} · {r.score}
                      </Badge>
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          {/* Right Controls: Language, Judge Mode, Jury Mode, AI Copilot, Notifications, Theme Toggle, Profile */}
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-1 rounded-lg border border-border/80 bg-secondary/40 px-2 h-9 text-xs shrink-0">
              <Globe className="h-3.5 w-3.5 text-cyan-400 shrink-0" />
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as 'en' | 'hi' | 'kn' | 'te' | 'ta')}
                aria-label="Application & Voice Guardian Language"
                className="bg-transparent text-xs font-medium focus:outline-none cursor-pointer"
              >
                <option value="en" className="bg-slate-900 text-white">English</option>
                <option value="hi" className="bg-slate-900 text-white">हिन्दी (Hindi)</option>
                <option value="kn" className="bg-slate-900 text-white">ಕನ್ನಡ (Kannada)</option>
                <option value="te" className="bg-slate-900 text-white">తెలుగు (Telugu)</option>
                <option value="ta" className="bg-slate-900 text-white">தமிழ் (Tamil)</option>
              </select>
            </label>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setJuryModalOpen(true)}
              className="hidden xl:inline-flex gap-1.5 h-9 px-3 text-[11px] font-bold border-amber-500/40 text-amber-300 hover:bg-amber-500/10"
              aria-label="Open Jury Mode: Why Does This Work"
            >
              <Award className="h-3.5 w-3.5" />
              WHY DOES THIS WORK?
            </Button>

            <Button
              size="sm"
              variant="outline"
              onClick={() => setExecDemoModalOpen(true)}
              className="hidden md:inline-flex gap-1.5 h-9 px-3 text-[11px] font-bold border-cyan-500/45 text-cyan-300 hover:bg-cyan-500/10"
              aria-label="Launch Judge Mode One-Click Demo"
            >
              <Play className="h-3.5 w-3.5 text-emerald-400" />
              JUDGE MODE
            </Button>

            <Button
              size="sm"
              onClick={() => setCopilotDrawerOpen(!copilotDrawerOpen)}
              className="hidden sm:inline-flex gap-1.5 h-9 px-3.5 text-xs"
              aria-expanded={copilotDrawerOpen}
            >
              <Sparkles className="h-3.5 w-3.5" />
              AI Copilot
            </Button>

            {/* Notifications */}
            <div className="relative">
              <Button
                variant="outline"
                size="icon"
                className="relative h-9 w-9 rounded-lg"
                onClick={() => {
                  setNotifOpen(!notifOpen);
                  clearUnread();
                }}
                aria-label="Notifications"
              >
                <Bell className="h-4 w-4" />
                {unreadCount > 0 && (
                  <span className="absolute -right-1 -top-1 flex h-4 w-4 items-center justify-center rounded-full bg-rose-500 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </Button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-border bg-popover/95 backdrop-blur-xl shadow-2xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 border-b border-border/60">
                    <span className="text-xs font-semibold flex items-center gap-1.5">
                      <Activity className="h-3.5 w-3.5 text-indigo-400" />
                      {t.common.notifications} ({realtimeMode})
                    </span>
                    <button
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Close
                    </button>
                  </div>
                  <div className="mt-2 max-h-72 overflow-y-auto space-y-2">
                    {liveEvents.slice(0, 8).map((ev) => (
                      <div
                        key={ev.id}
                        className="rounded-xl border border-border/60 bg-secondary/35 p-2.5 text-xs"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-semibold truncate">{ev.title}</span>
                          <span
                            className={cn(
                              'rounded-full border px-1.5 py-0.5 text-[9px] font-bold',
                              riskBadgeStyles(ev.severity)
                            )}
                          >
                            {ev.severity}
                          </span>
                        </div>
                        <p className="mt-1 text-[11px] text-muted-foreground line-clamp-2">
                          {ev.description}
                        </p>
                        <div className="mt-1 text-[10px] text-muted-foreground/80 flex justify-between">
                          <span>{ev.type}</span>
                          <span>{formatRelativeTime(ev.createdAt)}</span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Theme Toggle */}
            <Button
              variant="outline"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9 rounded-lg"
              aria-label="Toggle Theme"
            >
              {theme === 'dark' ? (
                <Sun className="h-4 w-4 text-amber-300" />
              ) : (
                <Moon className="h-4 w-4 text-indigo-600" />
              )}
            </Button>

            {/* Profile & Persona Switcher */}
            <div className="relative">
              <button
                onClick={() => setProfileOpen(!profileOpen)}
                className="flex items-center gap-2 rounded-xl border border-border/80 bg-secondary/40 px-2.5 py-1.5 hover:bg-accent/60 transition-colors"
              >
                <div className="flex h-6 w-6 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 text-[11px] font-bold text-white">
                  {user?.name?.charAt(0) ?? 'G'}
                </div>
                <div className="hidden md:block text-left leading-tight">
                  <div className="text-xs font-semibold">{user?.name ?? 'Demo User'}</div>
                  <div className="text-[10px] text-indigo-400">{user?.persona ?? 'Protected'}</div>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-72 rounded-2xl border border-border bg-popover/95 backdrop-blur-xl shadow-2xl p-3 z-50">
                  <div className="pb-2 border-b border-border/60">
                    <div className="text-xs font-semibold">{user?.name}</div>
                    <div className="text-[11px] text-muted-foreground">{user?.email}</div>
                    <Badge variant="cyber" className="mt-1.5 text-[10px]">
                      {user?.persona}
                    </Badge>
                  </div>
                  <div className="mt-2.5">
                    <div className="text-[10px] font-semibold uppercase tracking-wider text-muted-foreground mb-1.5">
                      Switch Demo Persona (JWT)
                    </div>
                    <div className="space-y-1">
                      {DEMO_PERSONAS.map((p) => (
                        <button
                          key={p.id}
                          onClick={async () => {
                            try {
                              await switchDemoPersona(p.id);
                            } catch (err) {
                              console.error('Failed to switch demo persona:', err);
                            } finally {
                              setProfileOpen(false);
                            }
                          }}
                          className={cn(
                            'w-full text-left flex items-center gap-2 rounded-lg px-2.5 py-1.5 text-xs transition-colors',
                            user?.id === p.id
                              ? 'bg-indigo-500/20 text-indigo-300 font-medium'
                              : 'hover:bg-accent/70'
                          )}
                        >
                          <UserCheck className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{p.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>
                  <div className="mt-3 pt-2 border-t border-border/60 space-y-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="w-full text-xs text-amber-300 border-amber-500/35 hover:bg-amber-500/10"
                      onClick={async () => {
                        await clearUserData('ALL');
                        setProfileOpen(false);
                      }}
                    >
                      <Trash2 className="h-3 w-3" /> {t.common.clearAll}
                    </Button>
                    <div className="flex gap-2">
                      <Button
                        variant="outline"
                        size="sm"
                        className="flex-1 text-xs"
                        onClick={() => {
                          setProfileOpen(false);
                          setAuthModalOpen(true);
                        }}
                      >
                        <Lock className="h-3 w-3" /> Account / Sign In
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="text-xs text-rose-400"
                        onClick={() => {
                          setProfileOpen(false);
                          logout();
                        }}
                      >
                        Sign Out
                      </Button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Body */}
        <main id="main-content" className="flex-1 p-3 sm:p-4 lg:p-6 max-w-[1920px] w-full mx-auto overflow-x-hidden" tabIndex={-1}>
          {authLoading ? (
            <div className="flex items-center justify-center h-[60vh]">
              <div className="text-center space-y-3">
                <div className="mx-auto h-12 w-12 rounded-2xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center animate-pulse">
                  <ShieldAlert className="h-6 w-6 text-white" />
                </div>
                <p className="text-sm text-muted-foreground">
                  Initializing G.A.U.R.I Unified Risk Intelligence...
                </p>
              </div>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      {/* Quick AI Copilot Slide-over Drawer */}
      {copilotDrawerOpen && (
        <div className="fixed inset-y-0 right-0 z-50 w-full sm:w-[410px] border-l border-border bg-card/95 backdrop-blur-2xl shadow-2xl flex flex-col">
          <div className="p-4 border-b border-border/70 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="h-8 w-8 rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 flex items-center justify-center">
                <Bot className="h-4 w-4 text-white" />
              </div>
              <div>
                <div className="text-sm font-bold">G.A.U.R.I Copilot</div>
                <div className="text-[11px] text-muted-foreground">
                  Plain-language threat guidance
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1">
              <Button
                variant="ghost"
                size="sm"
                className="text-xs"
                onClick={() => {
                  setCopilotDrawerOpen(false);
                  router.push('/copilot');
                }}
              >
                Full View
              </Button>
              <Button variant="ghost" size="icon" onClick={() => setCopilotDrawerOpen(false)}>
                <X className="h-4 w-4" />
              </Button>
            </div>
          </div>

          <div className="p-4 flex-1 overflow-y-auto space-y-3">
            <div className="text-xs text-muted-foreground">Quick Questions:</div>
            <div className="flex flex-wrap gap-1.5">
              {[
                'Is this a scam?',
                'Why is this risky?',
                'What should I do next?',
                'Explain this risk score.',
                'Generate a report.',
              ].map((q) => (
                <button
                  key={q}
                  onClick={() => sendQuickCopilot(q)}
                  className="rounded-full border border-indigo-500/30 bg-indigo-500/10 px-3 py-1 text-xs text-indigo-300 hover:bg-indigo-500/20 transition-colors"
                >
                  {q}
                </button>
              ))}
            </div>

            {quickLoading && (
              <div className="rounded-xl border border-border p-4 text-xs text-muted-foreground animate-pulse">
                Analyzing live risk snapshot & threat timeline...
              </div>
            )}

            {quickAnswer && !quickLoading && (
              <div className="rounded-2xl border border-indigo-500/30 bg-secondary/40 p-4 space-y-3">
                {quickAnswer.verdict && (
                  <Badge variant="cyber">{quickAnswer.verdict}</Badge>
                )}
                <p className="text-xs leading-relaxed whitespace-pre-wrap">{quickAnswer.content}</p>
                {quickAnswer.nextSteps && quickAnswer.nextSteps.length > 0 && (
                  <div className="pt-2 border-t border-border/60">
                    <div className="text-[11px] font-semibold text-emerald-400 mb-1">
                      Recommended Actions:
                    </div>
                    <ul className="space-y-1 text-xs text-muted-foreground list-disc pl-4">
                      {quickAnswer.nextSteps.map((s, idx) => (
                        <li key={idx}>{s}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}
          </div>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              sendQuickCopilot();
            }}
            className="p-3 border-t border-border/70 flex gap-2"
          >
            <Input
              value={quickPrompt}
              onChange={(e) => setQuickPrompt(e.target.value)}
              placeholder="Ask in simple words..."
            />
            <Button type="submit" disabled={quickLoading}>
              Ask
            </Button>
          </form>
        </div>
      )}

      {/* JWT Auth Modal */}
      {authModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="cyber-glass w-full max-w-md rounded-2xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="font-display text-lg font-bold">G.A.U.R.I Secure Access</h2>
                <p className="text-xs text-muted-foreground">
                  JWT-authenticated risk intelligence workspace
                </p>
              </div>
              {user && (
                <Button variant="ghost" size="icon" onClick={() => setAuthModalOpen(false)}>
                  <X className="h-4 w-4" />
                </Button>
              )}
            </div>

            <div className="flex gap-2 bg-secondary/50 p-1 rounded-xl">
              <button
                onClick={() => setAuthTab('login')}
                className={cn(
                  'flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                  authTab === 'login' ? 'bg-indigo-600 text-white' : 'text-muted-foreground'
                )}
              >
                Sign In
              </button>
              <button
                onClick={() => setAuthTab('register')}
                className={cn(
                  'flex-1 py-1.5 rounded-lg text-xs font-semibold transition-colors',
                  authTab === 'register' ? 'bg-indigo-600 text-white' : 'text-muted-foreground'
                )}
              >
                Create Account
              </button>
            </div>

            <form onSubmit={handleAuthSubmit} className="space-y-3">
              {authTab === 'register' && (
                <>
                  <Input
                    placeholder="Full Name"
                    value={authName}
                    onChange={(e) => setAuthName(e.target.value)}
                    required
                  />
                  <select
                    value={authPersona}
                    onChange={(e) => setAuthPersona(e.target.value)}
                    className="w-full h-9 rounded-lg border border-input bg-background/60 px-3 text-sm"
                  >
                    <option>Elderly Parent</option>
                    <option>Student</option>
                    <option>Job Seeker</option>
                    <option>First-Time Smartphone User</option>
                    <option>Non-Technical User</option>
                    <option>Security Analyst</option>
                  </select>
                </>
              )}
              <Input
                type="email"
                placeholder="Email address"
                value={authEmail}
                onChange={(e) => setAuthEmail(e.target.value)}
                required
              />
              <Input
                type="password"
                placeholder="Password"
                value={authPassword}
                onChange={(e) => setAuthPassword(e.target.value)}
                required
              />
              {authError && <p className="text-xs text-rose-400">{authError}</p>}
              <Button type="submit" className="w-full">
                {authTab === 'login' ? 'Sign In with JWT' : 'Create Protected Account'}
              </Button>
            </form>

            <div className="pt-2 border-t border-border/60">
              <div className="text-[11px] text-muted-foreground mb-2">
                Or launch 1-click Hackathon Investor Demo Profile:
              </div>
              <div className="grid grid-cols-2 gap-2">
                {DEMO_PERSONAS.map((p) => (
                  <Button
                    key={p.id}
                    variant="outline"
                    size="sm"
                    className="text-[11px] justify-start truncate"
                    onClick={async () => {
                      await switchDemoPersona(p.id);
                      setAuthModalOpen(false);
                    }}
                  >
                    {p.label.split('·')[1]?.trim()}
                  </Button>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      <JuryModeModal />
      <ExecutiveDemoModal />
      <PwaManager />
    </div>
  );
}
