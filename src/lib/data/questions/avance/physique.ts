// Physique : questions de niveau 3 (Difficile) et 4 (Niveau examen).
import type { QDef } from '../types'

const S = 'physique'

export const physiqueAvance: QDef[] = [
  // ---------- Mécanique ----------
  { subject: S, chapter: 'mecanique', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Un objet est lâché sans vitesse initiale d’une hauteur $h = 20$ m. On néglige les frottements ($g = 10$ m/s²). Avec quelle vitesse touche-t-il le sol ?', options: ['$20$ m/s', '$200$ m/s', '$400$ m/s', '$10$ m/s'], correct: [0],
    explanation: 'Conservation de l’énergie mécanique : $mgh = \\dfrac{1}{2}mv^2$, donc $v = \\sqrt{2gh} = \\sqrt{2 \\times 10 \\times 20} = \\sqrt{400} = 20$ m/s. La masse n’intervient pas.' },
  { subject: S, chapter: 'mecanique', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Une voiture roulant à $20$ m/s freine avec une décélération constante de $4$ m/s². Quelle distance parcourt-elle avant de s’arrêter ?', options: ['$50$ m', '$5$ m', '$80$ m', '$100$ m'], correct: [0],
    explanation: 'Mouvement rectiligne uniformément varié : $v^2 - v_0^2 = 2a\\,d$. Avec $v = 0$ et $a = -4$ m/s² : $d = \\dfrac{v_0^2}{2 \\times 4} = \\dfrac{400}{8} = 50$ m. Durée du freinage : $\\dfrac{20}{4} = 5$ s.' },
  { subject: S, chapter: 'mecanique', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Une bille est lancée horizontalement à $v_0 = 10$ m/s depuis une table de hauteur $h = 5$ m ($g = 10$ m/s², frottements négligés). À quelle distance horizontale du pied de la table touche-t-elle le sol ?', options: ['$10$ m', '$5$ m', '$20$ m', '$50$ m'], correct: [0],
    explanation: 'Verticalement : chute libre, $h = \\dfrac{1}{2}gt^2$, donc $t = \\sqrt{\\dfrac{2h}{g}} = \\sqrt{1} = 1$ s. Horizontalement : mouvement uniforme, $x = v_0 t = 10 \\times 1 = 10$ m.' },
  { subject: S, chapter: 'mecanique', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Un solide glisse sans frottement sur un plan incliné d’un angle $\\alpha = 30°$ par rapport à l’horizontale ($g = 10$ m/s²). Quelle est son accélération ?', options: ['$5$ m/s²', '$10$ m/s²', '$8{,}7$ m/s²', '$0$ m/s²'], correct: [0],
    explanation: 'On projette la deuxième loi de Newton sur l’axe du plan : $ma = mg\\sin\\alpha$ (la réaction normale est perpendiculaire au plan). Donc $a = g\\sin 30° = 10 \\times 0{,}5 = 5$ m/s². ($8{,}7$ m/s² $= g\\cos 30°$ est l’erreur classique.)' },
  { subject: S, chapter: 'mecanique', classes: ['Tle'], difficulty: 3, source: 'Type Bac C/D',
    stem: 'Un satellite de masse $m$ décrit une orbite circulaire de rayon $r$ autour de la Terre de masse $M$. Quelle est l’expression de sa vitesse ?', options: ['$v = \\sqrt{\\dfrac{GM}{r}}$', '$v = \\sqrt{\\dfrac{Gm}{r}}$', '$v = \\dfrac{GM}{r^2}$', '$v = \\sqrt{GMr}$'], correct: [0],
    explanation: 'Seule la force gravitationnelle agit : $\\dfrac{GMm}{r^2} = m\\dfrac{v^2}{r}$ (accélération centripète). D’où $v^2 = \\dfrac{GM}{r}$ : la vitesse ne dépend pas de la masse $m$ du satellite et diminue quand $r$ augmente.' },
  { subject: S, chapter: 'mecanique', classes: ['Tle'], difficulty: 4, source: 'Type Bac C',
    stem: 'Pour un satellite en orbite circulaire de rayon $r$ et de période $T$ autour d’un astre de masse $M$, quelle relation est vraie (troisième loi de Kepler) ?', options: ['$\\dfrac{T^2}{r^3} = \\dfrac{4\\pi^2}{GM}$', '$\\dfrac{T^2}{r^3} = GM$', '$\\dfrac{T}{r} = \\dfrac{2\\pi}{GM}$', '$T^2 r^3 = 4\\pi^2 GM$'], correct: [0],
    explanation: 'La période est $T = \\dfrac{2\\pi r}{v}$ avec $v = \\sqrt{\\dfrac{GM}{r}}$. Donc $T^2 = \\dfrac{4\\pi^2 r^2}{GM/r} = \\dfrac{4\\pi^2 r^3}{GM}$, d’où $\\dfrac{T^2}{r^3} = \\dfrac{4\\pi^2}{GM}$, constante pour tous les satellites d’un même astre.' },
  { subject: S, chapter: 'mecanique', classes: ['Tle'], difficulty: 3, source: 'Type Bac C/D',
    stem: 'Une particule de masse $m$ et de charge $q$ entre avec une vitesse $v$ perpendiculaire à un champ magnétique uniforme $B$. Quel est le rayon de sa trajectoire circulaire ?', options: ['$R = \\dfrac{mv}{|q|B}$', '$R = \\dfrac{|q|B}{mv}$', '$R = \\dfrac{mv^2}{|q|B}$', '$R = \\dfrac{|q|vB}{m}$'], correct: [0],
    explanation: 'La force de Lorentz $|q|vB$ joue le rôle de force centripète : $|q|vB = m\\dfrac{v^2}{R}$, d’où $R = \\dfrac{mv}{|q|B}$. C’est le principe du spectrographe de masse : $R$ est proportionnel à $m$.' },
  { subject: S, chapter: 'mecanique', classes: ['Tle'], difficulty: 4, source: 'Type Bac C',
    stem: 'Dans un champ magnétique uniforme, on double la vitesse d’un proton (vitesse perpendiculaire au champ). Que devient la période de son mouvement circulaire ?', options: ['Elle ne change pas', 'Elle double', 'Elle est divisée par 2', 'Elle est multipliée par 4'], correct: [0],
    explanation: '$T = \\dfrac{2\\pi R}{v}$ avec $R = \\dfrac{mv}{|q|B}$, donc $T = \\dfrac{2\\pi m}{|q|B}$ : la vitesse s’élimine. Si $v$ double, le rayon double mais la période reste la même (principe du cyclotron).' },
  { subject: S, chapter: 'mecanique', classes: ['1re'], difficulty: 3, source: 'Type Probatoire C/D',
    stem: 'Un solide de masse $2$ kg passe d’une vitesse de $2$ m/s à une vitesse de $4$ m/s. Quel est le travail total des forces qui s’exercent sur lui ?', options: ['$12$ J', '$4$ J', '$16$ J', '$2$ J'], correct: [0],
    explanation: 'Théorème de l’énergie cinétique : $W = \\Delta E_c = \\dfrac{1}{2}m(v_2^2 - v_1^2) = \\dfrac{1}{2} \\times 2 \\times (16 - 4) = 12$ J. Attention : $\\Delta(v^2) \\neq (\\Delta v)^2$.' },

  // ---------- Électricité ----------
  { subject: S, chapter: 'electricite', classes: ['Tle'], difficulty: 3,
    stem: 'Lors de la charge d’un condensateur à travers une résistance sous une tension $E$, que vaut la tension $u_C$ à l’instant $t = \\tau = RC$ ?', options: ['Environ 63 % de $E$', 'Environ 37 % de $E$', '50 % de $E$', '100 % de $E$'], correct: [0],
    explanation: 'Pendant la charge, $u_C(t) = E(1 - e^{-t/\\tau})$. À $t = \\tau$ : $u_C = E(1 - e^{-1}) \\approx 0{,}63E$. On considère le condensateur chargé au bout de $5\\tau$ (plus de 99 %).' },
  { subject: S, chapter: 'electricite', classes: ['Tle'], difficulty: 3,
    stem: 'Quelle énergie est emmagasinée dans un condensateur de capacité $C = 10\\ \\mu$F chargé sous une tension $U = 100$ V ?', options: ['$0{,}05$ J', '$0{,}1$ J', '$500$ J', '$1 \\times 10^{-3}$ J'], correct: [0],
    explanation: '$E = \\dfrac{1}{2}CU^2 = \\dfrac{1}{2} \\times 10 \\times 10^{-6} \\times 100^2 = 0{,}5 \\times 10^{-5} \\times 10^4 = 0{,}05$ J. ($10^{-3}$ C est la charge $Q = CU$, pas l’énergie.)' },
  { subject: S, chapter: 'electricite', classes: ['Tle'], difficulty: 3,
    stem: 'Dans une bobine d’inductance $L = 0{,}1$ H, l’intensité passe régulièrement de $0$ à $2$ A en $0{,}01$ s. Quelle est la valeur absolue de la force électromotrice d’auto-induction ?', options: ['$20$ V', '$0{,}2$ V', '$2$ V', '$200$ V'], correct: [0],
    explanation: '$|e| = L\\left|\\dfrac{\\Delta i}{\\Delta t}\\right| = 0{,}1 \\times \\dfrac{2}{0{,}01} = 0{,}1 \\times 200 = 20$ V.' },
  { subject: S, chapter: 'electricite', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Un circuit LC est formé d’une bobine $L = 0{,}1$ H et d’un condensateur $C = 10\\ \\mu$F. Quelle est la période propre des oscillations ?', options: ['$T_0 \\approx 6{,}3$ ms', '$T_0 \\approx 1$ ms', '$T_0 \\approx 63$ ms', '$T_0 \\approx 0{,}63$ s'], correct: [0],
    explanation: '$T_0 = 2\\pi\\sqrt{LC} = 2\\pi\\sqrt{0{,}1 \\times 10 \\times 10^{-6}} = 2\\pi\\sqrt{10^{-6}} = 2\\pi \\times 10^{-3} \\approx 6{,}3 \\times 10^{-3}$ s.' },
  { subject: S, chapter: 'electricite', classes: ['1re'], difficulty: 4, source: 'Type Probatoire C/D',
    stem: 'Deux résistors de $6\\ \\Omega$ et $3\\ \\Omega$ montés en parallèle sont placés en série avec un résistor de $4\\ \\Omega$. L’ensemble est alimenté sous $12$ V. Quelle est l’intensité du courant principal ?', options: ['$2$ A', '$0{,}92$ A', '$1$ A', '$3$ A'], correct: [0],
    explanation: 'En parallèle : $R_p = \\dfrac{6 \\times 3}{6 + 3} = 2\\ \\Omega$. En série avec $4\\ \\Omega$ : $R_{eq} = 6\\ \\Omega$. Loi d’Ohm : $I = \\dfrac{12}{6} = 2$ A. ($0{,}92$ A correspondrait à tout monter en série : $13\\ \\Omega$.)' },

  // ---------- Oscillations et ondes ----------
  { subject: S, chapter: 'ondes', classes: ['Tle'], difficulty: 3,
    stem: 'On multiplie par 4 la longueur d’un pendule simple (petites oscillations). Sa période :', options: ['est multipliée par 2', 'est multipliée par 4', 'est divisée par 2', 'ne change pas'], correct: [0],
    explanation: '$T_0 = 2\\pi\\sqrt{\\dfrac{\\ell}{g}}$ : la période est proportionnelle à $\\sqrt{\\ell}$. Si $\\ell$ est multipliée par 4, $T_0$ est multipliée par $\\sqrt{4} = 2$.' },
  { subject: S, chapter: 'ondes', classes: ['Tle'], difficulty: 3,
    stem: 'Un solide de masse $m = 1$ kg est accroché à un ressort de raideur $k = 100$ N/m. Quelle est la période propre de l’oscillateur ?', options: ['$\\approx 0{,}63$ s', '$\\approx 6{,}3$ s', '$0{,}1$ s', '$\\approx 63$ s'], correct: [0],
    explanation: '$T_0 = 2\\pi\\sqrt{\\dfrac{m}{k}} = 2\\pi\\sqrt{\\dfrac{1}{100}} = 2\\pi \\times 0{,}1 \\approx 0{,}63$ s.' },
  { subject: S, chapter: 'ondes', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Dans une expérience des fentes de Young, $\\lambda = 600$ nm, la distance entre les fentes est $a = 1$ mm et l’écran est à $D = 2$ m. Quel est l’interfrange ?', options: ['$1{,}2$ mm', '$0{,}3$ mm', '$12$ mm', '$3{,}3$ mm'], correct: [0],
    explanation: '$i = \\dfrac{\\lambda D}{a} = \\dfrac{600 \\times 10^{-9} \\times 2}{1 \\times 10^{-3}} = 1{,}2 \\times 10^{-3}$ m $= 1{,}2$ mm. Pensez à tout convertir en mètres.' },

  // ---------- Optique et physique moderne ----------
  { subject: S, chapter: 'optique', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Quelle est l’énergie d’un photon de longueur d’onde $\\lambda = 500$ nm ? ($h = 6{,}63 \\times 10^{-34}$ J·s ; $c = 3 \\times 10^8$ m/s ; $1$ eV $= 1{,}6 \\times 10^{-19}$ J)', options: ['$\\approx 2{,}5$ eV', '$\\approx 4{,}0$ eV', '$\\approx 0{,}25$ eV', '$\\approx 25$ eV'], correct: [0],
    explanation: '$E = \\dfrac{hc}{\\lambda} = \\dfrac{6{,}63 \\times 10^{-34} \\times 3 \\times 10^8}{5 \\times 10^{-7}} \\approx 3{,}98 \\times 10^{-19}$ J. En électronvolts : $\\dfrac{3{,}98 \\times 10^{-19}}{1{,}6 \\times 10^{-19}} \\approx 2{,}5$ eV.' },

  // ---------- Physique nucléaire ----------
  { subject: S, chapter: 'nucleaire', classes: ['Tle'], difficulty: 3,
    stem: 'Quelle fraction d’un échantillon radioactif reste-t-il au bout de 3 demi-vies ?', options: ['$\\dfrac{1}{8}$', '$\\dfrac{1}{3}$', '$\\dfrac{1}{6}$', '$\\dfrac{1}{9}$'], correct: [0],
    explanation: 'À chaque demi-vie, le nombre de noyaux est divisé par 2 : $N = N_0 \\times \\left(\\dfrac{1}{2}\\right)^3 = \\dfrac{N_0}{8}$, soit 12,5 %.' },
  { subject: S, chapter: 'nucleaire', classes: ['Tle'], difficulty: 3,
    stem: 'L’uranium $^{238}_{92}\\text{U}$ subit une désintégration $\\alpha$. Quel noyau obtient-on ?', options: ['$^{234}_{90}\\text{Th}$', '$^{234}_{92}\\text{U}$', '$^{238}_{93}\\text{Np}$', '$^{236}_{91}\\text{Pa}$'], correct: [0],
    explanation: 'Une particule $\\alpha$ est un noyau d’hélium $^{4}_{2}\\text{He}$. Conservation du nombre de masse : $238 = A + 4$, donc $A = 234$. Conservation du nombre de charge : $92 = Z + 2$, donc $Z = 90$ : c’est le thorium.' },
  { subject: S, chapter: 'nucleaire', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Un fragment de bois ancien ne contient plus que 25 % du carbone 14 qu’il contenait à sa mort. La demi-vie du carbone 14 est $5\\,730$ ans. Quel est son âge ?', options: ['$11\\,460$ ans', '$5\\,730$ ans', '$22\\,920$ ans', '$1\\,432$ ans'], correct: [0],
    explanation: '$25\\ \\% = \\dfrac{1}{4} = \\left(\\dfrac{1}{2}\\right)^2$ : il s’est écoulé 2 demi-vies, soit $2 \\times 5\\,730 = 11\\,460$ ans. Avec la loi $N = N_0 e^{-\\lambda t}$ et $\\lambda = \\dfrac{\\ln 2}{t_{1/2}}$, on obtient le même résultat : $t = \\dfrac{\\ln 4}{\\lambda} = 2t_{1/2}$.' },

  // ---------- Troisième (BEPC) ----------
  { subject: S, chapter: 'electricite', classes: ['3e'], difficulty: 3, source: 'Type BEPC',
    stem: 'Une lampe porte les indications « 220 V – 100 W ». Quelle intensité la traverse en fonctionnement normal ?', options: ['$\\approx 0{,}45$ A', '$2{,}2$ A', '$22\\,000$ A', '$0{,}22$ A'], correct: [0],
    explanation: '$P = U \\times I$, donc $I = \\dfrac{P}{U} = \\dfrac{100}{220} \\approx 0{,}45$ A.' },
  { subject: S, chapter: 'electricite', classes: ['3e'], difficulty: 3, source: 'Type BEPC',
    stem: 'Un conducteur ohmique de résistance $R = 100\\ \\Omega$ est soumis à une tension $U = 12$ V. Quelle puissance reçoit-il ?', options: ['$1{,}44$ W', '$1\\,200$ W', '$0{,}12$ W', '$8{,}3$ W'], correct: [0],
    explanation: 'Loi d’Ohm : $I = \\dfrac{U}{R} = \\dfrac{12}{100} = 0{,}12$ A. Puissance : $P = U \\times I = 12 \\times 0{,}12 = 1{,}44$ W (on peut aussi écrire $P = \\dfrac{U^2}{R} = \\dfrac{144}{100}$). $0{,}12$ est l’intensité, pas la puissance.' },
  { subject: S, chapter: 'mecanique', classes: ['3e'], difficulty: 3, source: 'Type BEPC',
    stem: 'Un astronaute a une masse de 60 kg. Quel est son poids sur la Lune, où $g = 1{,}6$ N/kg ?', options: ['$96$ N', '$60$ N', '$600$ N', '$37{,}5$ N'], correct: [0],
    explanation: '$P = m \\times g = 60 \\times 1{,}6 = 96$ N. La masse (60 kg) ne change pas d’un astre à l’autre ; c’est le poids qui change. Sur Terre, il pèserait $60 \\times 10 = 600$ N.' },
  { subject: S, chapter: 'electricite', classes: ['3e'], difficulty: 4, source: 'Type BEPC',
    stem: 'Un fer à repasser de 2 000 W fonctionne pendant 1 h 30 min. Le kWh coûte 100 FCFA. Combien coûte cette utilisation ?', options: ['300 FCFA', '200 FCFA', '3 000 FCFA', '260 FCFA'], correct: [0],
    explanation: '$E = P \\times t = 2 \\text{ kW} \\times 1{,}5 \\text{ h} = 3$ kWh. Coût : $3 \\times 100 = 300$ FCFA. Attention : 1 h 30 min $= 1{,}5$ h et non $1{,}3$ h.' },
]
