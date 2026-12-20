import { resolveLocale } from '@/lib/page'
import { getLegalInfo } from '@/lib/legal'
import { LegalPage, SupportContact } from '@/components/LegalPage'

export const metadata = { title: 'Politique de remboursement' }

export default async function Page({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await resolveLocale(params)
  const info = getLegalInfo()

  return (
    <LegalPage locale={locale} current="remboursement" title="Politique de remboursement"
      intro="Un pass donne un accès immédiat à des contenus numériques : il n’est donc pas remboursable une fois activé, sauf dans les cas ci-dessous. Si un problème vient de notre côté ou d’un paiement, nous le réglons.">

      <h2>1. Avant de payer</h2>
      <p>
        L’offre gratuite (questions du jour, mini-tests, épreuve complète de démonstration) permet d’essayer le service
        avant d’acheter un pass. Aucun pass ne se renouvelle automatiquement : rien n’est prélevé sans ta validation
        sur ton téléphone.
      </p>

      <h2>2. Cas remboursés intégralement</h2>
      <ul>
        <li><strong>Double paiement</strong> : le même pass a été payé deux fois par erreur.</li>
        <li><strong>Montant débité sans pass activé</strong> : ton compte Mobile Money a été débité mais ton pass n’apparaît pas dans ton espace. Nous activons d’abord le pass si c’est possible ; sinon nous remboursons.</li>
        <li><strong>Service indisponible</strong> : une panne de notre côté t’empêche d’utiliser le service pendant plus de 48 heures d’affilée pendant ton pass. Nous prolongeons le pass d’une durée au moins égale, ou nous remboursons si tu le préfères.</li>
        <li><strong>Erreur sur le pass</strong> : tu as acheté un pass par erreur et tu le signales dans les 24 heures, sans avoir commencé à l’utiliser.</li>
      </ul>

      <h2>3. Cas non remboursés</h2>
      <ul>
        <li>Le pass a été utilisé normalement, puis tu changes d’avis.</li>
        <li>Le pass n’a pas été utilisé pendant sa durée.</li>
        <li>Le compte a été suspendu pour partage, revente ou diffusion des contenus (voir les conditions générales).</li>
        <li>Un problème de ton téléphone ou de ta connexion internet, sans panne de notre service.</li>
        <li>Les frais éventuellement prélevés par ton opérateur Mobile Money.</li>
      </ul>

      <h2>4. Comment demander un remboursement</h2>
      <ul>
        <li>Écris à <SupportContact />, de préférence depuis le numéro de ton compte, <strong>dans les 7 jours</strong> suivant le paiement (ou la panne).</li>
        <li>Indique : ton nom, le numéro du compte, le numéro Mobile Money qui a payé, la date, le montant et, si possible, la capture du SMS de l’opérateur.</li>
        <li>Nous répondons sous 72 heures ouvrées.</li>
      </ul>

      <h2>5. Comment tu es remboursé</h2>
      <p>
        Un remboursement accepté est versé sur le <strong>numéro Mobile Money qui a payé</strong>, du montant
        du pass, sous 14 jours au plus après notre accord. Le pass concerné est alors désactivé.
      </p>

      <h2>6. Désaccord</h2>
      <p>
        Si la réponse ne te convient pas, réécris-nous en expliquant pourquoi : la demande est réexaminée par un
        responsable de {info.publisher}. Les règles générales figurent dans les conditions générales d’utilisation
        et de vente.
      </p>
    </LegalPage>
  )
}
