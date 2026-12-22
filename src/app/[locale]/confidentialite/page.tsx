import { resolveLocale } from '@/lib/page'
import { getLegalInfo } from '@/lib/legal'
import { LegalPage, SupportContact } from '@/components/LegalPage'

export const metadata = { title: 'Politique de confidentialité' }

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await resolveLocale(params)
  const info = getLegalInfo()

  return (
    <LegalPage locale={locale} current="confidentialite" title="Politique de confidentialité"
      intro={`Cette page explique quelles données ${info.product} collecte, pourquoi, combien de temps elles sont gardées et comment exercer tes droits. Nous collectons le minimum nécessaire et nous ne vendons jamais tes données.`}>

      <h2>1. Responsable du traitement</h2>
      <p>
        {info.publisher}{info.address ? `, ${info.address}` : ', Cameroun'}. Pour toute question sur tes données,
        contacte <SupportContact />.
      </p>

      <h2>2. Données collectées</h2>
      <ul>
        <li><strong>Compte</strong> : nom et prénom, numéro de téléphone, mot de passe (enregistré uniquement sous forme chiffrée : personne, pas même l’équipe, ne peut le lire), langue, examen et série choisis.</li>
        <li><strong>Inscription non terminée</strong> : si tu tapes ton numéro (et ton nom) sur la page d’inscription sans aller au bout, nous les gardons pour pouvoir te recontacter nous-mêmes sur WhatsApp. Aucun message n’est envoyé automatiquement. Tu peux demander leur suppression à tout moment.</li>
        <li><strong>Apprentissage</strong> : réponses aux questions, scores, épreuves passées, temps passé, chapitres à renforcer.</li>
        <li><strong>Paiements</strong> : pass acheté, montant, opérateur (Orange Money ou MTN Mobile Money), numéro Mobile Money utilisé, référence et statut de la transaction. Nous ne recevons jamais ton code secret Mobile Money.</li>
        <li><strong>Sécurité du compte</strong> : un identifiant aléatoire de l’appareil, son type (par exemple « Android · Chrome »), les dates de connexion, et les codes de réinitialisation du mot de passe (enregistrés chiffrés).</li>
        <li><strong>Mesure d’audience</strong> : pages consultées, identifiant aléatoire du navigateur, site d’où vient la visite (par exemple WhatsApp ou Facebook). Aucune régie publicitaire ni outil de pistage extérieur n’est utilisé.</li>
        <li><strong>Échanges avec le support</strong> : messages WhatsApp que tu nous envoies (par exemple pour un mot de passe oublié ou un remboursement).</li>
      </ul>

      <h2>3. Pourquoi nous les utilisons</h2>
      <ul>
        <li>Créer et sécuriser ton compte, et empêcher son partage (un appareil, une session).</li>
        <li>Fournir le service : questions adaptées à ta série, correction, suivi de ta progression.</li>
        <li>Encaisser le paiement d’un pass, l’activer et traiter les éventuels remboursements.</li>
        <li>Répondre à tes demandes et réinitialiser ton mot de passe.</li>
        <li>Améliorer les contenus et le site à partir de statistiques globales (questions trop difficiles, pages les plus vues).</li>
      </ul>
      <p>Nous n’envoyons pas de publicité et nous ne vendons, ne louons ni n’échangeons tes données.</p>

      <h2>4. Qui peut y accéder</h2>
      <ul>
        <li>L’équipe de {info.publisher} chargée du service et du support, uniquement pour ces finalités.</li>
        <li>Nos prestataires techniques, uniquement pour faire fonctionner le service : Railway (hébergement du site, serveurs aux Pays-Bas), Supabase (base de données et comptes, serveurs au Royaume-Uni) Fapshi (paiement Mobile Money, qui reçoit le numéro payeur et le montant) et Chariow (seulement si tu choisis « Payer autrement » ; reçoit aussi le numéro payeur et le montant).</li>
        <li>Les autorités, si la loi nous y oblige.</li>
      </ul>
      <p>
        Tes données sont donc hébergées hors du Cameroun, chez des prestataires qui assurent un niveau de sécurité élevé
        (connexion chiffrée, accès restreints, sauvegardes).
      </p>

      <h2>5. Durée de conservation</h2>
      <ul>
        <li>Compte et progression : tant que le compte existe. Un compte inactif depuis plus de 3 ans peut être supprimé.</li>
        <li>Paiements : 10 ans, pour respecter nos obligations comptables.</li>
        <li>Codes de réinitialisation : 24 heures de validité, puis inutilisables.</li>
        <li>Statistiques de visite : utilisées sous forme de chiffres globaux ; le détail peut être effacé à tout moment.</li>
      </ul>

      <h2>6. Tes droits</h2>
      <p>
        Tu peux demander à consulter tes données, à les corriger ou à supprimer ton compte. Écris à <SupportContact /> depuis
        le numéro de ton compte : c’est ce qui prouve que la demande vient bien de toi. Nous répondons sous 30 jours au plus.
        La suppression du compte efface ta progression ; un pass en cours est alors perdu. Les données de paiement
        sont conservées pendant la durée légale.
      </p>
      <p>Pour un élève mineur, ces demandes peuvent aussi être faites par un parent ou le tuteur.</p>

      <h2>7. Stockage dans ton navigateur</h2>
      <p>
        Le site utilise uniquement des cookies et un stockage local nécessaires à son fonctionnement : maintien de la connexion,
        identifiant de l’appareil (règle d’un appareil par compte) et identifiant aléatoire de mesure d’audience. Il n’utilise
        aucun cookie publicitaire.
      </p>

      <h2>8. Cadre légal et mises à jour</h2>
      <p>
        Ces traitements respectent la législation camerounaise sur la protection des données à caractère personnel
        et sur la cybersécurité. Cette politique peut être mise à jour ; la date de mise à jour figure en haut de la page.
      </p>
    </LegalPage>
  )
}
