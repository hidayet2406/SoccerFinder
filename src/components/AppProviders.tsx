'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { I18N, type TranslationDict } from '@/lib/i18n';
import type { Lang, NotificationRecord, Theme } from '@/lib/types';
import { createClient, isSupabaseConfigured } from '@/lib/supabase/client';
import type { User } from '@supabase/supabase-js';

interface AppContextValue {
  lang: Lang;
  setLang: (lang: Lang) => void;
  t: TranslationDict;
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
  user: User | null;
  authLoading: boolean;
  supabaseReady: boolean;
  notifications: NotificationRecord[];
  unreadCount: number;
  markNotificationRead: (id: string) => Promise<void>;
  markAllNotificationsRead: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AppContext = createContext<AppContextValue | null>(null);

export function AppProviders({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('az');
  const [theme, setThemeState] = useState<Theme>('light');
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [notifications, setNotifications] = useState<NotificationRecord[]>([]);
  const supabaseReady = isSupabaseConfigured();

  useEffect(() => {
    const isIPhoneOrIPad = /iPhone|iPad|iPod/i.test(window.navigator.userAgent)
      || (window.navigator.platform === 'MacIntel' && window.navigator.maxTouchPoints > 1);
    if (isIPhoneOrIPad) document.documentElement.classList.add('ios-form-controls');
    return () => document.documentElement.classList.remove('ios-form-controls');
  }, []);

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', next);
    }
    try {
      localStorage.setItem('sf-theme', next);
    } catch {
      // ignore storage errors
    }
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === 'light' ? 'dark' : 'light');
  }, [theme, setTheme]);

  const setLang = useCallback((next: Lang) => {
    setLangState(next);
    if (typeof document !== 'undefined') {
      document.documentElement.lang = next;
    }
    try {
      localStorage.setItem('sf-lang', next);
    } catch {
      // ignore storage errors
    }
  }, []);

  // Load saved theme & language on mount
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem('sf-theme');
      if (savedTheme === 'dark' || savedTheme === 'light') {
        setThemeState(savedTheme);
        document.documentElement.setAttribute('data-theme', savedTheme);
      } else {
        document.documentElement.setAttribute('data-theme', 'light');
      }
      const savedLang = localStorage.getItem('sf-lang');
      if (savedLang === 'az' || savedLang === 'en' || savedLang === 'ru') {
        setLangState(savedLang);
        document.documentElement.lang = savedLang;
      }
    } catch {
      document.documentElement.setAttribute('data-theme', 'light');
    }
  }, []);

  // Supabase Auth listener
  useEffect(() => {
    const supabase = createClient();
    if (!supabase) {
      setAuthLoading(false);
      return;
    }

    let mounted = true;
    supabase.auth.getUser().then(({ data }) => {
      if (!mounted) return;
      setUser(data.user ?? null);
      setAuthLoading(false);
    });

    const { data: sub } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!mounted) return;
      setUser(session?.user ?? null);
      setAuthLoading(false);
    });

    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  // Load & subscribe to Realtime notifications when logged in
  useEffect(() => {
    const supabase = createClient();
    if (!supabase || !user) {
      setNotifications([]);
      return;
    }

    let active = true;
    supabase
      .from('notifications')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20)
      .then(({ data }) => {
        if (!active || !data) return;
        setNotifications(data as NotificationRecord[]);
      });

    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'notifications',
          filter: `user_id=eq.${user.id}`,
        },
        (payload) => {
          const newItem = payload.new as NotificationRecord;
          setNotifications((prev) => [newItem, ...prev].slice(0, 20));
        }
      )
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user]);

  const markNotificationRead = useCallback(async (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, is_read: true } : n)));
    const supabase = createClient();
    if (!supabase) return;
    await supabase.from('notifications').update({ is_read: true }).eq('id', id);
  }, []);

  const markAllNotificationsRead = useCallback(async () => {
    if (!user) return;
    setNotifications((prev) => prev.map((n) => ({ ...n, is_read: true })));
    const supabase = createClient();
    if (!supabase) return;
    await supabase
      .from('notifications')
      .update({ is_read: true })
      .eq('user_id', user.id)
      .eq('is_read', false);
  }, [user]);

  const signOut = useCallback(async () => {
    const supabase = createClient();
    if (supabase) {
      await supabase.auth.signOut();
    }
    setUser(null);
    setNotifications([]);
  }, []);

  const unreadCount = notifications.filter((n) => !n.is_read).length;

  return (
    <AppContext.Provider
      value={{
        lang,
        setLang,
        t: I18N[lang],
        theme,
        setTheme,
        toggleTheme,
        user,
        authLoading,
        supabaseReady,
        notifications,
        unreadCount,
        markNotificationRead,
        markAllNotificationsRead,
        signOut,
      }}
    >
      {children}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used inside AppProviders');
  return ctx;
}
