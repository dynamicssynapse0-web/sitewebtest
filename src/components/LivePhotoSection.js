'use client';

import { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import Lightbox from 'yet-another-react-lightbox';
import Counter from 'yet-another-react-lightbox/plugins/counter';
import 'yet-another-react-lightbox/styles.css';
import 'yet-another-react-lightbox/plugins/counter.css';
import WhatsAppPhotoButton from './WhatsAppPhotoButton';
import { getBrowserSupabase } from '@/lib/supabase/client';
import { LIVE_TABLE } from '@/lib/livePhoto';

function normalizePhotos(images = [], fallback = 'Live Photo') {
  const list = Array.isArray(images) ? images : [];
  return list
    .map((image, position) => {
      const value = typeof image === 'string' ? { src: image } : image || {};
      return {
        src: value.src || value.url || value.path || '',
        alt: value.alt || `${fallback} — photo ${position + 1}`,
        legend: value.legend || value.title || fallback,
        credit: value.credit || 'Aubin Simo',
      };
    })
    .filter((photo) => photo.src);
}

function formatDate(value) {
  if (!value) return '';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '';
  return new Intl.DateTimeFormat('fr-FR', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

function tileClass(position, count) {
  const base =
    'group relative shrink-0 snap-center overflow-hidden rounded-2xl border border-white/10 bg-slate-900 text-left shadow-xl transition-all duration-500 hover:-translate-y-1 hover:border-red-500/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 w-[82%] sm:w-auto';
  if (count === 1) return `${base} aspect-[16/10] sm:col-span-4`;
  if (count === 2) return `${base} aspect-[4/3] sm:col-span-2`;

  const featured =
    position === 0
      ? 'aspect-[4/5] sm:col-span-2 sm:row-span-2 lg:aspect-auto lg:min-h-[420px]'
      : count === 4 && position === count - 1
        ? 'aspect-[4/3] sm:col-span-2'
        : 'aspect-[4/3]';
  return `${base} ${featured}`;
}

export default function LivePhotoSection({ live }) {
  const router = useRouter();
  const [index, setIndex] = useState(-1);
  const [fresh, setFresh] = useState(false);

  const currentPhotos = useMemo(
    () => normalizePhotos(live?.current?.images),
    [live]
  );

  // Chaque direct archivé garde son décalage dans le lightbox commun.
  const archiveGroups = useMemo(() => {
    const groups = (live?.archive || []).map((drop) => ({
      ...drop,
      photos: normalizePhotos(drop.images, 'Direct précédent'),
    }));
    return groups.map((group, position) => ({
      ...group,
      offset: groups
        .slice(0, position)
        .reduce((total, previous) => total + previous.photos.length, 0),
    }));
  }, [live]);

  const archivePhotos = useMemo(
    () => archiveGroups.flatMap((group) => group.photos),
    [archiveGroups]
  );

  const allPhotos = useMemo(
    () => [...currentPhotos, ...archivePhotos],
    [currentPhotos, archivePhotos]
  );

  // Le serveur a déjà écarté les directs expirés. Le timer ne sert qu'à
  // déclencher le rafraîchissement au moment exact de l'expiration.
  useEffect(() => {
    const raw = live?.current?.expiresAt;
    if (!raw) return undefined;

    const remaining = Date.parse(raw) - Date.now();
    // setTimeout dépasse 24 jours : on ignore les directs permanents / très longs.
    if (!Number.isFinite(remaining) || remaining <= 0 || remaining > 2147483000) {
      return undefined;
    }

    const timer = window.setTimeout(() => router.refresh(), remaining + 1000);
    return () => window.clearTimeout(timer);
  }, [live, router]);

  // Le vrai direct : dès qu'une ligne change, on rafraîchit le payload RSC de
  // la page. L'ISR 60 s de l'accueil reste le repli si Realtime est désactivé.
  useEffect(() => {
    const supabase = getBrowserSupabase();
    if (!supabase) return undefined;

    const channel = supabase
      .channel('live-photo-stream')
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: LIVE_TABLE },
        () => {
          setFresh(true);
          router.refresh();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [router]);

  useEffect(() => {
    if (!fresh) return undefined;
    const timer = window.setTimeout(() => setFresh(false), 4000);
    return () => window.clearTimeout(timer);
  }, [fresh]);

  // Une photo supprimée entre deux rafraîchissements ne doit pas laisser le
  // lightbox ouvert sur un index devenu invalide.
  if (index >= allPhotos.length) setIndex(-1);

  const slides = allPhotos.map((photo) => ({
    src: photo.src,
    alt: photo.alt,
    title: photo.legend,
    description: `${photo.credit} · Live Photo`,
  }));

  const currentLabel = live?.current
    ? Number(live.current.displayMinutes) === 0
      ? 'permanent'
      : `expire ${formatDate(live.current.expiresAt)}`
    : 'direct terminé';

  return (
    <section
      id="live-photo"
      className="relative overflow-hidden bg-blue-950 px-4 py-16 sm:px-6"
    >
      <div
        aria-hidden="true"
        className="absolute -left-24 -top-24 h-72 w-72 rounded-full bg-red-600/20 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-32 right-0 h-80 w-80 rounded-full bg-blue-500/10 blur-3xl"
      />

      <div className="relative mx-auto max-w-7xl">
        <header className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.25em] text-red-400">
              <span className="live-dot h-2.5 w-2.5 rounded-full bg-red-500 shadow-[0_0_14px_rgba(239,68,68,0.9)]" />
              En direct
            </p>
            <h2 className="mt-3 text-3xl font-extrabold text-white sm:text-4xl">
              Live Photo
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-6 text-blue-100/70">
              Les dernières images d’Aubin Simo, publiées en direct du terrain.
            </p>
          </div>
          <div
            aria-live="polite"
            className="rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-blue-100"
          >
            {currentPhotos.length} photo{currentPhotos.length > 1 ? 's' : ''} ·{' '}
            {currentLabel}
            {archiveGroups.length > 0
              ? ` · ${archiveGroups.length} direct${archiveGroups.length > 1 ? 's' : ''} précédent${archiveGroups.length > 1 ? 's' : ''}`
              : ''}
          </div>
        </header>

        {fresh ? (
          <p
            role="status"
            className="mb-5 rounded-full border border-green-400/30 bg-green-500/10 px-4 py-2 text-xs font-bold text-green-200"
          >
            Nouvelles photos publiées — le direct est à jour.
          </p>
        ) : null}

        {currentPhotos.length === 0 ? (
          <div className="rounded-3xl border border-white/10 bg-white/5 px-6 py-12 text-center">
            <p className="text-lg font-bold text-white">
              Le direct du moment est terminé.
            </p>
            <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-blue-100/70">
              {archiveGroups.length > 0
                ? 'Retrouvez les directs précédents juste en dessous. Le prochain arrive bientôt.'
                : 'Les prochaines photos arrivent bientôt. En attendant, contactez Aubin Simo pour commander vos images.'}
            </p>
            {archiveGroups.length === 0 ? (
              <WhatsAppPhotoButton
                message="Bonjour Aubin Simo, je souhaite être informé des prochaines photos du Live Photo."
                label="Contacter sur WhatsApp · 676 97 88 78"
                className="mt-6 inline-flex rounded-full bg-green-500 px-6 py-3 text-sm font-bold text-white transition hover:bg-green-600"
              />
            ) : null}
          </div>
        ) : (
          <>
            <div className="flex snap-x snap-mandatory gap-4 overflow-x-auto pb-3 sm:grid sm:grid-cols-2 sm:overflow-visible lg:grid-cols-4">
              {currentPhotos.map((photo, position) => (
                <button
                  key={`${photo.src}-${position}`}
                  type="button"
                  data-image-protect
                  onClick={() => setIndex(position)}
                  aria-label={`Ouvrir la photo ${position + 1} sur ${currentPhotos.length} : ${photo.legend}`}
                  className={tileClass(position, currentPhotos.length)}
                >
                  <Image
                    src={photo.src}
                    alt={photo.alt}
                    fill
                    priority={position < 2}
                    sizes="(max-width: 640px) 82vw, (max-width: 1024px) 50vw, 50vw"
                    className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.06]"
                  />
                  <span className="absolute inset-0 bg-gradient-to-t from-blue-950/90 via-blue-950/10 to-transparent opacity-80 transition-opacity duration-300 group-hover:opacity-100" />
                  <span className="live-shimmer pointer-events-none absolute inset-0 bg-gradient-to-r from-transparent via-white/15 to-transparent opacity-0 transition-opacity duration-500 group-hover:opacity-100" />
                  <span className="absolute left-3 top-3 rounded-full bg-blue-950/80 px-2.5 py-1 text-[11px] font-bold text-white">
                    0{position + 1}
                  </span>
                  <span className="absolute bottom-3 left-3 right-3 translate-y-1 text-left opacity-0 transition-all duration-300 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
                    <span className="block text-sm font-bold text-white drop-shadow">
                      {photo.legend}
                    </span>
                    <span className="mt-1 block text-[11px] font-medium text-blue-100/90">
                      {photo.credit} · Live Photo
                    </span>
                  </span>
                </button>
              ))}
            </div>
            <p className="mt-3 text-xs text-blue-200/60">
              Cliquez sur une photo pour l’agrandir. Glissez sur mobile pour
              parcourir le direct.
            </p>
          </>
        )}

        {archiveGroups.length > 0 ? (
          <div className="mt-12 border-t border-white/10 pt-8">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h3 className="text-lg font-bold text-white">Derniers directs</h3>
                <p className="mt-1 text-xs leading-5 text-blue-200/60">
                  Les publications précédentes restent disponibles après
                  expiration.
                </p>
              </div>
              <span className="text-xs font-semibold text-blue-200/60">
                {archiveGroups.length} direct
                {archiveGroups.length > 1 ? 's' : ''}
              </span>
            </div>

            <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {archiveGroups.map((group) => {
                const label = formatDate(group.createdAt) || 'Direct précédent';
                const wideFirst =
                  group.photos.length === 1 || group.photos.length === 3;

                return (
                  <article
                    key={group.id || group.createdAt}
                    className="flex flex-col gap-2 rounded-2xl border border-white/10 bg-white/5 p-3 transition hover:border-red-500/50"
                  >
                    <p className="text-xs font-semibold text-blue-200/70">
                      {label} · {group.photos.length} photo
                      {group.photos.length > 1 ? 's' : ''}
                    </p>
                    <div className="grid grid-cols-2 gap-1.5">
                      {group.photos.map((photo, position) => (
                        <button
                          key={`${group.id}-${photo.src}-${position}`}
                          type="button"
                          data-image-protect
                          onClick={() =>
                            setIndex(
                              currentPhotos.length + group.offset + position
                            )
                          }
                          aria-label={`Ouvrir la photo ${position + 1} du direct du ${label}`}
                          className={`group relative aspect-[4/3] overflow-hidden rounded-lg border border-white/10 bg-slate-900 transition hover:border-red-500/60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400 ${
                            wideFirst && position === 0 ? 'col-span-2' : ''
                          }`}
                        >
                          <Image
                            src={photo.src}
                            alt={photo.alt}
                            fill
                            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 24vw"
                            className="object-cover transition-transform duration-500 group-hover:scale-105"
                          />
                          <span className="absolute inset-0 bg-gradient-to-t from-blue-950/70 to-transparent" />
                          <span className="absolute bottom-1 left-2 text-[10px] font-bold text-white">
                            {String(position + 1).padStart(2, '0')}
                          </span>
                        </button>
                      ))}
                    </div>
                  </article>
                );
              })}
            </div>
          </div>
        ) : null}
      </div>

      <Lightbox
        open={index >= 0}
        index={index}
        close={() => setIndex(-1)}
        slides={slides}
        plugins={[Counter]}
        labels={{
          Previous: 'Précédent',
          Next: 'Suivant',
          Close: 'Fermer',
          Lightbox: 'Live Photo — Bilderfassung',
        }}
        counter={{
          container: {
            style: {
              top: 20,
              right: 20,
              borderRadius: 999,
              padding: '8px 14px',
              background: 'rgba(4, 20, 50, 0.85)',
              fontSize: 13,
              fontWeight: 700,
            },
          },
        }}
        render={{
          buttonPrev: allPhotos.length > 1 ? undefined : () => null,
          buttonNext: allPhotos.length > 1 ? undefined : () => null,
        }}
      />

      {index >= 0 && allPhotos[index] ? (
        <WhatsAppPhotoButton
          message={`Bonjour Aubin Simo, je souhaite commander cette photo du Live Photo : ${allPhotos[index].legend}.`}
          imageUrl={allPhotos[index].src}
          label="Commander cette photo sur WhatsApp"
          className="fixed bottom-20 right-4 z-[10001] rounded-full bg-green-500 px-5 py-2.5 text-sm font-bold text-white shadow-xl transition hover:bg-green-600 sm:bottom-5 sm:right-5"
        />
      ) : null}
    </section>
  );
}
