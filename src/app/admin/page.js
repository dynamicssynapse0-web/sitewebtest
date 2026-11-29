import Link from 'next/link';
import { redirect } from 'next/navigation';
import AdminDashboard from '@/components/admin/AdminDashboard';
import LogoutButton from '@/components/admin/LogoutButton';
import { getAdminContext } from '@/lib/supabase/admin';
import { resolveArticlesTable } from '@/lib/supabase/content';
import { resolveTable } from '@/lib/supabase/tables';
import { getServerSupabase } from '@/lib/supabase/server';
import { safeText, toPlainJson, toPlainRows } from '@/lib/supabase/serialization';
import { hasValidTitle } from '@/lib/supabase/records';
import { isCategorySportRow } from '@/lib/categoriesSport';
import { getAdClickCounts } from '@/lib/ads';
import { LIVE_TABLE } from '@/lib/livePhoto';
import { CONTACTS_TABLE } from '@/lib/contacts';

function isArticleOfType(type) {
  return (row) =>
    hasValidTitle(row) &&
    String(row.type ?? '')
      .trim()
      .toLocaleLowerCase('fr') === type;
}

const EMPTY_ITEMS = {
  event: [],
  international: [],
  images_sport: [],
  categories_sport: [],
  sportif: [],
  live_image: [],
  moment_fort: [],
  portrait_exclusif: [],
  ads: [],
  adClicks: {},
  contacts: [],
};

async function fetchRows(supabase, table, filters = {}, order, validate) {
  if (!supabase) return [];

  try {
    let query = supabase.from(table).select('*');
    Object.entries(filters).forEach(([column, value]) => {
      query = query.eq(column, value);
    });
    if (order) query = query.order(order, { ascending: order === 'ordre' });

    const { data, error } = await query;
    if (error || !Array.isArray(data)) return [];

    const rows = toPlainRows(data);
    return typeof validate === 'function' ? rows.filter(validate) : rows;
  } catch {
    // Table ou colonne manquante : la rubrique s'affiche simplement vide.
    return [];
  }
}

async function fetchAllItems() {
  try {
    const supabase = await getServerSupabase();
    if (!supabase) return EMPTY_ITEMS;

    const [
      articlesTable,
      imagesSportTable,
      categoriesSportTable,
      sportifsTable,
      liveTable,
      vitrineTable,
      adsTable,
    ] = await Promise.all([
      resolveArticlesTable(supabase),
      resolveTable(supabase, 'images_sport'),
      resolveTable(supabase, 'categories_sport'),
      resolveTable(supabase, 'sportifs_semaine'),
      resolveTable(supabase, LIVE_TABLE),
      resolveTable(supabase, 'vitrine_items'),
      resolveTable(supabase, 'ads'),
    ]);

    const [
      events,
      internationals,
      imagesSport,
      categoriesSport,
      sportifs,
      livePhotos,
      moments,
      portraits,
      ads,
      adClicks,
      contacts,
    ] = await Promise.all([
        fetchRows(
          supabase,
          articlesTable,
          { type: 'event' },
          'date',
          isArticleOfType('event')
        ),
        fetchRows(
          supabase,
          articlesTable,
          { type: 'international' },
          'date',
          isArticleOfType('international')
        ),
        fetchRows(supabase, imagesSportTable, {}, 'ordre', hasValidTitle),
        fetchRows(
          supabase,
          categoriesSportTable,
          {},
          'ordre',
          isCategorySportRow
        ),
        fetchRows(supabase, sportifsTable, {}, 'created_at'),
        fetchRows(supabase, liveTable, {}, 'created_at'),
        fetchRows(supabase, vitrineTable, { section: 'moment_fort' }, 'ordre'),
        fetchRows(
          supabase,
          vitrineTable,
          { section: 'portrait_exclusif' },
          'ordre'
        ),
        fetchRows(supabase, adsTable, {}, 'ordre'),
        getAdClickCounts(),
        fetchRows(supabase, CONTACTS_TABLE, { lu: false }, 'created_at'),
      ]);

    return {
      event: events,
      international: internationals,
      images_sport: imagesSport,
      categories_sport: categoriesSport,
      sportif: sportifs,
      live_image: livePhotos,
      moment_fort: moments,
      portrait_exclusif: portraits,
      ads,
      adClicks,
      contacts,
    };
  } catch {
    return EMPTY_ITEMS;
  }
}

export default async function AdminPage() {
  const context = await getAdminContext();

  if (!context.configured) {
    return (
      <main className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-7 text-sm leading-7 text-red-800">
          <h1 className="mb-3 text-2xl font-extrabold">Configuration requise</h1>
          <p>
            Renseignez <code>NEXT_PUBLIC_SUPABASE_URL</code> et{' '}
            <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY</code> dans{' '}
            <code>.env.local</code>, puis redémarrez le serveur.
          </p>
          <Link
            href="/"
            className="mt-5 inline-block font-bold text-blue-900 underline"
          >
            ← Retour au site
          </Link>
        </div>
      </main>
    );
  }

  if (!context.authenticated) {
    redirect('/admin/login?next=/admin');
  }

  if (!context.authorized) {
    return (
      <main className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-red-200 bg-white p-7 shadow-lg">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">
            Accès refusé
          </p>
          <h1 className="mt-2 text-2xl font-extrabold text-blue-950">
            Compte non autorisé
          </h1>
          <p className="mt-4 text-sm leading-7 text-gray-600">
            Votre profil doit avoir <strong>role = admin</strong> et{' '}
            <strong>statut = actif</strong> dans Supabase. Rôle détecté :{' '}
            <strong>{context.role || 'non défini'}</strong> · Statut détecté :{' '}
            <strong>{context.statut || 'non défini'}</strong>.
          </p>
          <div className="mt-7">
            <LogoutButton className="border-blue-950 bg-blue-950 hover:bg-red-600" />
          </div>
        </div>
      </main>
    );
  }

  // Les rubriques de /admin affichent exactement ce qui est publié dans Supabase.
  const initial = toPlainJson(await fetchAllItems());

  return (
    <AdminDashboard
      email={safeText(context.user?.email)}
      initial={initial}
      unreadMessages={(initial.contacts || []).length}
    />
  );
}
