'use client';

import React, { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react';
import {
  API_BASE_URL,
  WS_BASE_URL,
  apiFetch,
  clearApiCache,
  getStoredToken,
  setStoredToken,
} from '@/lib/api';
import type { AuthUser, PipelineEvent, SupportedLanguage } from '@/lib/types';

export type RealtimeMode = 'WEBSOCKET' | 'SSE_FALLBACK' | 'CONNECTING' | 'OFFLINE';

interface GauriContextValue {
  user: AuthUser | null;
  token: string | null;
  authLoading: boolean;
  theme: 'dark' | 'light';
  toggleTheme: () => void;
  largeText: boolean;
  toggleLargeText: () => void;
  highContrast: boolean;
  toggleHighContrast: () => void;
  language: SupportedLanguage;
  setLanguage: (lang: SupportedLanguage) => void;
  realtimeMode: RealtimeMode;
  preferSseFallback: boolean;
  setPreferSseFallback: (v: boolean) => void;
  liveEvents: PipelineEvent[];
  unreadCount: number;
  clearUnread: () => void;
  copilotDrawerOpen: boolean;
  setCopilotDrawerOpen: (open: boolean) => void;
  authModalOpen: boolean;
  setAuthModalOpen: (open: boolean) => void;
  juryModalOpen: boolean;
  setJuryModalOpen: (open: boolean) => void;
  execDemoModalOpen: boolean;
  setExecDemoModalOpen: (open: boolean) => void;
  switchDemoPersona: (userId: string) => Promise<void>;
  loginWithEmail: (email: string, password: string) => Promise<void>;
  registerAccount: (payload: {
    name: string;
    email: string;
    password: string;
    persona: string;
    guardianEmail?: string;
  }) => Promise<void>;
  refreshUser: () => Promise<void>;
  clearUserData: (scope?: 'ALL' | 'SCANS' | 'CHAT' | 'ALERTS') => Promise<void>;
  logout: () => void;
  lastEventTick: number;
}

const GauriContext = createContext<GauriContextValue | undefined>(undefined);

export function GauriProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [authLoading, setAuthLoading] = useState(true);
  const [theme, setTheme] = useState<'dark' | 'light'>('dark');
  const [largeText, setLargeText] = useState(false);
  const [highContrast, setHighContrast] = useState(false);
  const [language, setLanguageState] = useState<SupportedLanguage>('en');
  const [realtimeMode, setRealtimeMode] = useState<RealtimeMode>('CONNECTING');
  const [preferSseFallback, setPreferSseFallback] = useState(false);
  const [liveEvents, setLiveEvents] = useState<PipelineEvent[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [copilotDrawerOpen, setCopilotDrawerOpen] = useState(false);
  const [authModalOpen, setAuthModalOpen] = useState(false);
  const [juryModalOpen, setJuryModalOpen] = useState(false);
  const [execDemoModalOpen, setExecDemoModalOpen] = useState(false);
  const [lastEventTick, setLastEventTick] = useState(0);

  const wsRef = useRef<WebSocket | null>(null);
  const sseRef = useRef<EventSource | null>(null);

  useEffect(() => {
    const savedTheme =
      typeof window !== 'undefined' ? window.localStorage.getItem('gauri_theme') : null;
    const initial = savedTheme === 'light' ? 'light' : 'dark';
    setTheme(initial);
    document.documentElement.classList.toggle('dark', initial === 'dark');

    if (typeof window !== 'undefined') {
      const lt = window.localStorage.getItem('gauri_large_text') === 'true';
      const hc = window.localStorage.getItem('gauri_high_contrast') === 'true';
      const savedLang = window.localStorage.getItem('gauri_lang') as SupportedLanguage | null;
      if (savedLang && ['en', 'hi', 'kn', 'te', 'ta'].includes(savedLang)) {
        setLanguageState(savedLang);
      }
      setLargeText(lt);
      setHighContrast(hc);
      document.documentElement.classList.toggle('large-text', lt);
      document.documentElement.classList.toggle('high-contrast', hc);
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === 'dark' ? 'light' : 'dark';
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('gauri_theme', next);
      }
      document.documentElement.classList.toggle('dark', next === 'dark');
      return next;
    });
  }, []);

  const toggleLargeText = useCallback(() => {
    setLargeText((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('gauri_large_text', String(next));
      }
      document.documentElement.classList.toggle('large-text', next);
      return next;
    });
  }, []);

  const toggleHighContrast = useCallback(() => {
    setHighContrast((prev) => {
      const next = !prev;
      if (typeof window !== 'undefined') {
        window.localStorage.setItem('gauri_high_contrast', String(next));
      }
      document.documentElement.classList.toggle('high-contrast', next);
      return next;
    });
  }, []);

  const setLanguage = useCallback((lang: SupportedLanguage) => {
    setLanguageState(lang);
    if (typeof window !== 'undefined') {
      window.localStorage.setItem('gauri_lang', lang);
    }
  }, []);

  const hydrateEvents = useCallback(async (jwt: string) => {
    try {
      const data = await apiFetch<{ events: PipelineEvent[] }>('/api/events', {}, jwt);
      setLiveEvents(data.events.slice(0, 25));
    } catch {
      // ignore initial event fetch error
    }
  }, []);

  const switchDemoPersona = useCallback(
    async (userId: string) => {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/demo', {
        method: 'POST',
        body: JSON.stringify({ userId }),
      });
      setStoredToken(res.token);
      setToken(res.token);
      setUser(res.user);
      setUnreadCount(0);
      await hydrateEvents(res.token);
      setLastEventTick((t) => t + 1);
    },
    [hydrateEvents]
  );

  const loginWithEmail = useCallback(
    async (email: string, password: string) => {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({ email, password }),
      });
      setStoredToken(res.token);
      setToken(res.token);
      setUser(res.user);
      setAuthModalOpen(false);
      await hydrateEvents(res.token);
      setLastEventTick((t) => t + 1);
    },
    [hydrateEvents]
  );

  const registerAccount = useCallback(
    async (payload: {
      name: string;
      email: string;
      password: string;
      persona: string;
      guardianEmail?: string;
    }) => {
      const res = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify(payload),
      });
      setStoredToken(res.token);
      setToken(res.token);
      setUser(res.user);
      setAuthModalOpen(false);
      await hydrateEvents(res.token);
      setLastEventTick((t) => t + 1);
    },
    [hydrateEvents]
  );

  const refreshUser = useCallback(async () => {
    if (!token) return;
    const res = await apiFetch<{ user: AuthUser }>('/api/auth/me', {}, token);
    setUser(res.user);
  }, [token]);

  const clearUserData = useCallback(
    async (scope: 'ALL' | 'SCANS' | 'CHAT' | 'ALERTS' = 'ALL') => {
      if (!token) return;
      await apiFetch('/api/data/clear', {
        method: 'POST',
        body: JSON.stringify({ scope }),
      });
      clearApiCache();
      if (scope === 'ALL') {
        setLiveEvents([]);
        setUnreadCount(0);
      }
      await hydrateEvents(token);
      setLastEventTick((t) => t + 1);
    },
    [token, hydrateEvents]
  );

  const logout = useCallback(() => {
    setStoredToken(null);
    setToken(null);
    setUser(null);
    setAuthModalOpen(true);
  }, []);

  // Bootstrap authentication
  useEffect(() => {
    let active = true;
    async function boot() {
      try {
        const existing = getStoredToken();
        if (existing) {
          try {
            const me = await apiFetch<{ user: AuthUser }>('/api/auth/me', {}, existing);
            if (!active) return;
            setToken(existing);
            setUser(me.user);
            await hydrateEvents(existing);
            setAuthLoading(false);
            return;
          } catch {
            setStoredToken(null);
          }
        }
        // Seamless demo login for immediate hackathon/investor experience
        const demo = await apiFetch<{ token: string; user: AuthUser }>('/api/auth/demo', {
          method: 'POST',
          body: JSON.stringify({ userId: 'user-elderly-01' }),
        });
        if (!active) return;
        setStoredToken(demo.token);
        setToken(demo.token);
        setUser(demo.user);
        await hydrateEvents(demo.token);
      } catch (err) {
        console.error('[Auth Bootstrap] Failed:', err);
      } finally {
        if (active) setAuthLoading(false);
      }
    }
    boot();
    return () => {
      active = false;
    };
  }, [hydrateEvents]);

  // Realtime WebSocket with automatic SSE fallback
  useEffect(() => {
    if (!token || !user) return;
    let disposed = false;

    const cleanup = () => {
      if (wsRef.current) {
        wsRef.current.close();
        wsRef.current = null;
      }
      if (sseRef.current) {
        sseRef.current.close();
        sseRef.current = null;
      }
    };

    const pushIncomingEvent = (evt: PipelineEvent) => {
      clearApiCache();
      setLiveEvents((prev) => {
        if (prev.some((p) => p.id === evt.id)) return prev;
        return [evt, ...prev].slice(0, 35);
      });
      setUnreadCount((c) => c + 1);
      setLastEventTick((t) => t + 1);
    };

    const connectSse = () => {
      if (disposed) return;
      cleanup();
      setRealtimeMode('CONNECTING');
      const sse = new EventSource(
        `${API_BASE_URL}/api/events/stream?token=${encodeURIComponent(token)}`
      );
      sseRef.current = sse;

      sse.addEventListener('connected', () => {
        if (!disposed) setRealtimeMode('SSE_FALLBACK');
      });

      sse.addEventListener('pipeline_event', (e) => {
        try {
          const parsed = JSON.parse((e as MessageEvent).data) as PipelineEvent;
          pushIncomingEvent(parsed);
        } catch {
          // ignore malformed event
        }
      });

      sse.onerror = () => {
        if (!disposed) setRealtimeMode('OFFLINE');
      };
    };

    const connectWs = () => {
      if (disposed) return;
      cleanup();
      setRealtimeMode('CONNECTING');
      try {
        const ws = new WebSocket(`${WS_BASE_URL}?token=${encodeURIComponent(token)}`);
        wsRef.current = ws;

        const wsTimeout = setTimeout(() => {
          if (ws.readyState !== WebSocket.OPEN && !disposed) {
            ws.close();
            connectSse();
          }
        }, 3500);

        ws.onopen = () => {
          clearTimeout(wsTimeout);
          if (!disposed) setRealtimeMode('WEBSOCKET');
        };

        ws.onmessage = (msg) => {
          try {
            const payload = JSON.parse(msg.data as string) as {
              kind?: string;
              event?: PipelineEvent;
            };
            if (payload.kind === 'PIPELINE_EVENT' && payload.event) {
              pushIncomingEvent(payload.event);
            }
          } catch {
            // ignore
          }
        };

        ws.onerror = () => {
          clearTimeout(wsTimeout);
          if (!disposed) connectSse();
        };

        ws.onclose = () => {
          clearTimeout(wsTimeout);
          if (!disposed && !preferSseFallback) {
            connectSse();
          }
        };
      } catch {
        connectSse();
      }
    };

    if (preferSseFallback) {
      connectSse();
    } else {
      connectWs();
    }

    return () => {
      disposed = true;
      cleanup();
    };
  }, [token, user, preferSseFallback]);

  return (
    <GauriContext.Provider
      value={{
        user,
        token,
        authLoading,
        theme,
        toggleTheme,
        largeText,
        toggleLargeText,
        highContrast,
        toggleHighContrast,
        language,
        setLanguage,
        realtimeMode,
        preferSseFallback,
        setPreferSseFallback,
        liveEvents,
        unreadCount,
        clearUnread: () => setUnreadCount(0),
        copilotDrawerOpen,
        setCopilotDrawerOpen,
        authModalOpen,
        setAuthModalOpen,
        juryModalOpen,
        setJuryModalOpen,
        execDemoModalOpen,
        setExecDemoModalOpen,
        switchDemoPersona,
        loginWithEmail,
        registerAccount,
        refreshUser,
        clearUserData,
        logout,
        lastEventTick,
      }}
    >
      {children}
    </GauriContext.Provider>
  );
}

export function useGauri() {
  const ctx = useContext(GauriContext);
  if (!ctx) throw new Error('useGauri must be used inside GauriProvider');
  return ctx;
}
