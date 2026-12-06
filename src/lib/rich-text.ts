// Rendu des énoncés : texte échappé + formules $…$ rendues par KaTeX CÔTÉ SERVEUR.
// Le téléphone reçoit du HTML prêt à afficher : aucune librairie de maths à télécharger.
import 'server-only'
import katex from 'katex'

const escapeHtml = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function renderRich(text: string): string {
  // Découpe sur les segments $…$ (le contenu mathématique ne contient pas de $)
  return text
    .split(/(\$[^$]+\$)/g)
    .map((part) => {
      if (part.length > 2 && part.startsWith('$') && part.endsWith('$')) {
        return katex.renderToString(part.slice(1, -1), { throwOnError: false, output: 'html' })
      }
      return escapeHtml(part)
        .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
        // Italique *texte* (sans espace après l’ouverture : « SELECT * FROM » reste intact)
        .replace(/\*(\S(?:[^*\n]*?\S)?)\*/g, '<em>$1</em>')
        .replace(/\n/g, '<br/>')
    })
    .join('')
}
