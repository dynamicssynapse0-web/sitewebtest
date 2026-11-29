import Link from 'next/link';
import { redirect } from 'next/navigation';
import LogoutButton from '@/components/admin/LogoutButton';
import MessagesList from '@/components/admin/MessagesList';
import { CONTACTS_TABLE, mapContact } from '@/lib/contacts';
import { getAdminContext } from '@/lib/supabase/admin';
import { getServerSupabase } from '@/lib/supabase/server';
import { safeText, toPlainRows } from '@/lib/supabase/serialization';

export const dynamic = 'force-dynamic';

async function fetchMessages() {
  try {
    const supabase = await getServerSupabase();
    if (!supabase) return [];

    const { data, error } = await supabase
      .from(CONTACTS_TABLE)
      .select('*')
      .order('created_at', { ascending: false })
      .limit(100);

    if (error || !Array.isArray(data)) return [];
    return toPlainRows(data).map(mapContact);
  } catch {
    // Table pas encore créée : la boîte de réception est simplement vide.
    return [];
  }
}

export default async function AdminMessagesPage() {
  const context = await getAdminContext();

  if (!context.configured) {
    return (
      <main className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-red-200 bg-red-50 p-7 text-sm leading-7 text-red-800">
          <h1 className="mb-3 text-2xl font-extrabold">Configuration requise</h1>
          <p>Renseignez les variables Supabase dans <code>.env.local</code>, puis redémarrez le serveur.</p>
          <Link href="/" className="mt-5 inline-block font-bold text-blue-900 underline">
            ← Retour au site
          </Link>
        </div>
      </main>
    );
  }

  if (!context.authenticated) {
    redirect('/admin/login?next=/admin/messages');
  }

  if (!context.authorized) {
    return (
      <main className="mx-auto max-w-xl px-4 py-14">
        <div className="rounded-3xl border border-red-200 bg-white p-7 shadow-lg">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-red-600">Accès refusé</p>
          <h1 className="mt-2 text-2xl font-extrabold text-blue-950">Compte non autorisé</h1>
          <p className="mt-4 text-sm leading-7 text-gray-600">
            Un rôle admin actif est requis pour lire les messages.
          </p>
          <div className="mt-7">
            <LogoutButton className="border-blue-950 bg-blue-950 hover:bg-red-600" />
          </div>
        </div>
      </main>
    );
  }

  const messages = await fetchMessages();

  return (
    <main className="min-h-screen bg-gray-50 pb-16">
      <header className="bg-blue-950 px-4 py-7 text-white">
        <div className="mx-auto flex max-w-5xl flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-bold uppercase tracking-[0.22em] text-red-400">
              Bilderfassung · Espace privé
            </p>
            <h1 className="mt-2 text-3xl font-extrabold tracking-tight">Messages reçus</h1>
            {safeText(context.user?.email) ? (
              <p className="mt-1 text-sm text-blue-100/70">{safeText(context.user?.email)}</p>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/admin"
              className="rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition hover:border-red-400 hover:bg-red-600"
            >
              ← Administration
            </Link>
            <Link
              href="/"
              className="rounded-full border border-white/30 bg-white/10 px-5 py-2.5 text-sm font-bold text-white transition hover:border-red-400 hover:bg-red-600"
            >
              Voir le site
            </Link>
            <LogoutButton />
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-5xl px-4 pt-8">
        <MessagesList initial={messages} />
      </div>
    </main>
  );
}
