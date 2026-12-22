// Messages WhatsApp préparés pour l'administrateur (demande de Rovier, 22 déc. 2026).
// Rien n'est envoyé tout seul : le texte s'affiche dans WhatsApp, l'admin
// le relit, le modifie s'il veut, puis appuie lui-même sur Envoyer.
import { formatXaf } from './format'

export type SituationEleve =
  /** Paiement commencé, pas réussi (échoué, abandonné ou en attente) */
  | { type: 'paiement'; date: string; passe: string; montant: number }
  /** Compte créé, aucun paiement tenté */
  | { type: 'sans_pass'; date: string; prix: number | null }
  /** Numéro tapé, inscription jamais terminée */
  | { type: 'inscription'; date: string }
  /** Pass actif (payé ou offert) */
  | { type: 'client' }

const jourHeure = (iso: string) => {
  const p = (o: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat('fr-FR', { ...o, timeZone: 'Africa/Douala' }).format(new Date(iso))
  return { jour: p({ day: 'numeric', month: 'long' }), heure: p({ hour: '2-digit', minute: '2-digit' }).replace(':', 'h') }
}

export function messageWhatsApp(nom: string | null | undefined, s: SituationEleve, site: string): string {
  const bonjour = `Bonjour${nom ? ` ${nom}` : ''}, c'est l'équipe de Réussis ton examen Max.`
  if (s.type === 'client') {
    return [bonjour, `Ton Pass est actif. Est-ce que tout marche bien pour toi ? S'il te manque une épreuve ou si quelque chose bloque, écris-le ici et on s'en occupe.`].join('\n\n')
  }
  const { jour, heure } = jourHeure(s.date)
  if (s.type === 'paiement') {
    return [
      bonjour,
      `Le ${jour} à ${heure}, tu as voulu prendre le ${s.passe.replace(/\s*—\s*/g, ' ')} à ${formatXaf(s.montant, 'fr')}, mais le paiement n'a pas abouti. Ton Pass n'est donc pas encore ouvert.`,
      `Qu'est-ce qui a bloqué ? Réponds avec le numéro :\n1. Je n'avais pas assez d'argent sur mon compte Orange Money ou MoMo\n2. Je n'ai pas reçu la demande de paiement sur mon téléphone\n3. Je n'ai pas compris comment payer\n4. J'ai changé d'avis\n5. Autre chose (dis-nous quoi)`,
      `Si l'argent est sorti de ton compte, envoie-nous la capture du SMS et on vérifie.`,
      `Pour réessayer : ${site}/fr/abonnement`,
    ].join('\n\n')
  }
  if (s.type === 'inscription') {
    return [
      bonjour,
      `Le ${jour} à ${heure}, tu as commencé ton inscription sur l'application, mais elle n'est pas terminée. Est-ce que quelque chose a bloqué ? Dis-nous quoi et on t'aide.`,
      `Pour reprendre : ${site}/fr/examens`,
    ].join('\n\n')
  }
  return [
    bonjour,
    `Tu as créé ton compte le ${jour}, merci. Tu n'as pas encore pris ton Pass${s.prix ? ` (${formatXaf(s.prix, 'fr')}, payé une seule fois)` : ''}, et on aimerait savoir pourquoi.`,
    `Réponds avec le numéro :\n1. C'est trop cher pour moi en ce moment\n2. Je dois d'abord en parler à mes parents\n3. Je ne sais pas comment payer\n4. Je n'ai pas trouvé les épreuves que je cherche\n5. Autre chose (dis-nous quoi)`,
    `Ta réponse nous aide à corriger l'application. Le Pass est ici : ${site}/fr/abonnement`,
  ].join('\n\n')
}
