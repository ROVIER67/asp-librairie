// Compléments pour que chaque matière de chaque examen compte au moins 30 questions.
import type { QDef } from '../types'

export const complements: QDef[] = [
  // ----- Mathématiques BEPC -----
  { subject: 'mathematiques', chapter: 'calcul-algebre', classes: ['3e'], free: true, difficulty: 1,
    stem: 'Écrire $0{,}000\\,45$ en notation scientifique.', options: ['$4{,}5 \\times 10^{-4}$', '$4{,}5 \\times 10^{4}$', '$45 \\times 10^{-5}$', '$4{,}5 \\times 10^{-5}$'], correct: [0],
    explanation: 'En notation scientifique, on écrit $a \\times 10^n$ avec $1 \\leq a < 10$. On déplace la virgule de 4 rangs vers la droite : $0{,}000\\,45 = 4{,}5 \\times 10^{-4}$. $45 \\times 10^{-5}$ est juste mais n’est pas en notation scientifique.' },
  { subject: 'mathematiques', chapter: 'calcul-algebre', classes: ['3e'], difficulty: 2,
    stem: 'Quel est l’ensemble des solutions de l’inéquation $3x - 2 > 7$ ?', options: ['$x > 3$', '$x < 3$', '$x > \\dfrac{5}{3}$', '$x > 9$'], correct: [0],
    explanation: '$3x - 2 > 7 \\iff 3x > 9 \\iff x > 3$ (on divise par 3, nombre positif : le sens ne change pas).' },
  { subject: 'mathematiques', chapter: 'geometrie', classes: ['3e'], difficulty: 2,
    stem: 'Dans le triangle $ABC$ rectangle en $A$, $AB = 4$ cm et $BC = 5$ cm. Que vaut $\\cos \\widehat{ABC}$ ?', options: ['$0{,}8$', '$0{,}6$', '$1{,}25$', '$0{,}75$'], correct: [0],
    explanation: 'Dans un triangle rectangle, $\\cos = \\dfrac{\\text{côté adjacent}}{\\text{hypoténuse}}$. Pour l’angle en $B$ : $\\cos \\widehat{ABC} = \\dfrac{AB}{BC} = \\dfrac{4}{5} = 0{,}8$.' },
  { subject: 'mathematiques', chapter: 'geometrie', classes: ['3e'], difficulty: 2,
    stem: 'Quel est le volume d’un cylindre de rayon 2 cm et de hauteur 5 cm ? (valeur exacte)', options: ['$20\\pi$ cm³', '$10\\pi$ cm³', '$40\\pi$ cm³', '$20$ cm³'], correct: [0],
    explanation: '$V = \\pi r^2 h = \\pi \\times 2^2 \\times 5 = 20\\pi$ cm³, soit environ $62{,}8$ cm³.' },
  // ----- Histoire-géographie BEPC -----
  { subject: 'histoire-geographie', chapter: 'histoire', classes: ['3e'], difficulty: 1,
    stem: 'À quelle date le Cameroun sous administration française devient-il indépendant ?', options: ['Le 1ᵉʳ janvier 1960', 'Le 20 mai 1972', 'Le 1ᵉʳ octobre 1961', 'Le 11 février 1961'], correct: [0],
    explanation: 'Le Cameroun oriental accède à l’indépendance le 1ᵉʳ janvier 1960. Le 11 février 1961 a lieu le plébiscite, le 1ᵉʳ octobre 1961 la réunification, et le 20 mai 1972 la naissance de l’État unitaire (fête nationale).' },
  { subject: 'histoire-geographie', chapter: 'geographie', classes: ['3e'], difficulty: 1,
    stem: 'Quel est le point culminant du Cameroun ?', options: ['Le mont Cameroun', 'Le mont Manengouba', 'Le massif de l’Adamaoua', 'Les monts Mandara'], correct: [0],
    explanation: 'Le mont Cameroun (environ 4 100 m), volcan actif près de Buea, est le point culminant du pays et de toute l’Afrique de l’Ouest et du Centre.' },
  { subject: 'histoire-geographie', chapter: 'ecm', classes: ['3e'], difficulty: 2,
    stem: 'Quelle est la durée du mandat du président de la République du Cameroun ?', options: ['7 ans', '5 ans', '4 ans', '10 ans'], correct: [0],
    explanation: 'Selon la Constitution de 1996 (révisée en 2008), le président de la République est élu au suffrage universel direct pour un mandat de 7 ans.' },
  // ----- Mathématiques Probatoire C/D -----
  { subject: 'mathematiques', chapter: 'calcul-algebre', classes: ['1re'], difficulty: 2,
    stem: 'Quel est le discriminant du trinôme $x^2 - 4x + 1$ ?', options: ['$12$', '$20$', '$-12$', '$16$'], correct: [0],
    explanation: '$\\Delta = b^2 - 4ac = (-4)^2 - 4 \\times 1 \\times 1 = 16 - 4 = 12$. Comme $\\Delta > 0$, le trinôme a deux racines réelles : $2 \\pm \\sqrt{3}$.' },
  // ----- Physique Probatoire C/D -----
  { subject: 'physique', chapter: 'mecanique', classes: ['1re'], free: true, difficulty: 1,
    stem: 'Un objet de masse 3 kg est soulevé de 2 m. De combien augmente son énergie potentielle de pesanteur ? ($g = 10$ N/kg)', options: ['$60$ J', '$6$ J', '$15$ J', '$600$ J'], correct: [0],
    explanation: '$\\Delta E_p = m \\times g \\times \\Delta h = 3 \\times 10 \\times 2 = 60$ J.' },
  { subject: 'physique', chapter: 'electricite', classes: ['1re'], difficulty: 2,
    stem: 'Un générateur a une force électromotrice $E = 12$ V et une résistance interne $r = 1\\ \\Omega$. Il débite un courant $I = 2$ A. Quelle tension délivre-t-il à ses bornes ?', options: ['$10$ V', '$14$ V', '$12$ V', '$2$ V'], correct: [0],
    explanation: 'Loi d’Ohm pour un générateur : $U = E - rI = 12 - 1 \\times 2 = 10$ V. Une partie de l’énergie est dissipée par effet Joule dans la résistance interne.' },
  { subject: 'physique', chapter: 'electricite', classes: ['1re'], difficulty: 2,
    stem: 'Un résistor de $50\\ \\Omega$ est parcouru par un courant de $2$ A pendant 10 s. Quelle énergie dissipe-t-il par effet Joule ?', options: ['$2\\,000$ J', '$1\\,000$ J', '$200$ J', '$100$ J'], correct: [0],
    explanation: '$W = R I^2 t = 50 \\times 2^2 \\times 10 = 2\\,000$ J.' },
  { subject: 'physique', chapter: 'optique', classes: ['1re'], difficulty: 2,
    stem: 'Un rayon lumineux passe de l’air ($n = 1$) dans le verre ($n = 1{,}5$). Que fait-il ?', options: ['Il se rapproche de la normale', 'Il s’écarte de la normale', 'Il ne change pas de direction, sauf s’il arrive perpendiculairement', 'Il est totalement réfléchi'], correct: [0],
    explanation: 'Loi de Snell-Descartes : $n_1 \\sin i_1 = n_2 \\sin i_2$. Comme $n_2 > n_1$, on a $i_2 < i_1$ : le rayon réfracté se rapproche de la normale. La réflexion totale n’est possible qu’en passant vers un milieu moins réfringent.' },
  // ----- Informatique Probatoire -----
  { subject: 'informatique', chapter: 'bases-de-donnees', classes: ['1re'], difficulty: 1,
    stem: 'Dans une base de données, comment appelle-t-on un champ qui identifie chaque enregistrement de façon unique ?', options: ['La clé primaire', 'La clé étrangère', 'Une requête', 'Un formulaire'], correct: [0],
    explanation: 'La clé primaire (par exemple un matricule) ne peut pas se répéter : elle identifie chaque ligne d’une table. Une clé étrangère fait référence à la clé primaire d’une autre table.' },
  { subject: 'informatique', chapter: 'bases-de-donnees', classes: ['1re'], difficulty: 2,
    stem: 'Dans la requête SQL « SELECT nom FROM eleves WHERE moyenne >= 10 », que fait la clause WHERE ?', options: ['Elle filtre les élèves ayant une moyenne d’au moins 10', 'Elle trie les élèves par moyenne', 'Elle supprime les élèves ayant moins de 10', 'Elle crée la table eleves'], correct: [0],
    explanation: 'SELECT choisit les colonnes, FROM la table et WHERE la condition : seules les lignes vérifiant « moyenne >= 10 » sont affichées. Le tri se fait avec ORDER BY ; rien n’est supprimé.' },
  { subject: 'informatique', chapter: 'reseaux-internet', classes: ['1re'], difficulty: 2,
    stem: 'Quel est le rôle d’un pare-feu (firewall) ?', options: ['Filtrer les communications entre un réseau et l’extérieur', 'Accélérer la connexion Internet', 'Refroidir le processeur', 'Sauvegarder automatiquement les fichiers'], correct: [0],
    explanation: 'Le pare-feu contrôle les échanges entrants et sortants selon des règles : il bloque les connexions non autorisées et protège ainsi l’ordinateur ou le réseau.' },
  // ----- Philosophie Bac -----
  { subject: 'philosophie', chapter: 'notions', classes: ['Tle'], difficulty: 2,
    stem: 'Pour Descartes, le doute méthodique consiste à :', options: ['rejeter provisoirement comme faux tout ce qui est douteux pour trouver une vérité certaine', 'douter de tout définitivement, sans espoir de vérité', 'refuser toute connaissance scientifique', 'croire tout ce que disent les autorités'], correct: [0],
    explanation: 'Dans les « Méditations métaphysiques », Descartes doute volontairement de tout ce qui peut l’être afin de trouver un fondement indubitable : le « cogito ». Son doute est méthodique et provisoire, contrairement au doute sceptique.' },
  // ----- Allemand Bac A4 -----
  { subject: 'allemand', chapter: 'vocabulaire', classes: ['Tle'], difficulty: 2,
    stem: 'Que signifie « die Umwelt » ?', options: ['L’environnement', 'Le monde entier', 'L’université', 'Le voyage'], correct: [0],
    explanation: '« Die Umwelt » = l’environnement (« Umweltschutz » : la protection de l’environnement). Le monde se dit « die Welt », l’université « die Universität » et le voyage « die Reise ».' },
]
