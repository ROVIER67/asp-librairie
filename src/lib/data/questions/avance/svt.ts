// SVT : questions de niveau 3 (Difficile) et 4 (Niveau examen).
import type { QDef } from '../types'

const S = 'svt'

export const svtAvance: QDef[] = [
  // ---------- Génétique ----------
  { subject: S, chapter: 'genetique', classes: ['Tle'], difficulty: 3,
    stem: 'On croise une plante à fleurs rouges et une plante à fleurs blanches, toutes deux de lignée pure. La F1 a des fleurs roses. Quelles proportions attend-on en F2 (F1 × F1) ?', options: ['1/4 rouges, 1/2 roses, 1/4 blanches', '3/4 rouges, 1/4 blanches', '100 % roses', '9/16 rouges, 3/16 roses, 4/16 blanches'], correct: [0],
    explanation: 'La F1 rose est intermédiaire : les deux allèles s’expriment (codominance ou dominance incomplète). F1 × F1 : $R/B \\times R/B$ donne 1/4 $R/R$ (rouges), 1/2 $R/B$ (roses), 1/4 $B/B$ (blanches). Le phénotype reflète ici directement le génotype.' },
  { subject: S, chapter: 'genetique', classes: ['Tle'], difficulty: 3,
    stem: 'À quoi sert un croisement-test (test-cross) ?', options: ['À déterminer le génotype d’un individu de phénotype dominant', 'À obtenir des lignées pures', 'À provoquer des mutations', 'À déterminer le sexe des descendants'], correct: [0],
    explanation: 'On croise l’individu étudié avec un homozygote récessif, qui ne fournit que des allèles récessifs. Les phénotypes des descendants révèlent donc directement les gamètes de l’individu testé : 100 % dominants s’il est homozygote, 50 % / 50 % s’il est hétérozygote.' },
  { subject: S, chapter: 'genetique', classes: ['Tle'], difficulty: 3,
    stem: 'Dihybridisme : on croise entre eux des individus de F1 doubles hétérozygotes ($AaBb$), les deux gènes étant indépendants et les allèles $A$ et $B$ dominants. Quelles proportions phénotypiques attend-on ?', options: ['9/16, 3/16, 3/16, 1/16', '1/4, 1/4, 1/4, 1/4', '3/4, 1/4', '1/2, 1/2'], correct: [0],
    explanation: 'Chaque F1 produit 4 types de gamètes équiprobables ($AB$, $Ab$, $aB$, $ab$). L’échiquier de croisement $4 \\times 4$ donne 9 [AB], 3 [Ab], 3 [aB] et 1 [ab] sur 16. Le résultat 1/4 × 4 correspond au test-cross.' },
  { subject: S, chapter: 'genetique', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Le test-cross d’un double hétérozygote donne : 42 % [AB], 42 % [ab], 8 % [Ab] et 8 % [aB]. Que peut-on conclure ?', options: ['Les gènes sont liés ; il y a eu 16 % de recombinaison par crossing-over', 'Les gènes sont indépendants', 'Les gènes sont liés totalement, sans crossing-over', 'Il y a eu une mutation'], correct: [0],
    explanation: 'Avec des gènes indépendants, on aurait 4 × 25 %. Ici deux phénotypes parentaux sont majoritaires (84 %) : les gènes sont liés sur le même chromosome. Les phénotypes recombinés (8 + 8 = 16 %) résultent de crossing-over lors de la prophase I de méiose. Plus les gènes sont éloignés, plus ce pourcentage est grand.' },
  { subject: S, chapter: 'genetique', classes: ['Tle'], difficulty: 4, source: 'Type Bac D',
    stem: 'Le daltonisme est dû à un allèle récessif porté par le chromosome X. Une femme vision normale, dont le père était daltonien, a des enfants avec un homme à vision normale. Quelle est la probabilité qu’un de leurs garçons soit daltonien ?', options: ['$\\dfrac{1}{2}$', '$\\dfrac{1}{4}$', '$0$', '$1$'], correct: [0],
    explanation: 'Son père lui a transmis son X porteur de l’allèle $d$ : la femme est conductrice $X^D X^d$. Un garçon reçoit le Y de son père et un X de sa mère : $X^D$ ou $X^d$ avec une chance sur deux. Donc 1/2 des garçons sont daltoniens. (La probabilité qu’un enfant quelconque soit un garçon daltonien serait 1/4.)' },
  { subject: S, chapter: 'genetique', classes: ['Tle'], difficulty: 4,
    stem: 'Un père de groupe sanguin A (génotype $A/O$) et une mère de groupe B (génotype $B/O$) attendent un enfant. Quelle est la probabilité que l’enfant soit de groupe O ?', options: ['$\\dfrac{1}{4}$', '$0$', '$\\dfrac{1}{2}$', '$\\dfrac{3}{4}$'], correct: [0],
    explanation: 'Chaque parent transmet l’allèle $O$ avec la probabilité 1/2. L’enfant est O (génotype $O/O$) avec la probabilité $\\dfrac{1}{2} \\times \\dfrac{1}{2} = \\dfrac{1}{4}$. Ce couple peut avoir des enfants des quatre groupes A, B, AB et O, chacun avec une probabilité 1/4.' },
  { subject: S, chapter: 'genetique', classes: ['Tle'], difficulty: 4, source: 'Type Bac C/D',
    stem: 'Un brin d’ADN transcrit porte la séquence 3’-TAC-5’. Quel codon porte l’ARN messager et quel acide aminé est codé ?', options: ['5’-AUG-3’ : méthionine (codon d’initiation)', '5’-UAC-3’ : tyrosine', '5’-ATG-3’ : méthionine', '5’-TAC-3’ : aucun'], correct: [0],
    explanation: 'L’ARNm est complémentaire du brin transcrit (T → A, A → U, C → G) et antiparallèle : 3’-TAC-5’ donne 5’-AUG-3’. L’ARN contient de l’uracile (U) et non de la thymine (T). AUG code la méthionine et marque le début de la traduction.' },

  // ---------- Cellule et ADN ----------
  { subject: S, chapter: 'cellule', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Au cours de la méiose, à quel moment le nombre de chromosomes est-il divisé par deux (passage de $2n$ à $n$) ?', options: ['Lors de la première division (anaphase I)', 'Lors de la deuxième division (anaphase II)', 'Lors de la réplication de l’ADN', 'Lors de la fécondation'], correct: [0],
    explanation: 'En anaphase I, les chromosomes homologues (à deux chromatides) se séparent : chaque cellule fille reçoit un seul chromosome de chaque paire ($n$). C’est la division réductionnelle. La deuxième division (équationnelle) sépare les chromatides, comme une mitose.' },
  { subject: S, chapter: 'cellule', classes: ['1re', 'Tle'], difficulty: 3,
    stem: 'Lors d’une mitose, à quelle phase les chromatides sœurs de chaque chromosome se séparent-elles vers les pôles de la cellule ?', options: ['L’anaphase', 'La prophase', 'La métaphase', 'La télophase'], correct: [0],
    explanation: 'Prophase : condensation des chromosomes. Métaphase : alignement sur la plaque équatoriale. Anaphase : séparation des chromatides sœurs, qui migrent vers les pôles. Télophase : formation des deux noyaux fils.' },
  { subject: S, chapter: 'cellule', classes: ['Tle'], difficulty: 4,
    stem: 'L’expérience de Meselson et Stahl (1958) a montré que la réplication de l’ADN est :', options: ['semi-conservative', 'conservative', 'dispersive', 'aléatoire'], correct: [0],
    explanation: 'Des bactéries cultivées sur azote lourd ($^{15}$N) puis transférées sur azote léger ($^{14}$N) donnent après une génération un ADN de densité intermédiaire, puis intermédiaire et léger. Chaque molécule fille contient donc un brin ancien et un brin nouveau : réplication semi-conservative.' },

  // ---------- Physiologie et santé ----------
  { subject: S, chapter: 'physiologie-sante', classes: ['Tle'], difficulty: 3,
    stem: 'Après un repas riche en glucides, sous quelle forme le foie stocke-t-il l’excès de glucose ?', options: ['Glycogène', 'Amidon', 'Insuline', 'Glucagon'], correct: [0],
    explanation: 'Sous l’effet de l’insuline, le foie (et les muscles) transforme le glucose en glycogène : c’est la glycogénogenèse. Entre les repas, le glucagon provoque l’hydrolyse du glycogène (glycogénolyse) et la libération de glucose dans le sang. L’amidon est la réserve des végétaux.' },
  { subject: S, chapter: 'physiologie-sante', classes: ['Tle'], difficulty: 3,
    stem: 'Comment agissent les lymphocytes T cytotoxiques (LT8) ?', options: ['Ils détruisent les cellules infectées par contact', 'Ils sécrètent des anticorps', 'Ils phagocytent les bactéries', 'Ils produisent les globules rouges'], correct: [0],
    explanation: 'Les LT cytotoxiques (CD8) reconnaissent les cellules présentant un antigène étranger et les détruisent (perforine) : c’est l’immunité à médiation cellulaire. Les anticorps sont sécrétés par les plasmocytes issus des lymphocytes B ; la phagocytose est le rôle des macrophages.' },
  { subject: S, chapter: 'physiologie-sante', classes: ['Tle'], difficulty: 3,
    stem: 'Lors d’un potentiel d’action, la dépolarisation de la membrane du neurone est due principalement :', options: ['à l’entrée massive d’ions $\\text{Na}^+$', 'à la sortie d’ions $\\text{K}^+$', 'à l’entrée d’ions $\\text{Cl}^-$', 'à la pompe $\\text{Na}^+/\\text{K}^+$'], correct: [0],
    explanation: 'Au repos, la membrane est polarisée (environ −70 mV). Lors du potentiel d’action, des canaux sodiques s’ouvrent : les ions $\\text{Na}^+$ entrent et la membrane se dépolarise (jusqu’à environ +30 mV). La sortie des ions $\\text{K}^+$ assure ensuite la repolarisation.' },
  { subject: S, chapter: 'physiologie-sante', classes: ['Tle'], difficulty: 4, source: 'Type Bac D',
    stem: 'On stimule une fibre nerveuse avec des intensités croissantes au-dessus du seuil. Comment l’intensité de la stimulation est-elle codée dans le message nerveux ?', options: ['Par la fréquence des potentiels d’action', 'Par l’amplitude des potentiels d’action', 'Par la vitesse de propagation', 'Par la durée de chaque potentiel d’action'], correct: [0],
    explanation: 'Le potentiel d’action obéit à la loi du « tout ou rien » : au-dessus du seuil, son amplitude est constante. Plus la stimulation est forte, plus les potentiels d’action sont nombreux par seconde : le message nerveux est codé en fréquence. Au niveau de la synapse, il est codé en concentration de neurotransmetteur.' },
  { subject: S, chapter: 'physiologie-sante', classes: ['Tle'], difficulty: 4,
    stem: 'Au niveau d’une synapse chimique, quel événement déclenche la libération du neurotransmetteur par exocytose ?', options: ['L’entrée d’ions $\\text{Ca}^{2+}$ dans le bouton synaptique', 'La sortie d’ions $\\text{K}^+$', 'La fixation du neurotransmetteur sur ses récepteurs', 'L’hydrolyse de l’acétylcholine'], correct: [0],
    explanation: 'L’arrivée du potentiel d’action dans la terminaison présynaptique ouvre des canaux calciques. L’entrée de $\\text{Ca}^{2+}$ provoque la fusion des vésicules avec la membrane et la libération du neurotransmetteur dans la fente synaptique. La fixation sur les récepteurs et l’hydrolyse ont lieu ensuite.' },
  { subject: S, chapter: 'physiologie-sante', classes: ['Tle'], difficulty: 3,
    stem: 'Chez l’homme, quelles cellules sécrètent la testostérone ?', options: ['Les cellules de Leydig (cellules interstitielles du testicule)', 'Les cellules de Sertoli', 'Les spermatozoïdes', 'Les cellules de l’hypophyse'], correct: [0],
    explanation: 'Les cellules de Leydig, situées entre les tubes séminifères, sécrètent la testostérone sous le contrôle de la LH hypophysaire. Les cellules de Sertoli, stimulées par la FSH, nourrissent les cellules de la lignée germinale. L’hypophyse sécrète FSH et LH.' },
  { subject: S, chapter: 'physiologie-sante', classes: ['Tle'], difficulty: 4, source: 'Type Bac D',
    stem: 'Comment la pilule contraceptive combinée (œstrogène + progestatif) empêche-t-elle l’ovulation ?', options: ['Par rétrocontrôle négatif sur le complexe hypothalamo-hypophysaire, qui supprime le pic de LH', 'En tuant les spermatozoïdes', 'En détruisant les ovocytes', 'En stimulant la sécrétion de FSH'], correct: [0],
    explanation: 'Les hormones de synthèse, présentes en permanence à dose suffisante, exercent un rétrocontrôle négatif sur l’hypothalamus (GnRH) et l’hypophyse (FSH, LH). Sans pic de LH, il n’y a pas d’ovulation. Elle rend aussi la glaire cervicale peu perméable aux spermatozoïdes.' },
  { subject: S, chapter: 'physiologie-sante', classes: ['Tle'], difficulty: 4,
    stem: 'Chez l’être humain, comment se déroule le cycle du Plasmodium, agent du paludisme ?', options: ['Multiplication dans les cellules du foie, puis dans les globules rouges, dont l’éclatement provoque les accès de fièvre', 'Multiplication uniquement dans l’intestin', 'Multiplication dans les globules blancs uniquement', 'Le parasite reste dans la peau au point de piqûre'], correct: [0],
    explanation: 'Injecté par la piqûre de l’anophèle femelle, le Plasmodium gagne le foie (phase hépatique, silencieuse), puis envahit les hématies (phase érythrocytaire). L’éclatement synchrone des globules rouges parasités libère des toxines : ce sont les accès fébriles, et l’anémie s’installe.' },

  // ---------- Géologie ----------
  { subject: S, chapter: 'ecologie-geologie', classes: ['Tle'], difficulty: 3,
    stem: 'Une faille recoupe plusieurs couches sédimentaires. Que peut-on dire de son âge ?', options: ['Elle est plus récente que les couches qu’elle recoupe', 'Elle est plus ancienne que ces couches', 'Elle a le même âge que la couche la plus profonde', 'On ne peut rien dire'], correct: [0],
    explanation: 'Principe de recoupement : un événement (faille, filon, intrusion) qui recoupe des couches leur est postérieur. Avec le principe de superposition (une couche est plus récente que celle qu’elle recouvre), il permet la datation relative.' },

  // ---------- Troisième (BEPC) ----------
  { subject: S, chapter: 'physiologie-sante', classes: ['3e'], difficulty: 3, source: 'Type BEPC',
    stem: 'Une personne de groupe sanguin O a besoin d’une transfusion de globules rouges. Quel sang peut-elle recevoir ?', options: ['Uniquement du sang de groupe O', 'Du sang de n’importe quel groupe', 'Du sang de groupe AB', 'Du sang de groupe A ou B'], correct: [0],
    explanation: 'Le plasma d’une personne O contient des anticorps anti-A et anti-B : des globules rouges A, B ou AB seraient agglutinés. Elle ne peut recevoir que du sang O. À l’inverse, le groupe O est « donneur universel ».' },
]
