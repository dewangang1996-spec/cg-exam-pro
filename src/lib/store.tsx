import { createContext, useCallback, useContext, useEffect, useState, ReactNode } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase } from './supabase';
import { Category, DEFAULT_SETTINGS, Member, Settings } from './types';

interface Store {
  ready: boolean;
  session: Session | null;
  member: Member | null;
  isAdmin: boolean;
  hasPass: boolean;
  settings: Settings;
  categories: Category[];
  reloadMember: () => Promise<void>;
  reloadSettings: () => Promise<void>;
  reloadCategories: () => Promise<void>;
  toast: (msg: string, kind?: 'ok' | 'err') => void;
}

const Ctx = createContext<Store>(null as any);
export const useStore = () => useContext(Ctx);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [member, setMember] = useState<Member | null>(null);
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [categories, setCategories] = useState<Category[]>([]);
  const [toastMsg, setToastMsg] = useState<{ msg: string; kind: 'ok' | 'err' } | null>(null);

  const loadMember = useCallback(async (s: Session | null) => {
    if (!s) return setMember(null);
    const { data } = await supabase.from('members').select('*').eq('id', s.user.id).maybeSingle();
    setMember((data as Member) || null);
  }, []);

  const reloadSettings = useCallback(async () => {
    const { data } = await supabase.from('app_settings').select('*').eq('id', 1).maybeSingle();
    if (data) setSettings({ ...DEFAULT_SETTINGS, ...data, features: { ...DEFAULT_SETTINGS.features, ...(data.features || {}) } });
  }, []);

  const reloadCategories = useCallback(async () => {
    const { data } = await supabase.from('exam_categories').select('*').order('sort_order');
    setCategories((data as Category[]) || []);
  }, []);

  useEffect(() => {
    (async () => {
      const { data } = await supabase.auth.getSession();
      setSession(data.session);
      await Promise.all([loadMember(data.session), reloadSettings(), reloadCategories()]);
      setReady(true);
    })();
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => {
      setSession(s);
      loadMember(s);
    });
    return () => sub.subscription.unsubscribe();
  }, [loadMember, reloadSettings, reloadCategories]);

  const toast = useCallback((msg: string, kind: 'ok' | 'err' = 'ok') => {
    setToastMsg({ msg, kind });
    setTimeout(() => setToastMsg(null), 3200);
  }, []);

  const isAdmin = member?.role === 'admin';
  const hasPass = isAdmin || Boolean(member?.pass_until && new Date(member.pass_until) > new Date());

  return (
    <Ctx.Provider
      value={{
        ready, session, member, isAdmin, hasPass, settings, categories,
        reloadMember: () => loadMember(session), reloadSettings, reloadCategories, toast,
      }}
    >
      {children}
      {toastMsg && (
        <div className="fixed z-[100] left-1/2 -translate-x-1/2 bottom-24 md:bottom-8 px-4 w-full max-w-sm">
          <div className={`rounded-xl px-4 py-3 text-sm font-semibold text-white shadow-lift ${toastMsg.kind === 'ok' ? 'bg-ink-900' : 'bg-rose-600'}`}>
            {toastMsg.msg}
          </div>
        </div>
      )}
    </Ctx.Provider>
  );
}
