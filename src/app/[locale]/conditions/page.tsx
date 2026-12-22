import Link from 'next/link'
import { resolveLocale } from '@/lib/page'
import { getRepo } from '@/lib/data/repo'
import { formatXaf } from '@/lib/format'
import { getLegalInfo } from '@/lib/legal'
import { FREE_DAILY_QUESTIONS } from '@/lib/access'
import { DEVICE_RULES } from '@/lib/auth/devices'
import { LegalPage, SupportContact } from '@/components/LegalPage'

export const metadata = { title: 'Conditions générales d’utilisation et de vente' }

const fmtDate = (iso: string) => new Date(`${iso}T12:00:00Z`).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' })

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await resolveLocale(params)
  const info = getLegalInfo()
  const plans = (await (await getRepo()).listPlans()).sort((a, b) => a.position - b.position)
  const l = (slug: string) => `/${locale}/${slug}`

  return (
    <LegalPage locale={locale} current="conditions" title="Conditions générales d’utilisation et de vente"
      intro={`Ces conditions s’appliquent à toute personne qui utilise ${info.product}, gratuitement ou avec un pass payant. En créant un compte ou en achetant un pass, tu les acceptes.`}>

      <h2>1. Éditeur du service</h2>
      <p>
        {info.product} ({info.site}) est édité par <strong>{info.publisher}</strong>
        {info.address ? <>, {info.address}</> : <>, Cameroun</>}.
        {info.rccm && <> RCCM : {info.rccm}.</>}
        {info.niu && <> NIU : {info.niu}.</>}
      </p>
      <p>Contact : <SupportContact />.</p>
      <p>
        Le site est hébergé par Railway Corporation (serveurs situés aux Pays-Bas) ; les comptes et les
        données d’apprentissage sont stockés chez Supabase Inc. (serveurs situés au Royaume-Uni).
      </p>

      <h2>2. Le service</h2>
      <p>
        {info.product} est une plateforme de préparation aux examens officiels camerounais (BEPC, Probatoire, Baccalauréat)
        et à certains concours : questions corrigées, mini-tests, épreuves blanches chronométrées et épreuves complètes
        corrigées dans l’application. La correction est automatique pour les questions à réponse fermée ; pour les
        questions rédigées, l’élève compare sa copie au corrigé et au barème détaillé.
      </p>
      <p>
        Les contenus sont des sujets types inédits, conformes aux programmes officiels. Ils ne sont ni des sujets
        officiels, ni des sujets « fuités ». {info.publisher} n’est pas lié à l’Office du Baccalauréat du Cameroun,
        à l’Office du BEPC ni au ministère des Enseignements secondaires. Le service aide à réviser ;
        il ne garantit pas la réussite à un examen.
      </p>

      <h2>3. Compte</h2>
      <ul>
        <li>Le compte est créé avec un nom, un numéro de téléphone camerounais et un mot de passe. Il est personnel.</li>
        <li>
          Pour éviter le partage de comptes, un compte s’utilise sur {DEVICE_RULES.maxDevices === 1 ? 'un seul appareil' : `${DEVICE_RULES.maxDevices} appareils`} à
          la fois et une seule session reste ouverte. Changer d’appareil est possible, au plus une fois
          tous les {DEVICE_RULES.replaceCooldownDays} jours.
        </li>
        <li>
          Tu es responsable de la confidentialité de ton mot de passe. En cas d’oubli, il est réinitialisé avec un code
          envoyé sur WhatsApp au numéro du compte (page <Link href={l('mot-de-passe-oublie')}>Mot de passe oublié</Link>).
        </li>
        <li>Un élève mineur utilise le service avec l’accord de ses parents ou de son tuteur, qui peuvent payer le pass pour lui.</li>
      </ul>

      <h2>4. Offre gratuite et passes payants</h2>
      <p>
        L’offre gratuite donne accès chaque jour à {FREE_DAILY_QUESTIONS} questions corrigées, à un mini-test gratuit par matière
        et à une épreuve complète de démonstration. Un pass débloque, pour toute sa durée, toutes les questions,
        les épreuves blanches chronométrées et les épreuves complètes.
      </p>
      <p>Prix en vigueur (toutes taxes comprises, en francs CFA) :</p>
      <ul>
        {plans.map((p) => (
          <li key={p.id}>
            <strong>{p.nameFr}</strong> : {formatXaf(p.priceXaf, 'fr')} —{' '}
            {p.fixedEndDate ? `accès jusqu’au ${fmtDate(p.fixedEndDate)}` : `accès pendant ${p.durationDays} jours`}
          </li>
        ))}
      </ul>
      <ul>
        <li>Chaque pass est un <strong>paiement unique</strong> : il n’y a <strong>aucun renouvellement automatique</strong> et aucun prélèvement ultérieur.</li>
        <li>Le pass est activé dès que l’opérateur confirme le paiement. Si un pass est déjà actif, le nouveau pass commence à sa suite.</li>
        <li>Le prix applicable est celui affiché sur la page <Link href={l('abonnement')}>Abonnement</Link> au moment du paiement. Les prix peuvent évoluer ; un pass déjà payé n’est jamais modifié.</li>
      </ul>

      <h2>5. Paiement</h2>
      <p>
        Le paiement se fait par Orange Money ou MTN Mobile Money, via le prestataire de paiement agréé Fapshi. Si ce paiement ne passe pas, l’élève peut choisir « Payer autrement » et payer via la plateforme Chariow.
        L’élève (ou son parent) valide la demande sur son téléphone avec son code secret Mobile Money.
        {' '}{info.publisher} ne reçoit ni ne conserve jamais ce code secret. Les éventuels frais de l’opérateur
        sont ceux de l’opérateur.
      </p>

      <h2>6. Remboursement</h2>
      <p>
        Le pass donne un accès immédiat à des contenus numériques. Les cas où un remboursement est accordé
        (double paiement, montant débité sans pass activé, panne durable…) sont décrits dans
        la <Link href={l('remboursement')}>politique de remboursement</Link>.
      </p>

      <h2>7. Règles d’utilisation</h2>
      <ul>
        <li>Le service est réservé à un usage personnel de révision.</li>
        <li>Il est interdit de copier, revendre, publier ou diffuser les questions, corrigés et épreuves, en tout ou en partie, notamment sur les réseaux sociaux ou en version imprimée.</li>
        <li>Il est interdit de partager ou de prêter son compte, d’en vendre l’accès, ou de chercher à contourner les limites du service (gratuité, appareils, sessions).</li>
        <li>En cas de manquement, le compte peut être suspendu, sans remboursement du pass en cours, après un message d’avertissement sauf en cas de fraude manifeste.</li>
      </ul>

      <h2>8. Propriété intellectuelle</h2>
      <p>
        Les questions, épreuves, corrigés, barèmes, textes, illustrations, la marque {info.product} et le logiciel
        sont la propriété de {info.publisher} et sont protégés par le droit d’auteur. Le pass donne un droit
        d’utilisation personnel, non transférable, limité à sa durée.
      </p>

      <h2>9. Disponibilité et responsabilité</h2>
      <p>
        Nous faisons de notre mieux pour que le service soit disponible à tout moment, mais des interruptions
        (maintenance, panne d’un hébergeur, réseau internet ou Mobile Money) peuvent survenir. Les contenus sont relus
        avec soin ; si tu repères une erreur, signale-la au support : elle sera corrigée. {info.publisher} ne peut être
        tenu responsable des résultats obtenus à un examen.
      </p>

      <h2>10. Données personnelles</h2>
      <p>
        Les données que nous traitons et tes droits sont décrits dans
        la <Link href={l('confidentialite')}>politique de confidentialité</Link>.
      </p>

      <h2>11. Modification des conditions</h2>
      <p>
        Ces conditions peuvent être mises à jour (nouvelle offre, évolution de la loi). La date de mise à jour figure en
        haut de la page. Les conditions applicables à un pass sont celles en vigueur le jour de son achat.
      </p>

      <h2>12. Droit applicable et litiges</h2>
      <p>
        Ces conditions sont soumises au droit camerounais, notamment à la loi n° 2010/021 du 21 décembre 2010 régissant
        le commerce électronique au Cameroun. En cas de désaccord, contacte d’abord <SupportContact /> : nous cherchons
        toujours une solution amiable. À défaut, les tribunaux compétents du Cameroun seront saisis.
      </p>
    </LegalPage>
  )
}
