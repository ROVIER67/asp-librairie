// Chimie : questions de niveau 3 (Difficile) et 4 (Niveau examen).
import type { QDef } from '../types'

const S = 'chimie'

export const chimieAvance: QDef[] = [
  // ---------- Acides et bases ----------
  { subject: S, chapter: 'acides-bases', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'On dilue 100 fois une solution d’acide chlorhydrique de pH = 2. Quel est le pH de la solution obtenue ?', options: ['$4$', '$2$', '$3$', '$200$'], correct: [0],
    explanation: 'Acide fort : $[\\text{H}_3\\text{O}^+] = 10^{-2}$ mol/L. Après dilution par 100 : $10^{-4}$ mol/L, donc pH $= -\\log(10^{-4}) = 4$. Diluer 10 fois augmente le pH d’une unité pour un acide fort.' },
  { subject: S, chapter: 'acides-bases', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'À 25 °C, quel est le pH d’une solution d’hydroxyde de sodium (soude) de concentration $10^{-2}$ mol/L ?', options: ['$12$', '$2$', '$10$', '$7$'], correct: [0],
    explanation: 'Base forte : $[\\text{OH}^-] = 10^{-2}$ mol/L. Produit ionique de l’eau : $[\\text{H}_3\\text{O}^+] = \\dfrac{10^{-14}}{10^{-2}} = 10^{-12}$ mol/L, donc pH $= 12$.' },
  { subject: S, chapter: 'acides-bases', classes: ['Tle'], difficulty: 3,
    stem: 'Pour un couple acide/base AH/A⁻ de $\\text{p}K_a = 4{,}8$, quelle espèce prédomine dans une solution de pH = 7 ?', options: ['La base A⁻', 'L’acide AH', 'Les deux en quantités égales', 'On ne peut pas savoir'], correct: [0],
    explanation: 'Diagramme de prédominance : si pH $<$ p$K_a$, l’acide prédomine ; si pH $>$ p$K_a$, la base prédomine. Ici $7 > 4{,}8$ : c’est A⁻ (l’ion éthanoate pour l’acide éthanoïque).' },
  { subject: S, chapter: 'acides-bases', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Une solution contient un acide AH ($\\text{p}K_a = 4{,}8$) et sa base conjuguée avec $[\\text{A}^-] = 10\\,[\\text{AH}]$. Quel est son pH ?', options: ['$5{,}8$', '$3{,}8$', '$4{,}8$', '$14{,}8$'], correct: [0],
    explanation: 'Relation d’Henderson : pH $=$ p$K_a + \\log\\dfrac{[\\text{A}^-]}{[\\text{AH}]} = 4{,}8 + \\log 10 = 4{,}8 + 1 = 5{,}8$.' },
  { subject: S, chapter: 'acides-bases', classes: ['Tle'], difficulty: 3,
    stem: 'Lors du dosage d’un acide faible par une base forte, que vaut le pH à la demi-équivalence ?', options: ['Le $\\text{p}K_a$ du couple', '$7$', '$14$', 'La moitié du pH à l’équivalence'], correct: [0],
    explanation: 'À la demi-équivalence, la moitié de l’acide a été transformée : $[\\text{AH}] = [\\text{A}^-]$, donc $\\log\\dfrac{[\\text{A}^-]}{[\\text{AH}]} = 0$ et pH $=$ p$K_a$. C’est une méthode pour mesurer un p$K_a$.' },
  { subject: S, chapter: 'acides-bases', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'On dose de l’acide éthanoïque (acide faible) par une solution de soude. Le pH à l’équivalence est :', options: ['supérieur à 7', 'égal à 7', 'inférieur à 7', 'égal au $\\text{p}K_a$'], correct: [0],
    explanation: 'À l’équivalence, la solution contient des ions éthanoate $\\text{CH}_3\\text{COO}^-$, base faible : le pH est basique (environ 8 à 9). C’est pourquoi on choisit la phénolphtaléine (zone de virage 8,2 – 10) et non l’hélianthine.' },
  { subject: S, chapter: 'acides-bases', classes: ['1re', 'Tle'], difficulty: 3, source: 'Type Bac D',
    stem: 'On dose $20$ mL d’acide chlorhydrique par de la soude à $0{,}1$ mol/L. L’équivalence est obtenue pour $10$ mL de soude versée. Quelle est la concentration de l’acide ?', options: ['$0{,}05$ mol/L', '$0{,}2$ mol/L', '$0{,}1$ mol/L', '$0{,}5$ mol/L'], correct: [0],
    explanation: 'À l’équivalence : $C_A V_A = C_B V_{BE}$. Donc $C_A = \\dfrac{0{,}1 \\times 10}{20} = 0{,}05$ mol/L.' },

  // ---------- Chimie organique ----------
  { subject: S, chapter: 'chimie-organique', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Quel est le nom de la molécule $\\text{CH}_3\\text{–CH}_2\\text{–CH(CH}_3\\text{)–CH}_3$ ?', options: ['2-méthylbutane', '3-méthylbutane', 'pentane', '2-éthylpropane'], correct: [0],
    explanation: 'La chaîne carbonée la plus longue compte 4 carbones (butane). Le groupe méthyle est porté par le carbone 2 en numérotant du côté le plus proche de la ramification : 2-méthylbutane (isomère du pentane, $\\text{C}_5\\text{H}_{12}$).' },
  { subject: S, chapter: 'chimie-organique', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Un alcane a une masse molaire de $72$ g/mol. Quelle est sa formule brute ? (C = 12 ; H = 1)', options: ['$\\text{C}_5\\text{H}_{12}$', '$\\text{C}_6\\text{H}_{12}$', '$\\text{C}_4\\text{H}_{10}$', '$\\text{C}_5\\text{H}_{10}$'], correct: [0],
    explanation: 'Un alcane a pour formule $\\text{C}_n\\text{H}_{2n+2}$, de masse molaire $12n + 2n + 2 = 14n + 2$. $14n + 2 = 72 \\iff n = 5$ : $\\text{C}_5\\text{H}_{12}$.' },
  { subject: S, chapter: 'chimie-organique', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Quel produit obtient-on par oxydation ménagée du propan-2-ol ?', options: ['La propanone', 'Le propanal', 'L’acide propanoïque', 'Aucun : il ne s’oxyde pas'], correct: [0],
    explanation: 'Le propan-2-ol est un alcool secondaire (le carbone fonctionnel porte deux carbones). Son oxydation ménagée donne une cétone : la propanone (acétone). Un alcool primaire donnerait un aldéhyde puis un acide carboxylique.' },
  { subject: S, chapter: 'chimie-organique', classes: ['Tle'], difficulty: 4,
    stem: 'On tente l’oxydation ménagée du 2-méthylpropan-2-ol par une solution acidifiée de permanganate de potassium. Que se passe-t-il ?', options: ['Rien : c’est un alcool tertiaire', 'On obtient une cétone', 'On obtient un aldéhyde', 'On obtient un acide carboxylique'], correct: [0],
    explanation: 'Dans le 2-méthylpropan-2-ol $(\\text{CH}_3)_3\\text{C–OH}$, le carbone fonctionnel est lié à trois carbones et ne porte aucun hydrogène : alcool tertiaire, qui ne subit pas d’oxydation ménagée. La solution violette de permanganate ne se décolore pas.' },
  { subject: S, chapter: 'chimie-organique', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Quelles sont les caractéristiques de la réaction d’estérification entre un acide carboxylique et un alcool ? (plusieurs réponses)', options: ['Elle est lente', 'Elle est limitée', 'Elle est totale', 'Elle est rapide'], correct: [0, 1],
    explanation: 'L’estérification est lente (on chauffe et on utilise un catalyseur, l’acide sulfurique), limitée (elle conduit à un équilibre avec l’hydrolyse de l’ester) et athermique. Elle n’est donc ni rapide ni totale.' },
  { subject: S, chapter: 'chimie-organique', classes: ['Tle'], difficulty: 3,
    stem: 'On mélange 1 mol d’acide éthanoïque et 1 mol d’éthanol (alcool primaire). Quelle quantité d’ester obtient-on environ à l’équilibre ?', options: ['$0{,}67$ mol', '$1$ mol', '$0{,}5$ mol', '$0{,}33$ mol'], correct: [0],
    explanation: 'Pour un mélange équimolaire acide carboxylique + alcool primaire, le rendement à l’équilibre est d’environ 67 % (2/3). Il est d’environ 60 % pour un alcool secondaire et de 5 % pour un alcool tertiaire. On l’améliore en mettant un réactif en excès ou en éliminant l’eau.' },
  { subject: S, chapter: 'chimie-organique', classes: ['Tle'], difficulty: 3,
    stem: 'La saponification d’un corps gras (triester) par la soude produit :', options: ['un savon (carboxylate de sodium) et du glycérol', 'un ester et de l’eau', 'un acide carboxylique et un alcool', 'du glycérol uniquement'], correct: [0],
    explanation: 'Saponification : ester + ion hydroxyde → ion carboxylate + alcool. Avec un triglycéride, on obtient des carboxylates de sodium (le savon) et du glycérol (propane-1,2,3-triol). Contrairement à l’hydrolyse, la réaction est totale.' },

  // ---------- Quantité de matière ----------
  { subject: S, chapter: 'atome-mole', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Quelle masse de chlorure de sodium faut-il dissoudre pour préparer $250$ mL de solution à $0{,}2$ mol/L ? (Na = 23 ; Cl = 35,5 g/mol)', options: ['$\\approx 2{,}93$ g', '$11{,}7$ g', '$0{,}05$ g', '$14{,}6$ g'], correct: [0],
    explanation: '$n = C \\times V = 0{,}2 \\times 0{,}250 = 0{,}05$ mol. $M(\\text{NaCl}) = 23 + 35{,}5 = 58{,}5$ g/mol. $m = n \\times M = 0{,}05 \\times 58{,}5 \\approx 2{,}93$ g. Pensez à convertir 250 mL en 0,250 L.' },
  { subject: S, chapter: 'atome-mole', classes: ['1re', 'Tle'], difficulty: 4,
    stem: 'On réalise la combustion complète de $0{,}1$ mol de propane $\\text{C}_3\\text{H}_8$. Quel volume de dioxyde de carbone se forme-t-il ? (volume molaire $V_m = 24$ L/mol)', options: ['$7{,}2$ L', '$2{,}4$ L', '$12$ L', '$9{,}6$ L'], correct: [0],
    explanation: 'Équation équilibrée : $\\text{C}_3\\text{H}_8 + 5\\,\\text{O}_2 \\rightarrow 3\\,\\text{CO}_2 + 4\\,\\text{H}_2\\text{O}$. $0{,}1$ mol de propane donne $3 \\times 0{,}1 = 0{,}3$ mol de $\\text{CO}_2$, soit $V = 0{,}3 \\times 24 = 7{,}2$ L.' },

  // ---------- Oxydoréduction ----------
  { subject: S, chapter: 'oxydoreduction', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Quel est le nombre d’oxydation du manganèse dans l’ion permanganate $\\text{MnO}_4^-$ ?', options: ['$+7$', '$+4$', '$-1$', '$+2$'], correct: [0],
    explanation: 'L’oxygène a le n.o. $-2$. La somme des n.o. est égale à la charge de l’ion : $x + 4 \\times (-2) = -1$, donc $x = +7$.' },
  { subject: S, chapter: 'oxydoreduction', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Dans une pile Daniell (zinc / cuivre), comment circulent les électrons dans le circuit extérieur ?', options: ['De l’électrode de zinc vers l’électrode de cuivre', 'De l’électrode de cuivre vers l’électrode de zinc', 'Dans le pont salin', 'Ils ne circulent pas'], correct: [0],
    explanation: 'Le zinc, meilleur réducteur, s’oxyde : $\\text{Zn} \\rightarrow \\text{Zn}^{2+} + 2e^-$ (pôle −, anode). Les électrons partent du zinc, traversent le circuit extérieur et réduisent les ions $\\text{Cu}^{2+}$ sur le cuivre (pôle +). Dans le pont salin, ce sont des ions qui circulent, pas des électrons.' },
  { subject: S, chapter: 'oxydoreduction', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'En milieu acide, les ions permanganate $\\text{MnO}_4^-$ oxydent les ions fer(II) $\\text{Fe}^{2+}$. Combien d’ions $\\text{Fe}^{2+}$ réagissent avec un ion $\\text{MnO}_4^-$ ?', options: ['$5$', '$1$', '$2$', '$7$'], correct: [0],
    explanation: 'Demi-équations : $\\text{MnO}_4^- + 8\\text{H}^+ + 5e^- \\rightarrow \\text{Mn}^{2+} + 4\\text{H}_2\\text{O}$ et $\\text{Fe}^{2+} \\rightarrow \\text{Fe}^{3+} + e^-$. Pour égaliser les électrons échangés, on multiplie la seconde par 5 : $\\text{MnO}_4^- + 5\\text{Fe}^{2+} + 8\\text{H}^+ \\rightarrow \\text{Mn}^{2+} + 5\\text{Fe}^{3+} + 4\\text{H}_2\\text{O}$.' },

  // ---------- Troisième (BEPC) ----------
  { subject: S, chapter: 'chimie-organique', classes: ['3e'], difficulty: 3, source: 'Type BEPC',
    stem: 'Dans l’équation équilibrée de la combustion complète du méthane, $\\text{CH}_4 + \\dots\\,\\text{O}_2 \\rightarrow \\text{CO}_2 + 2\\,\\text{H}_2\\text{O}$, quel coefficient faut-il placer devant $\\text{O}_2$ ?', options: ['$2$', '$1$', '$3$', '$4$'], correct: [0],
    explanation: 'Conservation des atomes d’oxygène : à droite, il y a $2$ (dans $\\text{CO}_2$) $+ 2$ (dans $2\\,\\text{H}_2\\text{O}$) $= 4$ atomes O. Il faut donc $2\\,\\text{O}_2$ à gauche : $\\text{CH}_4 + 2\\,\\text{O}_2 \\rightarrow \\text{CO}_2 + 2\\,\\text{H}_2\\text{O}$.' },
  { subject: S, chapter: 'atome-mole', classes: ['3e'], difficulty: 3, source: 'Type BEPC',
    stem: 'L’atome d’aluminium a pour numéro atomique $Z = 13$. Combien d’électrons possède l’ion aluminium $\\text{Al}^{3+}$ ?', options: ['$10$', '$13$', '$16$', '$3$'], correct: [0],
    explanation: 'L’atome neutre possède 13 électrons. L’ion $\\text{Al}^{3+}$ porte trois charges positives en excès : il a perdu 3 électrons. Il en reste $13 - 3 = 10$. Le noyau, lui, garde ses 13 protons.' },
]
