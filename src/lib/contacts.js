// Boîte de réception locale des demandes de contact et de devis publicitaires.
// Remplace Formspree : les messages sont enregistrés dans Supabase puis lus
// depuis /admin/messages.

export const CONTACTS_TABLE = 'contacts_bilderfassung';

export const CONTACT_SOURCES = ['contact', 'annonceur'];

export function isContactSource(value) {
  return CONTACT_SOURCES.includes(String(value ?? ''));
}

export function contactSourceLabel(source) {
  return source === 'annonceur' ? 'Demande publicitaire' : 'Message de contact';
}

export function mapContact(row) {
  return {
    id: String(row?.id ?? ''),
    createdAt: String(row?.created_at ?? ''),
    source: String(row?.source ?? 'contact'),
    nom: String(row?.nom ?? ''),
    societe: String(row?.societe ?? ''),
    email: String(row?.email ?? ''),
    telephone: String(row?.telephone ?? ''),
    typeDeCampagne: String(row?.type_de_campagne ?? ''),
    budgetIndicatif: String(row?.budget_indicatif ?? ''),
    message: String(row?.message ?? ''),
    lu: row?.lu === true,
  };
}

export function formatContactDate(value) {
  if (!value) return 'Date inconnue';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'Date inconnue';
  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'long',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}
