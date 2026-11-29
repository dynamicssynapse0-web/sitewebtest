'use client';

import { useState } from 'react';
import { submitContactMessage } from './actions';

export default function ContactForm() {
  const [statut, setStatut] = useState('pret');
  const [erreur, setErreur] = useState('');

  async function handleSubmit(event) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = new FormData(form);

    setStatut('envoi');
    setErreur('');

    try {
      const result = await submitContactMessage({
        source: 'contact',
        nom: data.get('nom'),
        email: data.get('email'),
        message: data.get('message'),
        gotcha: data.get('_gotcha'),
      });

      if (!result.ok) {
        setErreur(result.error || 'L’envoi a échoué.');
        setStatut('erreur');
        return;
      }

      form.reset();
      setStatut('envoye');
    } catch {
      setErreur('L’envoi a échoué. Réessayez ou écrivez à bilderfassung@gmail.com.');
      setStatut('erreur');
    }
  }

  return (
    <section
      aria-labelledby="contact-form-title"
      className="bg-white p-8 rounded-2xl shadow-xl border border-gray-100"
    >
      <h2 id="contact-form-title" className="text-2xl font-bold text-blue-900 mb-6">
        Envoyer un message
      </h2>

      {statut === 'envoye' ? (
        <div
          role="status"
          className="mb-6 rounded-xl border border-green-200 bg-green-50 p-4 text-sm font-semibold text-green-800"
        >
          Merci ! Votre message a bien été enregistré. Je vous répondrai dès que possible.
          <button
            type="button"
            onClick={() => setStatut('pret')}
            className="mt-2 block text-xs font-bold text-green-900 underline"
          >
            Envoyer un autre message
          </button>
        </div>
      ) : null}

      <form onSubmit={handleSubmit} autoComplete="off" className="flex flex-col gap-4">
        <input
          type="text"
          name="_gotcha"
          tabIndex={-1}
          autoComplete="off"
          hidden
          aria-hidden="true"
        />

        <div>
          <label htmlFor="contact-nom" className="mb-1 block text-sm font-semibold text-gray-800">
            Votre nom
          </label>
          <input
            id="contact-nom"
            type="text"
            name="nom"
            autoComplete="name"
            placeholder="Votre nom"
            required
            aria-describedby="contact-statut"
            className="w-full border border-gray-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="contact-email" className="mb-1 block text-sm font-semibold text-gray-800">
            Votre email
          </label>
          <input
            id="contact-email"
            type="email"
            name="email"
            autoComplete="email"
            placeholder="vous@exemple.com"
            required
            aria-describedby="contact-statut"
            className="w-full border border-gray-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div>
          <label htmlFor="contact-message" className="mb-1 block text-sm font-semibold text-gray-800">
            Votre message
          </label>
          <textarea
            id="contact-message"
            name="message"
            placeholder="Parlez-moi de votre projet…"
            rows={5}
            required
            minLength={10}
            aria-describedby="contact-statut"
            className="w-full border border-gray-300 p-3 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <button
          type="submit"
          disabled={statut === 'envoi'}
          className="bg-red-600 hover:bg-red-700 disabled:bg-red-400 text-white font-bold py-3 rounded-lg transition shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-600"
        >
          {statut === 'envoi' ? 'Envoi en cours…' : 'Envoyer le message'}
        </button>

        <p
          id="contact-statut"
          role="status"
          aria-live="polite"
          className={`min-h-5 text-sm ${statut === 'erreur' ? 'text-red-700' : 'text-green-700'}`}
        >
          {statut === 'erreur'
            ? erreur
            : statut === 'envoi'
              ? 'Envoi de votre message en cours…'
              : 'Votre message est prêt à être envoyé.'}
        </p>
        <p className="text-xs text-gray-500">
          En cas de problème, écrivez directement à bilderfassung@gmail.com ou contactez-moi sur WhatsApp.
        </p>
      </form>
    </section>
  );
}
