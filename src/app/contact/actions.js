'use server';

import { headers } from 'next/headers';
import { CONTACTS_TABLE, isContactSource } from '@/lib/contacts';
import { getPublicSupabase } from '@/lib/supabase/publicClient';
import { errorText } from '@/lib/supabase/serialization';

// Endpoint Formspree : surchargeable via FORMSPREE_ENDPOINT dans .env.local.
const FORMSPREE_ENDPOINT = String(
  process.env.FORMSPREE_ENDPOINT || 'https://formspree.io/f/mwlodewv'
).trim();

function text(value, max) {
  return String(value ?? '')
    .trim()
    .slice(0, max);
}

// Notification email parallèle : Supabase reste la source de vérité, Formspree
// sert uniquement à faire arriver une copie dans la boîte mail.
async function notifyByEmail(fields) {
  if (!FORMSPREE_ENDPOINT) return false;

  try {
    const requestHeaders = await headers();
    const host = requestHeaders.get('host') || '';
    const protocol = requestHeaders.get('x-forwarded-proto') || 'https';
    const origin = host ? `${protocol}://${host}` : '';

    const body = new URLSearchParams({
      _subject:
        fields.source === 'annonceur'
          ? 'Demande publicitaire - Bilderfassung'
          : 'Nouveau message - Bilderfassung',
      source: fields.source,
      nom: fields.nom,
      societe: fields.societe,
      email: fields.email,
      telephone: fields.telephone,
      type_de_campagne: fields.type_de_campagne,
      budget_indicatif: fields.budget_indicatif,
      message: fields.message,
    });

    const response = await fetch(FORMSPREE_ENDPOINT, {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/x-www-form-urlencoded;charset=UTF-8',
        ...(origin ? { Origin: origin, Referer: `${origin}/` } : {}),
      },
      body,
      cache: 'no-store',
      signal: AbortSignal.timeout(8000),
    });

    return response.ok;
  } catch {
    // Une panne du service email ne doit jamais empêcher l'enregistrement.
    return false;
  }
}

export async function submitContactMessage(input) {
  try {
    // Piège à robots : champ hidden, invisible pour une personne réelle.
    if (text(input?.gotcha, 200)) return { ok: true, id: null };

    const source = isContactSource(input?.source) ? input.source : 'contact';
    const nom = text(input?.nom, 120);
    const email = text(input?.email, 200);
    const message = text(input?.message, 5000);
    const societe = text(input?.societe, 120);
    const telephone = text(input?.telephone, 60);
    const typeDeCampagne = text(input?.type_de_campagne, 120);
    const budgetIndicatif = text(input?.budget_indicatif, 120);

    if (nom.length < 2) {
      return { ok: false, error: 'Indiquez votre nom.' };
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return { ok: false, error: 'Indiquez une adresse email valide.' };
    }
    if (message.length < 10) {
      return { ok: false, error: 'Votre message doit contenir au moins 10 caractères.' };
    }

    const supabase = getPublicSupabase();
    if (!supabase) {
      return {
        ok: false,
        error:
          'Le formulaire est momentanément indisponible. Écrivez à bilderfassung@gmail.com ou utilisez WhatsApp.',
      };
    }

    const { error } = await supabase.from(CONTACTS_TABLE).insert({
      source,
      nom,
      email,
      message,
      societe,
      telephone,
      type_de_campagne: typeDeCampagne,
      budget_indicatif: budgetIndicatif,
      lu: false,
    });

    if (error) {
      return {
        ok: false,
        error:
          'L’envoi a échoué. Réessayez ou écrivez à bilderfassung@gmail.com.',
      };
    }

    const emailSent = await notifyByEmail({
      source,
      nom,
      email,
      message,
      societe,
      telephone,
      type_de_campagne: typeDeCampagne,
      budget_indicatif: budgetIndicatif,
    });

    return { ok: true, emailSent };
  } catch (error) {
    return { ok: false, error: errorText(error) };
  }
}
