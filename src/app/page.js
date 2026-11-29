import AdSlot from '@/components/AdSlot';
import Hero from '@/components/Hero';
import EventCard from '@/components/EventCard';
import ExclusivePortraits from '@/components/ExclusivePortraits';
import MomentFortSection from '@/components/MomentFortSection';
import ImagesSportSection from '@/components/ImagesSportSection';
import SportifsDeLaSemaine from '@/components/SportifsDeLaSemaine';
import LivePhotoSection from '@/components/LivePhotoSection';
import { getAllAds } from '@/lib/ads';
import { getAllEvents } from '@/lib/events';
import { getLivePhotos } from '@/lib/livePhoto';
import { getImagesSportDisciplines } from '@/lib/imagesSport';
import { getAllInternationalCompetitions, formatCompetitionDate } from '@/lib/internationalCompetitions';
import { getAllSportifs } from '@/lib/sportifsSemaine';
import { getMomentsForts, getPortraitsExclusifs } from '@/lib/vitrine';
import { DEFAULT_OG_IMAGE } from '@/lib/seo';
import Link from 'next/link';
import Image from 'next/image';

export const revalidate = 60;

export default async function Home() {
  const [
    evenements,
    competitionsInternationales,
    sportifs,
    momentsForts,
    portraitsExclusifs,
    imagesSport,
    livePhoto,
    toutesLesPubs,
  ] = await Promise.all([
    getAllEvents(),
    getAllInternationalCompetitions(),
    getAllSportifs(),
    getMomentsForts(),
    getPortraitsExclusifs(),
    getImagesSportDisciplines(),
    getLivePhotos(),
    getAllAds(),
  ]);

  // L'accueil affiche toutes les campagnes en ligne, même celles marquées
  // « fiche événement » ou « fiche compétition » dans l'admin.
  const adsAccueil = toutesLesPubs.filter((ad) => ad.placement === 'accueil');
  const adsCarte = toutesLesPubs.filter((ad) => ad.placement !== 'accueil');

  return (
    <main className="min-h-screen bg-gray-50">
      <Hero />

      <LivePhotoSection live={livePhoto} />

      {adsAccueil.length > 0 ? (
        <div className="bg-gray-50 px-4 pt-8 sm:px-6">
          <div className="mx-auto max-w-7xl space-y-3">
            {adsAccueil.map((ad) => (
              <AdSlot key={ad.id} ad={ad} variant="banniere" />
            ))}
          </div>
        </div>
      ) : null}
      
      <div id="evenements" className="max-w-7xl mx-auto px-4 py-16">
        
        {/* 1. SECTION : CHIFFRES CLÉS (Pour rassurer) */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-6 mb-20 text-center">
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-4xl font-extrabold text-blue-900 mb-1">50+</p>
            <p className="text-gray-600 text-sm font-medium">Événements couverts</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-4xl font-extrabold text-red-600 mb-1">10K+</p>
            <p className="text-gray-600 text-sm font-medium">Photos capturées</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-4xl font-extrabold text-blue-900 mb-1">5</p>
            <p className="text-gray-600 text-sm font-medium">Sports différents</p>
          </div>
          <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100">
            <p className="text-4xl font-extrabold text-red-600 mb-1">100%</p>
            <p className="text-gray-600 text-sm font-medium">Passion & Qualité</p>
          </div>
        </div>

        {/* COMPÉTITIONS INTERNATIONALES */}
        {competitionsInternationales.length > 0 ? (
          <section id="competitions-internationales" className="mb-20 overflow-hidden rounded-3xl bg-blue-950 p-6 text-white shadow-xl sm:p-8 lg:p-10">
            <div className="mb-8 flex flex-col gap-4 border-b border-white/15 pb-6 md:flex-row md:items-end md:justify-between">
              <div>
                <p className="mb-2 text-xs font-bold uppercase tracking-[0.22em] text-red-400">
                  Sur la scène internationale
                </p>
                <h2 className="text-3xl font-extrabold tracking-tight sm:text-4xl">
                  Compétitions internationales
                </h2>
              </div>
              <p className="max-w-md text-sm leading-6 text-blue-100/75">
                Retrouvez les grands rendez-vous et les images qui racontent chaque rencontre.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {competitionsInternationales.map((competition) => {
                const CompetitionMeta = [
                  competition.location,
                  competition.date
                    ? formatCompetitionDate(competition.date)
                    : '',
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                <article
                  key={competition.slug}
                  className="overflow-hidden rounded-2xl border border-white/10 bg-white text-gray-900"
                >
                  <div className="relative h-56 sm:h-64">
                    <Image
                      src={competition.coverImage || DEFAULT_OG_IMAGE}
                      alt={`Photo principale : ${competition.title}`}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1024px) 50vw, 33vw"
                      className="object-cover transition duration-500 hover:scale-[1.03]"
                    />
                    <span className="absolute left-4 top-4 rounded-full bg-blue-950/90 px-3 py-1.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white">
                      {competition.competition || competition.sport || 'Compétition'}
                    </span>
                  </div>
                  <div className="p-5 sm:p-6">
                    <h3 className="mb-1 text-xl font-bold text-blue-950">
                      {competition.title}
                    </h3>
                    {competition.eventTitle ? (
                      <p className="mb-3 text-sm font-semibold text-red-600">
                        {competition.eventTitle}
                      </p>
                    ) : null}
                    {CompetitionMeta ? (
                      <p className="mb-4 text-sm text-gray-500">
                        {CompetitionMeta}
                      </p>
                    ) : null}
                    {competition.content ? (
                      <p className="mb-6 text-sm leading-6 text-gray-600">
                        {competition.content}
                      </p>
                    ) : null}
                    <Link
                      href={`/competitions-internationales/${competition.slug}`}
                      className="inline-flex items-center gap-2 font-bold text-blue-900 transition hover:text-red-600"
                    >
                      Voir les images <span aria-hidden="true">→</span>
                    </Link>
                  </div>
                </article>
                );
              })}
            </div>
          </section>
        ) : (
          <div className="mb-20 rounded-2xl border border-white/10 bg-white/5 p-8 text-center text-sm text-blue-100/75">
            Aucune compétition internationale publiée pour le moment.
          </div>
        )}

        {/* 2. SECTION : DERNIERS ÉVÉNEMENTS */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-10 gap-4">
          <div>
            <h2 className="text-3xl font-extrabold text-blue-900 flex items-center gap-2 mb-2">
              📅 Derniers événements
            </h2>
            <p className="text-gray-600">Découvrez mes dernières couvertures photographiques.</p>
          </div>
          
          <Link 
            href="/evenements" 
            className="bg-red-600 hover:bg-red-700 text-white font-semibold px-6 py-3 rounded-lg transition-colors shadow-md"
          >
            Voir tous les événements →
          </Link>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 mb-20">
          {evenements.length === 0 ? (
            <div className="col-span-3 text-center py-12 bg-white rounded-xl border border-gray-200">
              <p className="text-gray-500 text-lg">Aucun événement publié pour le moment.</p>
            </div>
          ) : (
            evenements.slice(0, 3).map((event) => ( // On n'affiche que les 3 premiers sur l'accueil
              <EventCard key={event.slug} event={event} />
            ))
          )}
        </div>

        {adsCarte.length > 0 ? (
          <section aria-label="Contenus sponsorisés" className="mb-20 grid grid-cols-1 gap-8 md:grid-cols-2 lg:grid-cols-3">
            {adsCarte.map((ad) => (
              <AdSlot key={ad.id} ad={ad} variant="carte" />
            ))}
          </section>
        ) : null}

        {/* Galerie : moments forts */}
        <MomentFortSection items={momentsForts} />

        <ImagesSportSection sports={imagesSport} />

        <SportifsDeLaSemaine sportifs={sportifs} />

        {/* 3. SECTION : POURQUOI ME CHOISIR ? */}
        <div className="bg-white rounded-3xl p-8 md:p-12 shadow-sm border border-gray-100 mb-16">
          <div className="text-center mb-10">
            <h2 className="text-3xl font-extrabold text-blue-900 mb-4">Pourquoi travailler avec Bilderfassung ?</h2>
            <p className="text-gray-600 max-w-2xl mx-auto">Je capture l&apos;émotion et l&apos;intensité de l&apos;instant pour que chaque souvenir soit inoubliable.</p>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="text-center">
              <div className="bg-blue-50 text-blue-900 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl shadow-sm">📸</div>
              <h3 className="font-bold text-lg mb-2">Qualité Professionnelle</h3>
              <p className="text-gray-600 text-sm">Des images haute définition capturées avec un équipement de pointe pour un rendu exceptionnel.</p>
            </div>
            <div className="text-center">
              <div className="bg-red-50 text-red-600 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl shadow-sm">⚡</div>
              <h3 className="font-bold text-lg mb-2">Réactivité & Passion</h3>
              <p className="text-gray-600 text-sm">Je suis au plus près de l&apos;action pour ne jamais rater le moment décisif, avec une livraison rapide.</p>
            </div>
            <div className="text-center">
              <div className="bg-blue-50 text-blue-900 w-16 h-16 rounded-2xl flex items-center justify-center mx-auto mb-4 text-2xl shadow-sm">🤝</div>
              <h3 className="font-bold text-lg mb-2">Sur Mesure</h3>
              <p className="text-gray-600 text-sm">Chaque événement est unique. Je m&apos;adapte à vos besoins pour vous fournir exactement ce que vous cherchez.</p>
            </div>
          </div>
        </div>

        {/* 4. APPEL À L'ACTION FINAL */}
        <div className="bg-gradient-to-r from-blue-900 to-red-700 rounded-3xl p-8 sm:p-10 md:p-16 text-center text-white shadow-xl">
          <h2 className="text-3xl md:text-5xl font-extrabold mb-6">Vous organisez un événement sportif ?</h2>
          <p className="text-base sm:text-lg md:text-xl text-white/90 mb-8 max-w-2xl mx-auto leading-relaxed">
            Ne laissez pas vos meilleurs moments s&apos;échapper. Engagez un photographe passionné pour immortaliser votre événement. Réservez dès maintenant pour la CAN 2027.
          </p>
          <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-4">
            <Link
              href="/contact"
              className="w-full max-w-xs sm:w-auto bg-white text-blue-900 hover:bg-gray-100 font-bold py-4 px-6 sm:px-10 rounded-full transition-colors shadow-lg text-base sm:text-lg text-center"
            >
              Discutons de votre projet →
            </Link>
            <a
              href="https://wa.me/237676978878?text=Bonjour%20Aubin%2C%20je%20souhaite%20r%C3%A9server%20une%20prestation%20photo%20pour%20la%20CAN%202027."
              target="_blank"
              rel="noopener noreferrer"
              className="w-full max-w-xs sm:w-auto bg-green-600 hover:bg-green-700 text-white font-bold py-4 px-6 sm:px-10 rounded-full transition-colors shadow-lg text-base sm:text-lg text-center"
            >
              Réserver pour CAN 2027
            </a>
          </div>
        </div>

        <ExclusivePortraits items={portraitsExclusifs} />

      </div>
    </main>
  );
}
