'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { isSupabaseConfigured } from '@/lib/supabase/config';
import { getBrowserSupabase } from '@/lib/supabase/client';

const SITE_CHANNEL = 'visiteurs-site';
const PAGE_CHANNEL_PREFIX = 'visiteurs-page:';

// Un identifiant par onglet : deux onglets ouverts comptent deux visiteurs,
// mais un même onglet ne double pas le compte lors d'un rafraîchissement.
let visitorId;

function getVisitorId() {
  if (!visitorId) {
    visitorId =
      globalThis.crypto?.randomUUID?.() ||
      `visiteur-${Date.now()}-${Math.floor(Math.random() * 1e9)}`;
  }
  return visitorId;
}

function safely(callback) {
  try {
    const result = callback();
    if (result && typeof result.catch === 'function') result.catch(() => {});
  } catch {
    // Le compteur reste purement indicatif et ne doit jamais casser la page.
  }
}

function countPresences(channel) {
  const state = channel.presenceState();
  return Object.values(state).reduce(
    (total, entries) => total + entries.length,
    0,
  );
}

function usePresenceCount(topic, enabled) {
  const activeTopic = enabled ? topic : null;
  const [snapshot, setSnapshot] = useState({
    topic: null,
    count: null,
    error: false,
  });

  // Tant que le canal courant n'a pas répondu, on affiche un état d'attente.
  const current =
    snapshot.topic === activeTopic
      ? snapshot
      : { topic: activeTopic, count: null, error: false };

  useEffect(() => {
    if (!activeTopic) return undefined;

    const supabase = getBrowserSupabase();
    if (!supabase) return undefined;

    let active = true;
    const channel = supabase.channel(activeTopic, {
      config: { presence: { key: getVisitorId() } },
    });

    const refresh = () => {
      if (active) {
        setSnapshot({
          topic: activeTopic,
          count: countPresences(channel),
          error: false,
        });
      }
    };

    ['sync', 'join', 'leave'].forEach((event) => {
      channel.on('presence', { event }, refresh);
    });

    channel.subscribe((status) => {
      if (!active) return;
      if (status === 'SUBSCRIBED') {
        safely(() => channel.track({ en_ligne: true }));
      } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
        setSnapshot({ topic: activeTopic, count: null, error: true });
      }
    });

    const handlePageHide = () => {
      safely(() => channel.untrack());
    };
    window.addEventListener('pagehide', handlePageHide);

    return () => {
      active = false;
      window.removeEventListener('pagehide', handlePageHide);
      safely(() => channel.untrack());
      supabase.removeChannel(channel);
    };
  }, [activeTopic]);

  return { count: current.count, error: current.error };
}

export default function VisitorCounter() {
  const pathname = usePathname();
  const enabled = Boolean(pathname) && !pathname.startsWith('/admin');
  const pageTopic = enabled ? `${PAGE_CHANNEL_PREFIX}${pathname}` : null;
  const site = usePresenceCount(SITE_CHANNEL, enabled);
  const page = usePresenceCount(pageTopic, enabled);

  if (!isSupabaseConfigured || !enabled || site.error || page.error) {
    return null;
  }

  return (
    <div
      aria-label="Nombre de visiteurs en ligne"
      className="pointer-events-none fixed bottom-4 left-4 z-[9999] flex flex-wrap items-center gap-x-2 gap-y-0.5 rounded-full border border-white/15 bg-blue-950/90 px-3 py-2 text-[11px] font-semibold text-white shadow-lg backdrop-blur-sm sm:text-xs"
    >
      <span
        className="live-dot h-2 w-2 shrink-0 rounded-full bg-green-400"
        aria-hidden="true"
      />
      {site.count === null ? (
        <span>Visiteurs en ligne…</span>
      ) : (
        <span>
          <strong className="font-bold">{site.count}</strong> visiteur
          {site.count === 1 ? '' : 's'} en ligne
        </span>
      )}
      <span className="text-blue-300" aria-hidden="true">
        ·
      </span>
      {page.count === null ? (
        <span>connexion…</span>
      ) : (
        <span>
          <strong className="font-bold">{page.count}</strong> sur cette page
        </span>
      )}
    </div>
  );
}
