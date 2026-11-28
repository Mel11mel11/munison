import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { backend, BackendError, type InboxGift, type Mission, type NewsStory, type PublicSpark } from './db';
import { setDistrictGeometry, setLandkreisGeometry } from './geo/places';

interface AppState {
  ready: boolean;
  initError: string | null;
  userId: string;
  mode: 'local' | 'supabase';
  stories: NewsStory[];
  newsUpdated: string | null;
  newsError: string | null;
  missions: Mission[];
  completed: Set<string>;
  sparks: PublicSpark[];
  sparksError: string | null;
  inbox: InboxGift[];
  unread: number;
  online: boolean;
  refreshSparks(): Promise<void>;
  refreshInbox(): Promise<void>;
  refreshMissions(): Promise<void>;
  toast(msg: string, kind?: 'ok' | 'error'): void;
  toasts: { id: number; msg: string; kind: 'ok' | 'error' }[];
}

const Ctx = createContext<AppState | null>(null);

export function errorMessage(e: unknown): string {
  if (e instanceof BackendError) return e.message;
  if (e instanceof Error) return e.message;
  return 'Something went wrong. Please try again.';
}

export function AppProvider({ children }: { children: ReactNode }) {
  const [ready, setReady] = useState(false);
  const [initError, setInitError] = useState<string | null>(null);
  const [userId, setUserId] = useState('');
  const [stories, setStories] = useState<NewsStory[]>([]);
  const [newsUpdated, setNewsUpdated] = useState<string | null>(null);
  const [newsError, setNewsError] = useState<string | null>(null);
  const [missions, setMissions] = useState<Mission[]>([]);
  const [completed, setCompleted] = useState<Set<string>>(new Set());
  const [sparks, setSparks] = useState<PublicSpark[]>([]);
  const [sparksError, setSparksError] = useState<string | null>(null);
  const [inbox, setInbox] = useState<InboxGift[]>([]);
  const [online, setOnline] = useState(navigator.onLine);
  const [toasts, setToasts] = useState<AppState['toasts']>([]);
  const toastId = useRef(0);

  const toast = useCallback((msg: string, kind: 'ok' | 'error' = 'ok') => {
    const id = ++toastId.current;
    setToasts((t) => [...t, { id, msg, kind }]);
    setTimeout(() => setToasts((t) => t.filter((x) => x.id !== id)), 4200);
  }, []);

  const refreshSparks = useCallback(async () => {
    try {
      setSparks(await backend.listPublicSparks());
      setSparksError(null);
    } catch (e) {
      setSparksError(errorMessage(e));
    }
  }, []);
  const refreshInbox = useCallback(async () => {
    try {
      setInbox(await backend.inbox());
    } catch {
      /* inbox errors surface on the Happy Mail screen itself */
    }
  }, []);
  const refreshMissions = useCallback(async () => {
    const [m, c] = await Promise.all([backend.listMissions(), backend.myCompletedMissionIds()]);
    setMissions(m);
    setCompleted(new Set(c));
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch('/data/districts.geojson')
      .then((r) => r.json())
      .then((g) => setDistrictGeometry(g.features))
      .catch(() => {
        /* district lookup falls back to the user's own district choice */
      });
    fetch('/data/landkreise.geojson')
      .then((r) => r.json())
      .then((g) => setLandkreisGeometry(g.features))
      .catch(() => {
        /* Landkreis lookup falls back to the user's own choice */
      });
    (async () => {
      try {
        const { userId } = await backend.init();
        if (cancelled) return;
        setUserId(userId);
        await Promise.all([
          backend
            .listNews()
            .then((n) => {
              setStories(n.stories);
              setNewsUpdated(n.lastUpdated);
            })
            .catch((e) => setNewsError(errorMessage(e))),
          refreshMissions().catch(() => undefined),
          refreshSparks(),
          refreshInbox(),
        ]);
      } catch (e) {
        setInitError(errorMessage(e));
      } finally {
        if (!cancelled) setReady(true);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshInbox, refreshMissions, refreshSparks]);

  useEffect(() => {
    if (!ready || initError) return;
    return backend.subscribe((what) => {
      if (what === 'sparks') void refreshSparks();
      else void refreshInbox();
    });
  }, [ready, initError, refreshInbox, refreshSparks]);

  useEffect(() => {
    const on = () => setOnline(true);
    const off = () => setOnline(false);
    window.addEventListener('online', on);
    window.addEventListener('offline', off);
    return () => {
      window.removeEventListener('online', on);
      window.removeEventListener('offline', off);
    };
  }, []);

  const value = useMemo<AppState>(
    () => ({
      ready,
      initError,
      userId,
      mode: backend.mode,
      stories,
      newsUpdated,
      newsError,
      missions,
      completed,
      sparks,
      sparksError,
      inbox,
      unread: inbox.filter((g) => !g.readAt).length,
      online,
      refreshSparks,
      refreshInbox,
      refreshMissions,
      toast,
      toasts,
    }),
    [ready, initError, userId, stories, newsUpdated, newsError, missions, completed, sparks, sparksError, inbox, online, refreshSparks, refreshInbox, refreshMissions, toast, toasts],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useApp(): AppState {
  const v = useContext(Ctx);
  if (!v) throw new Error('useApp outside AppProvider');
  return v;
}
