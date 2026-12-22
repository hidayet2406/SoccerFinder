'use client';

import React, { createContext, useCallback, useContext, useState } from 'react';

export type AdminViewState = 'ready' | 'loading' | 'empty' | 'error';

export interface AdminToast {
  id: string;
  type: 'success' | 'error';
  title: string;
  description?: string;
}

interface AdminContextValue {
  viewState: AdminViewState;
  setViewState: (state: AdminViewState) => void;
  maskPhones: boolean;
  setMaskPhones: (val: boolean) => void;
  toasts: AdminToast[];
  pushToast: (toast: Omit<AdminToast, 'id'>) => void;
  dismissToast: (id: string) => void;
}

const AdminContext = createContext<AdminContextValue | null>(null);

export function AdminProvider({ children }: { children: React.ReactNode }) {
  const [viewState, setViewState] = useState<AdminViewState>('ready');
  const [maskPhones, setMaskPhones] = useState<boolean>(true);
  const [toasts, setToasts] = useState<AdminToast[]>([]);

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<AdminToast, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3600);
  }, []);

  return (
    <AdminContext.Provider
      value={{
        viewState,
        setViewState,
        maskPhones,
        setMaskPhones,
        toasts,
        pushToast,
        dismissToast,
      }}
    >
      {children}
    </AdminContext.Provider>
  );
}

export function useAdmin() {
  const ctx = useContext(AdminContext);
  if (!ctx) throw new Error('useAdmin must be used inside AdminProvider');
  return ctx;
}

export function useAdminResource<T>(resource: string, initial: T) {
  const [items, setItems] = useState<T>(initial);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  React.useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    fetch(`/api/admin/${resource}`, { cache: 'no-store' })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'Admin məlumatları yüklənmədi.');
        return data.items as T;
      })
      .then((nextItems) => {
        if (active) setItems(nextItems);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : 'Admin məlumatları yüklənmədi.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, [resource, reloadKey]);

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  return { items, setItems, loading, error, reload };
}
