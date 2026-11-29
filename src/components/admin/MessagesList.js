'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  deleteContactMessage,
  markContactRead,
} from '@/app/admin/actions';
import {
  contactSourceLabel,
  formatContactDate,
} from '@/lib/contacts';

export default function MessagesList({ initial = [] }) {
  const router = useRouter();
  const [messages, setMessages] = useState(initial);
  const [busyId, setBusyId] = useState('');
  const [error, setError] = useState('');

  async function run(operation, id) {
    setBusyId(id);
    setError('');
    try {
      const result =
        operation === 'delete'
          ? await deleteContactMessage(id)
          : await markContactRead(id);
      if (!result.ok) {
        setError(result.error || 'Action impossible.');
        return;
      }
      setMessages((current) =>
        operation === 'delete'
          ? current.filter((message) => message.id !== id)
          : current.map((message) =>
              message.id === id ? { ...message, lu: true } : message
            )
      );
      router.refresh();
    } catch {
      setError('Une erreur est survenue. Réessayez.');
    } finally {
      setBusyId('');
    }
  }

  const nonLus = messages.filter((message) => !message.lu).length;

  return (
    <>
      {error ? (
        <p
          role="alert"
          className="mb-5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm font-semibold text-red-700"
        >
          {error}
        </p>
      ) : null}

      <div className="mb-6 flex items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-extrabold text-blue-950">
            {messages.length} message{messages.length > 1 ? 's' : ''}
          </h2>
          <p className="mt-1 text-sm text-gray-600">
            {nonLus > 0
              ? `${nonLus} message${nonLus > 1 ? 's' : ''} non lu${nonLus > 1 ? 's' : ''}.`
              : 'Tous les messages ont été lus.'}
          </p>
        </div>
      </div>

      {messages.length === 0 ? (
        <div className="rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm">
          <p className="text-sm text-gray-500">Aucun message reçu pour le moment.</p>
          <p className="mt-2 text-xs text-gray-400">
            Les formulaires de contact et de demande publicitaire apparaîtront ici.
          </p>
        </div>
      ) : (
        <ul className="space-y-4">
          {messages.map((message) => (
            <li
              key={message.id}
              className={`rounded-2xl border bg-white p-5 shadow-sm sm:p-6 ${
                message.lu ? 'border-gray-200' : 'border-red-300'
              }`}
            >
              <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    {!message.lu ? (
                      <span className="rounded-full bg-red-600 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                        Non lu
                      </span>
                    ) : null}
                    <span className="rounded-full bg-blue-950 px-2.5 py-1 text-[10px] font-bold uppercase tracking-widest text-white">
                      {contactSourceLabel(message.source)}
                    </span>
                  </div>
                  <h3 className="mt-2 text-lg font-extrabold text-blue-950">
                    {message.nom || 'Sans nom'}
                    {message.societe ? ` — ${message.societe}` : ''}
                  </h3>
                  <p className="text-xs text-gray-500">{formatContactDate(message.createdAt)}</p>
                </div>
                <div className="flex flex-wrap gap-2">
                  {!message.lu ? (
                    <button
                      type="button"
                      disabled={busyId === message.id}
                      onClick={() => run('read', message.id)}
                      className="rounded-full border border-blue-950 px-3 py-1.5 text-xs font-bold text-blue-950 transition hover:bg-blue-950 hover:text-white disabled:opacity-50"
                    >
                      Marquer comme lu
                    </button>
                  ) : null}
                  <button
                    type="button"
                    disabled={busyId === message.id}
                    onClick={() => run('delete', message.id)}
                    className="rounded-full border border-red-300 px-3 py-1.5 text-xs font-bold text-red-700 transition hover:bg-red-600 hover:text-white disabled:opacity-50"
                  >
                    Supprimer
                  </button>
                </div>
              </div>

              <dl className="mb-4 grid gap-2 text-sm text-gray-700 sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-bold uppercase tracking-wider text-gray-400">Email</dt>
                  <dd>
                    <a href={`mailto:${message.email}`} className="text-blue-800 underline">
                      {message.email}
                    </a>
                  </dd>
                </div>
                {message.telephone ? (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Téléphone
                    </dt>
                    <dd>
                      <a href={`tel:${message.telephone}`} className="text-blue-800 underline">
                        {message.telephone}
                      </a>
                    </dd>
                  </div>
                ) : null}
                {message.typeDeCampagne ? (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Campagne
                    </dt>
                    <dd>{message.typeDeCampagne}</dd>
                  </div>
                ) : null}
                {message.budgetIndicatif ? (
                  <div>
                    <dt className="text-xs font-bold uppercase tracking-wider text-gray-400">
                      Budget
                    </dt>
                    <dd>{message.budgetIndicatif}</dd>
                  </div>
                ) : null}
              </dl>

              <p className="whitespace-pre-wrap border-t border-gray-100 pt-4 text-sm leading-7 text-gray-800">
                {message.message}
              </p>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
