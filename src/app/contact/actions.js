'use server';

import { CONTACTS_TABLE, isContactSource } from '@/lib/contacts';
import { getPublicSupabase } from '@/lib/supabase/publicClient';
import { errorText } from '@/lib/supabase/serialization';

function text(value, max) {
  return String(value ?? '')
    .trim()
    .slice(0, max);
}

// Enregistre un message dans Supabase plutôt que dans un service tiers :
// aucune dépendance à une boîte Formspree configurée ailleurs.
export async function submitContactMessage(input) {
  try {
    // Piège à robots : champ hidden, invisible pour une personne réelle.
    if (text(input?.gotcha, 200)) return { ok: true, id: null };

    const source = isContactSource(input?.source) ? input.source : 'contact';
    const nom = text(input?.nom, 120);
    const email = text(input?.email, 200);
    const message = text(input?.message, 5000);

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
      societe: text(input?.societe, 120),
      telephone: text(input?.telephone, 60),
      type_de_campagne: text(input?.type_de_campagne, 120),
      budget_indicatif: text(input?.budget_indicatif, 120),
      lu: false,
    });

    if (error) {
      return {
        ok: false,
        error:
          'L’envoi a échoué. Réessayez ou écrivez à bilderfassung@gmail.com.',
      };
    }

    return { ok: true };
  } catch (error) {
    return { ok: false, error: errorText(error) };
  }
}
