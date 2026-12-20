// Épreuves complètes de français, anglais et philosophie : sujets types n°3.
// Textes d’étude écrits pour ReussirTonExamenMax (aucun extrait protégé).
// Productions écrites corrigées par auto-évaluation guidée (barème à cocher).
import type { SujetDef } from '../types'

const SOURCE = 'Sujet type inédit ReussirTonExamenMax, sur le modèle de l’épreuve officielle'
const INSTR_FR = 'Pour les réponses courtes, un mot ou une expression suffit (majuscules et accents ne comptent pas). Rédige la production écrite sur ta feuille ou dans la case, puis compare au corrigé et coche honnêtement les critères du barème.'

const TEXTE_FORAGE = '« Pendant des années, les enfants de Nkolbikon avaient marché trois kilomètres chaque matin jusqu’à la rivière. Ils revenaient, le seau en équilibre sur la tête, les pieds couverts de poussière, et arrivaient souvent en retard à l’école. Le maître ne les grondait plus : il savait.\n\nUn jour de saison sèche, un camion rouge s’arrêta sous le grand fromager. Des hommes en combinaison bleue descendirent une machine bruyante qui creusa la terre pendant deux jours entiers. Le troisième jour, une eau claire jaillit enfin de la pompe. Les vieilles femmes battirent des mains, les enfants dansèrent autour du forage et le chef, ému, fit tuer un bouc.\n\nDepuis, Atangana, douze ans, ne court plus vers la rivière. Il remplit son seau en cinq minutes et s’assoit le premier au banc de la classe. Mais, le soir, il lui arrive de regretter les longues marches, les rires des camarades et les histoires qu’on se racontait en chemin. »'

const TEXTE_TRAIN = '« Le train de Ngaoundéré s’ébranla dans un long gémissement de ferraille. Sur le quai de la gare de Yaoundé, la mère d’Aïcha agitait encore son foulard jaune, minuscule tache de soleil dans la foule grise. Aïcha colla son front contre la vitre. Les maisons défilèrent, d’abord serrées comme des écoliers en rang, puis de plus en plus rares, jusqu’à ce que la forêt avale tout.\n\nElle avait dix-sept ans et partait seule pour la première fois. Dans son sac, entre deux pagnes soigneusement pliés, sa mère avait glissé une lettre qu’elle ne devait ouvrir qu’à l’arrivée. Aïcha la palpait de temps en temps, comme on touche un talisman. Le compartiment sentait l’arachide grillée et la sueur ; un vieillard ronflait, un bébé pleurait, une commerçante comptait et recomptait ses billets.\n\nLa nuit tomba d’un coup, comme un rideau. Alors, dans le fracas régulier des roues, Aïcha crut entendre battre le cœur immense du pays, ce pays qu’elle traversait sans le connaître et qui, pourtant, était le sien. »'

const TEXTE_SOLIDARITE = '« On répète volontiers que la solidarité africaine se meurt, emportée par la ville, l’argent et l’individualisme. Il est vrai que l’exode rural a dispersé les familles et que le citadin, pressé et souvent pauvre, ne peut plus accueillir sous son toit tous les cousins venus du village. Les tontines se vident quand la crise frappe, et l’on voit des vieillards abandonnés là où, jadis, toute la communauté veillait sur eux.\n\nPourtant, la solidarité n’a pas disparu : elle a changé de visage. Les associations de ressortissants financent des écoles et des centres de santé dans les villages ; le téléphone permet d’envoyer en quelques secondes l’argent d’un salaire à une mère restée au pays ; lors des deuils, des mariages ou des maladies, les contributions affluent encore de toutes parts. Mais cette entraide, devenue plus choisie, pèse lourd sur ceux qui ont « réussi » et que l’on sollicite sans cesse. Il appartient donc à chacun de la repenser : non pas l’assistance qui rend dépendant, mais l’appui qui rend autonome. » (environ 190 mots)'

const dissertationPhilo = (parties: [string, string, string]) => [
  { label: 'Introduction : amorce, problème posé, problématique sous forme de questions, annonce du plan', points: 2.5 },
  { label: 'Analyse des termes du sujet (définitions précises des notions)', points: 1.5 },
  { label: `Première partie argumentée, illustrée par au moins un auteur ou un exemple : ${parties[0]}`, points: 2.5 },
  { label: `Deuxième partie argumentée, illustrée par au moins un auteur ou un exemple : ${parties[1]}`, points: 2.5 },
  { label: `Dépassement ou nuance : ${parties[2]}`, points: 2 },
  { label: 'Conclusion : bilan du parcours et réponse claire au problème posé', points: 1.5 },
  { label: 'Expression correcte, transitions entre les parties, copie lisible', points: 1.5 },
]

export const sujetsLettres3: SujetDef[] = [
  // =====================================================================
  {
    slug: 'bepc-francais-3', title: 'BEPC – Français – Sujet type n°3', exam: 'BEPC', tracks: ['bepc'], subject: 'francais',
    durationMinutes: 150, source: SOURCE, instructions: INSTR_FR,
    exercises: [
      {
        title: 'Partie A – Compréhension du texte (6 points)',
        statement: TEXTE_FORAGE,
        items: [
          { id: '1a', kind: 'number', points: 1, answer: 3, tolerance: { abs: 0 }, unit: 'km',
            prompt: 'Quelle distance les enfants parcouraient-ils chaque matin pour aller à la rivière ?',
            solution: '« Les enfants de Nkolbikon avaient marché trois kilomètres chaque matin jusqu’à la rivière. »' },
          { id: '1b', kind: 'choice', points: 1,
            prompt: 'Pourquoi le maître ne grondait-il plus les élèves en retard ?',
            options: ['Il savait qu’ils allaient chercher de l’eau loin', 'Il arrivait lui-même en retard', 'Les élèves avaient une excuse écrite', 'Il avait peur du chef'], correct: [0],
            solution: '« Le maître ne les grondait plus : il savait. » Il connaissait la corvée d’eau qui les retardait.' },
          { id: '1c', kind: 'number', points: 1, answer: 2, tolerance: { abs: 0 }, unit: 'jours',
            prompt: 'Pendant combien de jours la machine a-t-elle creusé la terre ?',
            solution: '« Une machine bruyante qui creusa la terre pendant deux jours entiers » ; l’eau jaillit le troisième jour.' },
          { id: '1d', kind: 'choice', points: 1,
            prompt: 'Quels sentiments les villageois éprouvent-ils quand l’eau jaillit ? (plusieurs réponses)',
            options: ['La joie', 'L’émotion', 'La colère', 'L’indifférence'], correct: [0, 1],
            solution: 'Les femmes battent des mains, les enfants dansent (joie) et le chef est « ému » (émotion).' },
          { id: '1e', kind: 'open', points: 2,
            prompt: 'Pourquoi Atangana regrette-t-il parfois les longues marches vers la rivière ? Réponds en deux ou trois phrases.',
            criteria: [
              { label: 'J’ai cité ce qu’il regrette : les rires des camarades et les histoires racontées en chemin', points: 1 },
              { label: 'J’ai expliqué que la corvée était aussi un moment de partage et d’amitié, même si le forage est un progrès', points: 1 },
            ],
            solution: 'La marche vers la rivière était pénible, mais c’était aussi un moment passé ensemble : les enfants riaient et se racontaient des histoires. Le forage apporte un vrai progrès (moins de fatigue, plus de retards), mais il fait disparaître ce moment de camaraderie.' },
        ],
      },
      {
        title: 'Partie B – Étude de la langue (6 points)',
        items: [
          { id: '2a', kind: 'choice', points: 1,
            prompt: 'À quel temps est conjugué le verbe dans « un camion rouge s’arrêta sous le grand fromager » ?',
            options: ['Passé simple', 'Imparfait', 'Passé composé', 'Présent'], correct: [0],
            solution: 'Terminaison -a d’un verbe du 1er groupe : passé simple, temps de l’action ponctuelle dans le récit.' },
          { id: '2b', kind: 'text', points: 1, accepted: ['jaillira', 'une eau claire jaillira', 'une eau claire jaillira enfin de la pompe'],
            prompt: 'Mets le verbe au futur simple : « Une eau claire (jaillir) enfin de la pompe. » Écris seulement le verbe conjugué.',
            solution: 'Jaillir (2e groupe) au futur : il jaillira.' },
          { id: '2c', kind: 'choice', points: 1,
            prompt: 'Quelle est la fonction de « douze ans » dans « Atangana, douze ans, ne court plus vers la rivière » ?',
            options: ['Apposition', 'Complément d’objet direct', 'Sujet', 'Complément circonstanciel de temps'], correct: [0],
            solution: 'Encadré par des virgules, ce groupe apporte une précision sur le nom « Atangana » : c’est une apposition.' },
          { id: '2d', kind: 'choice', points: 1,
            prompt: 'Dans « Il remplit son seau en cinq minutes », le groupe « en cinq minutes » est un complément circonstanciel de :',
            options: ['Temps (durée)', 'Lieu', 'Manière', 'Cause'], correct: [0],
            solution: 'Il indique combien de temps dure l’action : complément circonstanciel de temps (durée).' },
          { id: '2e', kind: 'text', points: 1, accepted: ['bruit', 'le bruit'],
            prompt: 'Donne le nom de la même famille que l’adjectif « bruyante ».',
            solution: '« Bruyant » vient du nom « bruit ».' },
          { id: '2f', kind: 'choice', points: 1,
            prompt: 'Transforme au discours indirect : Le chef dit : « Je suis heureux. »',
            options: ['Le chef dit qu’il est heureux.', 'Le chef dit que je suis heureux.', 'Le chef dit : qu’il est heureux.', 'Le chef dit s’il est heureux.'], correct: [0],
            solution: 'Au discours indirect, on supprime les guillemets, on introduit « que » et le pronom « je » devient « il » : « Le chef dit qu’il est heureux. »' },
        ],
      },
      {
        title: 'Partie C – Expression écrite (8 points)',
        items: [
          { id: '3a', kind: 'open', points: 8,
            prompt: 'Sujet de rédaction : ton village ou ton quartier a connu un changement important (route, électricité, forage, marché…). Raconte l’arrivée de ce changement et dis ce qu’il a apporté, en bien comme en moins bien (une vingtaine de lignes).',
            criteria: [
              { label: 'Respect du sujet : un changement précis, son arrivée racontée, avantages ET inconvénients', points: 2 },
              { label: 'Organisation : introduction, développement en paragraphes, conclusion', points: 2 },
              { label: 'Correction de la langue : orthographe, accords, conjugaison', points: 2 },
              { label: 'Richesse du vocabulaire, description et sentiments', points: 1 },
              { label: 'Longueur respectée et présentation soignée', points: 1 },
            ],
            solution: 'Plan possible. Introduction : présenter le lieu et la vie « avant ». Développement : 1) l’arrivée du changement (les travaux, l’attente, la fête) ; 2) ce qu’il apporte (gain de temps, santé, commerce) ; 3) ce qu’on a perdu ou les nouveaux problèmes (bruit, accidents, disparition d’habitudes). Conclusion : ton avis personnel. Utilise le passé simple et l’imparfait pour le récit, le présent pour ton avis.' },
        ],
      },
    ],
  },

  // =====================================================================
  {
    slug: 'bepc-anglais-3', title: 'BEPC – Anglais – Sujet type n°3', exam: 'BEPC', tracks: ['bepc'], subject: 'anglais',
    durationMinutes: 120, source: SOURCE,
    instructions: 'Answer all the questions. For short answers, one word or a short phrase is enough (capital letters do not matter). Write the composition on your sheet or in the box, then compare with the model and tick the marking criteria honestly.',
    exercises: [
      {
        title: 'Part A – Reading comprehension (6 marks)',
        statement: '« In September, the Environment Club of Government Secondary School Pitoa decided to fight against the desert. The members were worried because the Sahel was coming closer every year and the school had almost no trees. Their teacher, Mrs Hadidja, asked the Divisional Delegation of Forestry for help, and the delegation gave them two hundred young neem and acacia trees.\n\nEvery Wednesday afternoon, the thirty members dug holes, planted the trees and watered them with water from the school well. It was hard work because the sun was very hot. In March, some trees died because goats ate them, so the students built small fences with sticks. Today, one hundred and sixty trees are still alive. “In ten years,” says Moussa, the club president, “our school will be the greenest in the North Region.” »',
        items: [
          { id: '1a', kind: 'choice', points: 1,
            prompt: 'Why were the members of the club worried?',
            options: ['The desert was coming closer and there were few trees', 'Their teacher was leaving', 'The school well was dry', 'They had no club president'], correct: [0],
            solution: '“The members were worried because the Sahel was coming closer every year and the school had almost no trees.”' },
          { id: '1b', kind: 'number', points: 1, answer: 200, tolerance: { abs: 0 },
            prompt: 'How many young trees did the delegation give to the club? (write a number)',
            solution: '“The delegation gave them two hundred young neem and acacia trees.”' },
          { id: '1c', kind: 'choice', points: 1,
            prompt: 'True or false: “The students watered the trees with water from the river.”',
            options: ['True', 'False'], correct: [1],
            solution: 'False: they used “water from the school well”.' },
          { id: '1d', kind: 'number', points: 1, answer: 40, tolerance: { abs: 0 },
            prompt: 'How many trees died? (write a number)',
            solution: '200 trees were planted and 160 are still alive: 200 − 160 = 40 trees died.' },
          { id: '1e', kind: 'open', points: 2,
            prompt: 'What problem did the students meet in March, and how did they solve it? (2–3 sentences)',
            criteria: [
              { label: 'I said that goats ate some of the young trees', points: 1 },
              { label: 'I said that the students built small fences with sticks to protect the trees', points: 1 },
            ],
            solution: 'Model: “In March, goats ate some of the young trees and they died. To protect the other trees, the students built small fences with sticks around them.”' },
        ],
      },
      {
        title: 'Part B – Language use (6 marks)',
        items: [
          { id: '2a', kind: 'text', points: 1, accepted: ['planted'],
            prompt: 'Put the verb in brackets in the correct form: “Last year, the club ___ (plant) many trees.”',
            solution: 'Simple past (“last year”), regular verb: “planted”.' },
          { id: '2b', kind: 'text', points: 1, accepted: ['have planted', 'have already planted'],
            prompt: 'Put the verb in the correct form: “We ___ (plant) two hundred trees since September.”',
            solution: 'Present perfect with “since”: “We have planted two hundred trees since September.”' },
          { id: '2c', kind: 'choice', points: 1,
            prompt: 'Choose the correct word: “The students built fences ___ protect the trees.”',
            options: ['to', 'for', 'because', 'so'], correct: [0],
            solution: 'Purpose with a verb: “to + infinitive” → “to protect the trees”.' },
          { id: '2d', kind: 'choice', points: 1,
            prompt: 'Choose the correct reported speech: Moussa said, “Our school will be the greenest.”',
            options: ['Moussa said that their school would be the greenest.', 'Moussa said that our school will be the greenest.', 'Moussa said their school is the greenest.', 'Moussa told that their school would be the greenest.'], correct: [0],
            solution: 'Reported speech after a past verb: “will” becomes “would” and “our” becomes “their”.' },
          { id: '2e', kind: 'text', points: 1, accepted: ['cold', 'cool'],
            prompt: 'Give the opposite of “hot” in “the sun was very hot”.',
            solution: 'The opposite of “hot” is “cold” (also accepted: “cool”).' },
          { id: '2f', kind: 'choice', points: 1,
            prompt: 'Choose the correct superlative: “Our school will be ___ school in the North Region.”',
            options: ['the greenest', 'the most green', 'greener', 'the more green'], correct: [0],
            solution: 'Short adjective: green → greener → the greenest.' },
        ],
      },
      {
        title: 'Part C – Writing (8 marks)',
        items: [
          { id: '3a', kind: 'open', points: 8,
            prompt: 'Write a short speech (about 120 words) that you will read to your classmates to convince them to protect the environment of your school.',
            criteria: [
              { label: 'Speech format: greeting of the audience (Dear classmates, …), introduction, closing (Thank you for listening)', points: 1.5 },
              { label: 'Content: at least three concrete actions (plant trees, do not throw rubbish, save water…) with reasons', points: 2.5 },
              { label: 'Grammar: correct tenses, imperative and modals (must, should, let’s)', points: 2 },
              { label: 'Vocabulary and spelling', points: 1 },
              { label: 'Length respected (about 120 words) and paragraphs', points: 1 },
            ],
            solution: 'Model outline: “Dear classmates, good morning. Today I want to talk about our school environment. First, we must stop throwing plastic bags everywhere: let’s use the dustbins. Second, we should plant trees because they give shade and stop the desert. Finally, we must not waste water … If we all do a little, our school will be beautiful and healthy. Thank you for listening.”' },
        ],
      },
    ],
  },

  // =====================================================================
  {
    slug: 'probatoire-francais-3', title: 'Probatoire C et D – Français – Sujet type n°3', exam: 'Probatoire', tracks: ['probatoire-c', 'probatoire-d'], subject: 'francais',
    durationMinutes: 180, source: SOURCE, instructions: INSTR_FR,
    exercises: [
      {
        title: 'Partie A – Compréhension et langue (5 points)',
        statement: TEXTE_SOLIDARITE,
        items: [
          { id: '1a', kind: 'choice', points: 1,
            prompt: 'Quelle idée reçue l’auteur discute-t-il au début du texte ?',
            options: ['La solidarité africaine serait en train de mourir', 'Les villes africaines seraient trop petites', 'Les tontines seraient interdites', 'Le téléphone serait trop cher'], correct: [0],
            solution: 'Première phrase : « On répète volontiers que la solidarité africaine se meurt ». L’auteur va nuancer cette opinion.' },
          { id: '1b', kind: 'choice', points: 1,
            prompt: 'Quel connecteur marque le passage de la concession à la thèse de l’auteur ?',
            options: ['Pourtant', 'Il est vrai que', 'Donc', 'Lors des'], correct: [0],
            solution: '« Il est vrai que » introduit la concession (ce que l’auteur accorde) ; « Pourtant » introduit sa thèse : la solidarité a changé de visage.' },
          { id: '1c', kind: 'choice', points: 1,
            prompt: 'Quelle figure de style trouve-t-on dans « la solidarité […] a changé de visage » ?',
            options: ['Une personnification', 'Une comparaison', 'Une hyperbole', 'Une antithèse'], correct: [0],
            solution: 'On attribue un « visage » (trait humain) à une notion abstraite : c’est une personnification.' },
          { id: '1d', kind: 'open', points: 2,
            prompt: 'Explique la dernière phrase : « non pas l’assistance qui rend dépendant, mais l’appui qui rend autonome ».',
            criteria: [
              { label: 'J’ai expliqué l’opposition entre donner sans cesse (assistance) et aider à se prendre en charge (appui)', points: 1 },
              { label: 'J’ai relié cette idée au poids qui pèse sur ceux qui ont « réussi » et j’ai donné un exemple (financer une formation plutôt que des dépenses quotidiennes)', points: 1 },
            ],
            solution: 'L’auteur oppose deux formes d’entraide : l’assistance permanente, qui épuise celui qui donne et maintient celui qui reçoit dans la dépendance, et l’appui ponctuel qui permet à l’autre de devenir autonome (payer un apprentissage, aider à lancer un petit commerce). C’est sa proposition pour une solidarité moderne et durable.' },
        ],
      },
      {
        title: 'Partie B – Résumé (5 points)',
        items: [
          { id: '2a', kind: 'open', points: 5,
            prompt: 'Résume ce texte au quart de sa longueur, soit environ 50 mots (marge de ± 10 %). Indique le nombre de mots à la fin.',
            criteria: [
              { label: 'La concession est reprise : l’exode rural, la ville et la crise affaiblissent la solidarité', points: 1.5 },
              { label: 'La thèse est reprise : la solidarité subsiste sous d’autres formes (associations, transferts d’argent, contributions)', points: 1.5 },
              { label: 'La conclusion est reprise : repenser l’entraide pour rendre autonome', points: 1 },
              { label: 'Nombre de mots respecté (45 à 55), reformulation personnelle, énonciation de l’auteur conservée', points: 1 },
            ],
            solution: 'Résumé possible (50 mots) : « Certes, l’exode rural, la vie urbaine et la crise ont affaibli l’entraide traditionnelle et laissé des vieillards seuls. Mais la solidarité survit autrement : associations villageoises, transferts d’argent, contributions lors des événements familiaux. Elle épuise cependant ceux qui ont réussi. Il faut donc privilégier une aide qui rend autonome. » (environ 50 mots, en comptant « l’exode » pour deux mots)' },
        ],
      },
      {
        title: 'Partie C – Discussion (10 points)',
        items: [
          { id: '3a', kind: 'open', points: 10,
            prompt: 'Sujet : « La solidarité familiale est-elle une chance ou un fardeau pour celui qui a réussi ? » Tu discuteras cette question en t’appuyant sur des exemples précis.',
            criteria: [
              { label: 'Introduction : amorce, sujet posé, problématique, annonce du plan', points: 1.5 },
              { label: 'Première partie : la solidarité est une chance (sécurité, réseau, reconnaissance, valeurs) avec exemples', points: 2.5 },
              { label: 'Deuxième partie : elle peut devenir un fardeau (sollicitations, parasitisme, frein à l’épargne et à l’investissement) avec exemples', points: 2.5 },
              { label: 'Conclusion : bilan nuancé et position personnelle argumentée', points: 1.5 },
              { label: 'Expression correcte, connecteurs logiques, paragraphes', points: 2 },
            ],
            solution: 'Plan dialectique possible. I. Une chance : la famille a souvent financé les études ; elle offre un filet de sécurité en cas de maladie ou de chômage ; aider est une source de fierté et de reconnaissance sociale. II. Un fardeau : les demandes incessantes empêchent d’épargner ou d’investir ; certains parents comptent uniquement sur le « fils qui a réussi » ; cela peut créer tensions et culpabilité. Conclusion : la solidarité reste une richesse si elle est organisée (aide ciblée, formation, projets générateurs de revenus) plutôt que subie.' },
        ],
      },
    ],
  },

  // =====================================================================
  {
    slug: 'bac-francais-3', title: 'Baccalauréat – Français – Sujet type n°3', exam: 'Baccalauréat', tracks: ['bac-a4', 'bac-c', 'bac-d'], subject: 'francais',
    durationMinutes: 240, source: SOURCE, instructions: INSTR_FR,
    exercises: [
      {
        title: 'Partie A – Culture littéraire (4 points)',
        items: [
          { id: '1a', kind: 'choice', points: 1,
            prompt: 'Le roman épistolaire Une si longue lettre (1979) est l’œuvre de :',
            options: ['Mariama Bâ', 'Aminata Sow Fall', 'Calixthe Beyala', 'Ken Bugul'], correct: [0],
            solution: 'Mariama Bâ (Sénégal) : Ramatoulaye écrit à son amie Aïssatou après la mort de son mari ; le roman dénonce la polygamie et les injustices faites aux femmes.' },
          { id: '1b', kind: 'choice', points: 1,
            prompt: 'Dans L’Aventure ambiguë (1961) de Cheikh Hamidou Kane, Samba Diallo est déchiré entre :',
            options: ['L’école occidentale et la tradition islamique de son pays', 'La ville et la campagne', 'Deux femmes', 'Le Cameroun et le Sénégal'], correct: [0],
            solution: 'Envoyé à « l’école nouvelle » puis à Paris, Samba Diallo perd peu à peu la foi et l’harmonie de son enfance : c’est le drame de l’acculturation.' },
          { id: '1c', kind: 'choice', points: 1,
            prompt: 'Le Fils d’Agatha Moudio (1967), roman situé dans un village de pêcheurs près de Douala, a été écrit par :',
            options: ['Francis Bebey', 'Mongo Beti', 'René Philombe', 'Ferdinand Oyono'], correct: [0],
            solution: 'Francis Bebey, écrivain et musicien camerounais ; le roman a reçu le Grand prix littéraire de l’Afrique noire en 1968.' },
          { id: '1d', kind: 'choice', points: 1,
            prompt: 'Un texte où le narrateur ne sait que ce que sait un personnage, et voit le monde à travers lui, adopte une focalisation :',
            options: ['Interne', 'Zéro (omnisciente)', 'Externe', 'Dramatique'], correct: [0],
            solution: 'Focalisation interne : le récit est filtré par la conscience d’un personnage (ses perceptions, ses pensées).' },
        ],
      },
      {
        title: 'Partie B – Questions sur le texte (6 points)',
        statement: TEXTE_TRAIN,
        items: [
          { id: '2a', kind: 'choice', points: 1,
            prompt: 'Quelle est la focalisation dominante de ce texte ?',
            options: ['Interne (le point de vue d’Aïcha)', 'Externe', 'Zéro', 'Aucune'], correct: [0],
            solution: 'On voit par les yeux d’Aïcha (« Aïcha colla son front contre la vitre. Les maisons défilèrent… ») et on accède à ses sensations (« crut entendre ») : focalisation interne.' },
          { id: '2b', kind: 'choice', points: 1,
            prompt: '« les maisons […] serrées comme des écoliers en rang » est :',
            options: ['Une comparaison', 'Une métaphore', 'Une métonymie', 'Une litote'], correct: [0],
            solution: 'Rapprochement avec un outil de comparaison (« comme ») : c’est une comparaison.' },
          { id: '2c', kind: 'choice', points: 1,
            prompt: '« jusqu’à ce que la forêt avale tout » est :',
            options: ['Une personnification (métaphore)', 'Une comparaison', 'Une antithèse', 'Un euphémisme'], correct: [0],
            solution: 'La forêt est présentée comme un être vivant qui « avale » : métaphore personnifiante, qui traduit la puissance de la nature.' },
          { id: '2d', kind: 'choice', points: 1,
            prompt: 'Quels sens sont sollicités dans la description du compartiment ? (plusieurs réponses)',
            options: ['L’odorat', 'L’ouïe', 'La vue', 'Le goût'], correct: [0, 1, 2],
            solution: 'Odorat (« sentait l’arachide grillée et la sueur »), ouïe (le vieillard « ronflait », le bébé « pleurait ») et vue (la commerçante « comptait » ses billets). Le goût n’est pas sollicité.' },
          { id: '2e', kind: 'open', points: 2,
            prompt: 'Quel sens donnes-tu à la dernière phrase du texte ?',
            criteria: [
              { label: 'J’ai relevé la métaphore du « cœur immense du pays » (le bruit des roues comparé à des battements)', points: 1 },
              { label: 'J’ai expliqué que ce voyage révèle à Aïcha son appartenance au pays : départ solitaire, mais naissance d’un sentiment national', points: 1 },
            ],
            solution: 'Le bruit régulier des roues devient, par métaphore, le battement du « cœur » du Cameroun. Le voyage, d’abord vécu comme une séparation douloureuse, se transforme en découverte : Aïcha prend conscience qu’elle appartient à ce pays immense et divers qu’elle ne connaît pas encore. Le récit de départ devient un récit initiatique.' },
        ],
      },
      {
        title: 'Partie C – Commentaire composé (10 points)',
        items: [
          { id: '3a', kind: 'open', points: 10,
            prompt: 'Fais le commentaire composé de ce texte. Tu pourras montrer, par exemple, comment l’auteur fait de ce départ un moment à la fois douloureux et initiatique.',
            criteria: [
              { label: 'Introduction : situation du texte, idée générale, annonce des deux axes', points: 1.5 },
              { label: 'Premier axe : la douleur de la séparation (le foulard jaune qui s’éloigne, la lettre-talisman, la solitude, le « gémissement » du train), avec citations analysées', points: 3 },
              { label: 'Deuxième axe : un voyage initiatique (le paysage qui change, la nuit-rideau, la découverte du pays, la dernière phrase), avec citations analysées', points: 3 },
              { label: 'Conclusion : bilan et ouverture', points: 1 },
              { label: 'Expression correcte, citations intégrées, procédés nommés ET interprétés', points: 1.5 },
            ],
            solution: 'Plan possible. I. Un départ douloureux : a) l’image de la mère, réduite à une « minuscule tache de soleil » (antithèse avec la « foule grise ») ; b) la lettre touchée « comme un talisman » : besoin de protection ; c) un train qui « gémit » : personnification de la tristesse. II. Un voyage initiatique : a) le paysage qui se transforme (comparaison des écoliers, forêt qui « avale tout ») : Aïcha quitte le monde connu ; b) la promiscuité du compartiment : le Cameroun populaire et divers, décrit par les sens ; c) la nuit « comme un rideau » et le « cœur immense du pays » : passage à l’âge adulte et naissance d’un sentiment d’appartenance. Conclusion : un texte bref qui mêle émotion et découverte ; ouverture sur le thème du voyage dans L’Aventure ambiguë.' },
        ],
      },
    ],
  },

  // =====================================================================
  {
    slug: 'bac-philo-3', title: 'Baccalauréat – Philosophie – Sujet type n°3', exam: 'Baccalauréat', tracks: ['bac-a4', 'bac-c', 'bac-d'], subject: 'philosophie',
    durationMinutes: 240, source: SOURCE,
    instructions: 'Partie A : questions de connaissances. Partie B : rédige une dissertation complète sur ta feuille (ou dans la case), puis compare-la au corrigé indicatif et coche honnêtement le barème méthodologique.',
    exercises: [
      {
        title: 'Partie A – Connaissances philosophiques (6 points)',
        items: [
          { id: '1a', kind: 'choice', points: 1,
            prompt: '« Le moi n’est pas maître dans sa propre maison » : cette formule, qui affirme l’existence de l’inconscient psychique, est de :',
            options: ['Sigmund Freud', 'René Descartes', 'John Locke', 'Auguste Comte'], correct: [0],
            solution: 'Freud (Une difficulté de la psychanalyse, 1917) : après Copernic et Darwin, la psychanalyse inflige à l’homme une « blessure narcissique » ; une partie de sa vie psychique lui échappe.' },
          { id: '1b', kind: 'choice', points: 1,
            prompt: '« Les hommes se croient libres parce qu’ils ont conscience de leurs actions et ignorent les causes qui les déterminent » est une thèse de :',
            options: ['Baruch Spinoza', 'Jean-Paul Sartre', 'Emmanuel Kant', 'Épicure'], correct: [0],
            solution: 'Spinoza (Éthique ; lettre à Schuller) : le libre arbitre est une illusion née de l’ignorance des causes ; la vraie liberté est la connaissance de la nécessité.' },
          { id: '1c', kind: 'choice', points: 1,
            prompt: 'Selon Descartes (Discours de la méthode), la science et la technique doivent nous rendre :',
            options: ['« comme maîtres et possesseurs de la nature »', '« condamnés à être libres »', '« des roseaux pensants »', '« des animaux politiques »'], correct: [0],
            solution: 'Descartes, Discours de la méthode, VIe partie : la connaissance de la nature permet de la mettre au service de l’homme (santé, confort).' },
          { id: '1d', kind: 'choice', points: 1,
            prompt: 'Quel philosophe béninois a critiqué l’« ethnophilosophie » dans Sur la « philosophie africaine » (1976) ?',
            options: ['Paulin Hountondji', 'Marcien Towa', 'Léopold Sédar Senghor', 'Placide Tempels'], correct: [0],
            solution: 'Hountondji y définit la philosophie africaine comme l’ensemble des textes écrits par des Africains et qualifiés par eux de philosophiques : elle est une œuvre individuelle et critique, non une vision du monde collective.' },
          { id: '1e', kind: 'choice', points: 1,
            prompt: 'Le mythe de Prométhée, qui vole le feu aux dieux pour le donner aux hommes, est raconté par Platon dans :',
            options: ['Le Protagoras', 'La République (allégorie de la caverne)', 'Le Banquet', 'L’Apologie de Socrate'], correct: [0],
            solution: 'Dans le Protagoras, Prométhée donne aux hommes, démunis par nature, le feu et les arts (la technique) ; Zeus leur donnera ensuite la justice et la pudeur pour vivre ensemble.' },
          { id: '1f', kind: 'choice', points: 1,
            prompt: '« Science sans conscience n’est que ruine de l’âme » est une formule de :',
            options: ['François Rabelais', 'Blaise Pascal', 'Voltaire', 'Montaigne'], correct: [0],
            solution: 'Rabelais (Pantagruel, 1532), lettre de Gargantua à son fils : le savoir doit s’accompagner d’une exigence morale. La formule est souvent citée à propos de la technique.' },
        ],
      },
      {
        title: 'Partie B – Dissertation (14 points)',
        items: [
          { id: '2a', kind: 'open', points: 14,
            prompt: 'Sujet : « La technique libère-t-elle l’homme ? »',
            criteria: dissertationPhilo([
              'la technique libère l’homme des contraintes naturelles (Prométhée dans le Protagoras ; Descartes : « maîtres et possesseurs de la nature » ; exemples : médecine, machines, téléphone)',
              'la technique peut asservir : dépendance, aliénation du travailleur à la machine (Marx), destruction de l’environnement, armes, surveillance',
              'la technique n’est ni bonne ni mauvaise en soi : tout dépend de la finalité que l’homme lui donne (Rabelais : « science sans conscience… » ; éthique, Hans Jonas et le principe de responsabilité)',
            ]),
            solution: 'Corrigé indicatif. Introduction : du forage au téléphone portable, la technique transforme nos vies ; mais l’homme reste-t-il maître de ses outils ? Problématique : la technique, faite pour affranchir l’homme de la nature, ne crée-t-elle pas de nouvelles servitudes ? I. La technique libère : l’homme, démuni par nature, survit grâce à elle (Protagoras) ; elle diminue la peine et la maladie (Descartes) ; elle fait gagner du temps pour la culture et les loisirs. II. Mais elle peut asservir : l’ouvrier soumis au rythme de la machine (Marx) ; la dépendance aux écrans ; les catastrophes écologiques et la bombe atomique. III. Dépassement : la technique est un moyen ; elle libère quand elle est guidée par une réflexion morale et politique (Rabelais ; Jonas : agir de façon que les effets de notre action soient compatibles avec la permanence d’une vie humaine authentique). Conclusion : la technique offre une liberté possible, que seule la conscience transforme en liberté réelle.' },
        ],
      },
    ],
  },
]
