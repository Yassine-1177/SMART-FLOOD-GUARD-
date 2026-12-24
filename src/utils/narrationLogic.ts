import { PartId, SceneId } from '../data/projectData';

export type VoicePresetId = 'zephyr' | 'puck' | 'kore';

export interface VoicePreset {
  id: VoicePresetId;
  voice: 'Zephyr' | 'Puck' | 'Kore';
  label: string;
  shortLabel: string;
  description: string;
  gender: 'female' | 'male';
  style: string;
  localRate: number;
  localPitch: number;
}

export const VOICE_PRESETS: readonly VoicePreset[] = [
  {
    id: 'zephyr',
    voice: 'Zephyr',
    label: 'Voix féminine vive & claire (fr-FR)',
    shortLabel: 'Claire & vive',
    description: 'Présentatrice keynote dynamique, diction cristalline et ton enthousiaste.',
    gender: 'female',
    style:
      'Présentatrice française de France lors d’un lancement technologique captivant. Voix féminine lumineuse, dynamique, souriante et très claire. Articulation cristalline sur chaque mot, rythme vivant et énergique sans précipitation, intonations expressives et variées comme une animatrice de conférence scientifique moderne. Aucun ton monotone ni endormi.',
    localRate: 1.06,
    localPitch: 1.06,
  },
  {
    id: 'puck',
    voice: 'Puck',
    label: 'Voix masculine dynamique (fr-FR)',
    shortLabel: 'Lancement',
    description: 'Animateur de lancement tech, voix percutante, claire et entraînante.',
    gender: 'male',
    style:
      'Présentateur français de France dynamique et charismatique pour un lancement produit tech. Voix claire, vive, énergique et motivante, articulation nette, rythme fluide et rythmé avec de vraies variations d’intonation. Aucun ton plat, lent ni monotone.',
    localRate: 1.06,
    localPitch: 1.0,
  },
  {
    id: 'kore',
    voice: 'Kore',
    label: 'Voix féminine posée & claire (fr-FR)',
    shortLabel: 'Posée',
    description: 'Voix documentaire chaleureuse, assurée et limpide.',
    gender: 'female',
    style:
      'Présentatrice scientifique française de France. Voix féminine chaleureuse, assurée et limpide. Articulation très nette, rythme naturel et engagé avec des accents d’intention clairs devant un jury. Ton vivant et captivant, jamais monocorde.',
    localRate: 1.0,
    localPitch: 1.02,
  },
];

export const DEFAULT_VOICE_PRESET_ID: VoicePresetId = 'zephyr';

export function getVoicePreset(id: VoicePresetId): VoicePreset {
  return VOICE_PRESETS.find((p) => p.id === id) ?? VOICE_PRESETS[0];
}

/**
 * Scripts dynamiques, clairs et rythmés — pensés pour une présentation
 * de lancement captivante devant un jury, sans lourdeur ni ton monotone.
 */
export const SCENE_NARRATION: Record<SceneId, string> = {
  intro:
    'Bonjour à toutes et à tous ! Découvrez Smart Flood Guard ! Chaque année, la montée brutale des eaux surprend des rues et des quartiers entiers. Quand le danger arrive vite, chaque seconde compte ! Voici notre système intelligent de détection et d’alerte contre les inondations.',
  problematique:
    'Le constat est frappant ! Face à la montée soudaine des eaux, les pertes humaines et matérielles s’aggravent faute d’alerte précoce. Le long des trottoirs et des routes, le niveau peut grimper en quelques instants ! Il nous faut donc une surveillance continue, lisible, capable d’anticiper le danger.',
  solution:
    'Notre réponse ? Un système autonome, simple et redoutablement efficace ! Smart Flood Guard détecte l’eau à trois hauteurs clés, affiche aussitôt le niveau de risque par voyants lumineux, et déclenche une alerte sonore dès que le seuil critique est atteint !',
  alerts:
    'Regardez comme la lecture du risque est instantanée ! En vert, tout est normal : la voie est sûre. En orange, attention : la pré-alerte signale une montée intermédiaire ! En rouge, danger imminent : le buzzer retentit aussitôt pour avertir tout le monde à proximité !',
  showcase:
    'Voici Smart Flood Guard en trois dimensions, fidèle à nos deux fiches techniques ! À l’avant : le buzzer et les trois LED. Sur la colonne : nos trois capteurs d’eau. Et à l’arrière : le support principal, le support de colonne et ses quatre vis. Cliquez sur n’importe quel composant pour l’explorer !',
  explore:
    'Passons en mode exploration ! Vous retrouvez ici les dix catégories de composants du dispositif, soit vingt et une pièces au total. Cliquez directement sur une pièce du modèle, ou sur son repère dans la liste, pour zoomer dessus et découvrir son rôle exact !',
  exploded:
    'En vue éclatée, les vingt et une pièces se séparent dans leur ordre logique d’assemblage ! D’abord les vis et les capteurs, puis les joints toriques, le buzzer et les trois LED. Suivent les supports de capteur, le support de colonne, la colonne, le boîtier de commande et enfin le support principal !',
  wiring:
    'Zoomons maintenant à l’intérieur du système électronique sur la carte Arduino Uno ! Les trois capteurs d’eau envoient leur signal vers les entrées numériques huit, neuf et dix. Les sorties onze, douze et treize pilotent respectivement les LED verte, orange et rouge, et la broche sept commande le buzzer en situation de danger. Chaque fil correspond exactement au programme Arduino qui suit !',
  arduino:
    'Côté logique Arduino, tout est strictement fidèle à nos captures ! Trois entrées : les broches huit, neuf et dix. Quatre sorties : les broches onze, douze, treize et sept. Aucun câblage physique non représenté n’a été ajouté. À chaque boucle, les quatre sorties repassent à bas. Puis trois tests s’enchaînent : broche huit seule à un, la sortie onze passe à haut ! Broches huit et neuf à un, la sortie douze passe à haut ! Et les trois broches huit, neuf et dix à un : les sorties treize et sept s’activent ensemble !',
  simulation:
    'Testons maintenant le principe en direct ! Faites monter l’eau dans le réservoir : les capteurs réagissent l’un après l’autre, les LED passent du vert à l’orange puis au rouge, et le buzzer s’active au seuil critique ! Par confort, le son du buzzer reste coupé par défaut.',
  conclusion:
    'En résumé : Smart Flood Guard combine une mécanique lisible, une logique graduée et une alerte immédiate ! Un projet de technologie présenté par Hancha Yassine, en classe de première année secondaire, au L P A. Anticiper le danger, protéger les vies.',
};

/**
 * Explications vocales dynamiques, précises et uniques pour chacune des
 * 10 catégories de composants du modèle (fidèles aux feuilles 1 et 2).
 */
export const COMPONENT_NARRATION: Record<PartId, string> = {
  buzzer:
    'Voici le buzzer, repère numéro un ! Placé en haut à droite sur la face avant du boîtier, c’est notre alerte sonore. Dès que l’eau atteint le niveau critique rouge, il émet un signal sonore puissant pour prévenir immédiatement les personnes autour, même sans regarder les voyants !',
  leds:
    'Vous voyez ici les trois LED, repère numéro deux ! Alignées en bas de la face avant du boîtier, elles rendent le niveau de risque visible en un instant : vert pour normal, orange pour pré-alerte, et rouge pour danger imminent ! Impossible de se tromper au premier coup d’œil.',
  controlBox:
    'Voici le boîtier de commande, repère numéro trois ! Installé au sommet de la colonne, c’est l’enveloppe principale du système. Il réunit le buzzer et les trois LED à l’avant, et accueille la fixation de la colonne à l’arrière. À noter : les fiches techniques ne détaillent pas les composants électroniques internes.',
  column:
    'Voici la colonne, repère numéro quatre ! Placée verticalement sous le boîtier, face à la route ou au trottoir, elle porte les trois étages de détection sur sa face avant. C’est elle qui suit la montée de l’eau, palier après palier !',
  sensorSupports:
    'Vous avez cliqué sur les supports de capteur, repère numéro cinq ! Ces trois pièces superposées maintiennent solidement chaque capteur d’eau à sa hauteur précise — basse, intermédiaire ou haute — pour des mesures fiables et régulières.',
  waterSensors:
    'Voici les capteurs d’eau, repère numéro six ! Au nombre de trois, ils sont logés dans leurs supports le long de la colonne. Ils détectent l’arrivée et la montée de l’eau à chaque palier pour déclencher l’alerte exacte : normale, pré-alerte ou danger imminent !',
  oRings:
    'Ce sont les joints toriques, repère numéro sept, mis en valeur dans le détail A de la première fiche ! Chacun des trois joints entoure un capteur d’eau. Leur mission est essentielle : garantir l’étanchéité autour du logement et bien maintenir le capteur face à l’humidité !',
  mainSupport:
    'Voici le support principal, repère numéro huit ! C’est le grand montant vertical visible de profil, à l’arrière du dispositif. C’est la colonne vertébrale de la structure : il soutient à la fois le boîtier de commande et la colonne sur toute leur hauteur !',
  columnSupport:
    'Vous observez le support de colonne, repère numéro neuf, détaillé sur la vue arrière de la deuxième fiche ! Avec sa platine carrée, son collier cylindrique et son étrier en U, il assure une liaison mécanique solide entre la colonne et l’arrière du boîtier de commande.',
  screws:
    'Enfin, voici les vis cylindriques à tête fendue, repère numéro dix ! Il y en a quatre, placées aux quatre angles de la platine du support de colonne, à l’arrière du boîtier. Elles assurent une fixation robuste et durable entre le support de colonne et le boîtier de commande !',
};

export interface VoiceLike {
  name: string;
  lang: string;
  localService?: boolean;
  default?: boolean;
}

const FEMALE_HINT_REGEX =
  /\b(denise|vivienne|amelie|amélie|aurelie|aurélie|julie|marie|celine|céline|claire|virginie|sophie|chloe|chloé|lea|léa|elodie|élodie|audrey|camille|brigitte|charlotte|hortense|celeste|céleste|eloise|éloïse|margaux|pauline|lucie|sarah|eva|emma|coralie|female|femme|google français)\b/i;

const MALE_HINT_REGEX =
  /\b(henri|thomas|remy|rémy|paul|nicolas|antoine|mathieu|claude|jean|pierre|jacques|male|homme|alain|jerome|jérôme|laurent|olivier|sebastien|sébastien|bernard|yves|denis|guillaume|alexandre|david|luc|marc)\b/i;

const NATURAL_HINT_REGEX = /\b(natural|neural|online|premium|enhanced|google|microsoft|apple)\b/i;

/**
 * Selects the most natural French voice available in browser SpeechSynthesis
 * (defaults to female fr-FR neural voices for maximum clarity and liveliness).
 */
export function pickBestFrenchVoice<T extends VoiceLike>(
  voices: readonly T[],
  preferredGender: 'female' | 'male' = 'female'
): T | null {
  if (!voices.length) return null;

  let best: T | null = null;
  let bestScore = -1000;

  for (const voice of voices) {
    const langLower = (voice.lang || '').toLowerCase();
    if (!langLower.startsWith('fr')) continue;

    let score = 0;
    if (langLower === 'fr-fr' || langLower === 'fr_fr') score += 50;
    else score += 20;

    if (NATURAL_HINT_REGEX.test(voice.name)) score += 32;
    if (preferredGender === 'female') {
      if (FEMALE_HINT_REGEX.test(voice.name)) score += 40;
      if (MALE_HINT_REGEX.test(voice.name)) score -= 35;
    } else {
      if (MALE_HINT_REGEX.test(voice.name)) score += 40;
      if (FEMALE_HINT_REGEX.test(voice.name)) score -= 25;
    }
    if (voice.default) score += 2;

    if (score > bestScore) {
      bestScore = score;
      best = voice;
    }
  }

  return best;
}

/**
 * Splits a narration script cleanly into short natural subtitle cues.
 */
export function splitNarrationIntoPhrases(text: string): string[] {
  const cleaned = text.trim().replace(/\s+/g, ' ');
  if (!cleaned) return [];
  const raw = cleaned.match(/[^.!?]+[.!?]?/g) ?? [cleaned];
  return raw.map((s) => s.trim()).filter(Boolean);
}
