import { PartId, SceneId } from '../data/projectData';
import { getNextScene } from './floodLogic';

export type AppEdition = 'original' | 'enhanced';

export const EDITION_STORAGE_KEY = 'sfg_app_edition';

/** Exact presentation dwell duration (ms) per scene in optional Jury Auto-Presentation mode */
export const AUTO_PRESENT_DURATION_MS: Record<SceneId, number> = {
  intro: 6500,
  problematique: 8000,
  solution: 8000,
  alerts: 11200,
  showcase: 12000,
  explore: 9000,
  exploded: 8500,
  wiring: 10500,
  arduino: 11500,
  simulation: 10000,
  conclusion: 0, // stops gracefully at Conclusion
};

export interface ComponentExtraDetails {
  utility: string;
  interactions: string;
}

/**
 * Strictly grounded technical metadata derived solely from Worksheet 1 & Worksheet 2.
 * Zero undocumented wiring or invented internal electronics.
 */
export const COMPONENT_TECHNICAL_DETAILS: Record<PartId, ComponentExtraDetails> = {
  buzzer: {
    utility:
      "Avertit immédiatement par un signal sonore lorsqu'une crue critique atteint le niveau rouge (danger imminent), même si l'observateur ne regarde pas les LED.",
    interactions:
      "Logé sur la face avant du boîtier de commande (3). Dans la logique décrite, son déclenchement accompagne le seuil de danger imminent signalé par la LED rouge (2) et le capteur supérieur (6).",
  },
  leds: {
    utility:
      'Offrent une lecture visuelle immédiate de la progression du risque grâce à trois seuils distincts : vert (normal), orange (pré-alerte) et rouge (danger imminent).',
    interactions:
      "Intégrées en façade du boîtier de commande (3). Elles reflètent visuellement l'état détecté successivement par les trois capteurs d'eau (6) et précédent/accompagnent le buzzer (1) au seuil critique.",
  },
  controlBox: {
    utility:
      "Protège et regroupe en hauteur les éléments visibles de signalisation afin qu'ils restent lisibles au-dessus du niveau de l'eau montée le long de la colonne.",
    interactions:
      "Porte le buzzer (1) et les trois LED (2) à l'avant, repose au-dessus de la colonne (4), et se fixe à l'arrière au support de colonne (9) par les quatre vis cylindriques fendues (10), devant le support principal (8).",
  },
  column: {
    utility:
      'Matérialise la hauteur de surveillance le long de laquelle on distingue trois niveaux de détection successifs.',
    interactions:
      'Reliée en partie haute au boîtier de commande (3) via le support de colonne (9), maintenue à l’arrière par le support principal (8), et équipée en façade des trois supports de capteur (5), joints toriques (7) et capteurs d’eau (6).',
  },
  sensorSupports: {
    utility:
      'Assurent le positionnement régulier et le maintien mécanique fixe de chaque niveau de mesure face à la montée de l’eau.',
    interactions:
      "Fixés verticalement sur la face avant de la colonne (4). Chaque support accueille un joint torique (7) et un capteur d'eau (6).",
  },
  waterSensors: {
    utility:
      "Détectent l'arrivée progressive de l'eau à trois hauteurs différentes (basse, intermédiaire et haute) pour permettre une alerte anticipée et graduée.",
    interactions:
      "Insérés dans les trois supports de capteur (5) avec leur joint torique (7) le long de la colonne (4). Leurs détections successives correspondent aux trois niveaux de signalisation portés par les LED (2) et le buzzer (1).",
  },
  oRings: {
    utility:
      "Contribuent à l'étanchéité et au maintien ajusté des capteurs dans leurs logements exposés à l'humidité et à l'eau.",
    interactions:
      "Interposés entre chaque support de capteur (5) et son capteur d'eau (6) selon le détail A de la fiche 1.",
  },
  mainSupport: {
    utility:
      "Assure la tenue verticale d'ensemble et la rigidité arrière du dispositif SMART FLOOD GUARD.",
    interactions:
      "Supporte le boîtier de commande (3) et la colonne (4) sur toute la hauteur depuis l'arrière, en cohérence avec le support de colonne (9).",
  },
  columnSupport: {
    utility:
      "Garantit une liaison mécanique robuste entre le dos du boîtier de commande et l'extrémité haute de la colonne.",
    interactions:
      "Plaqué à l'arrière du boîtier de commande (3), immobilisé par les quatre vis cylindriques à tête fendue (10), et coiffant l'arrière supérieur de la colonne (4).",
  },
  screws: {
    utility:
      'Assurent le serrage démontable et fiable de la platine de fixation arrière sans jeu mécanique.',
    interactions:
      "Traversent les quatre angles du support de colonne (9) pour le solidariser au dos du boîtier de commande (3).",
  },
};

export function resolveInitialEdition(
  search: string,
  storedValue: string | null
): AppEdition {
  try {
    const params = new URLSearchParams(search);
    const param = params.get('edition');
    if (param === 'original' || param === 'enhanced') return param;
  } catch {
    // Ignore malformed query strings
  }
  if (storedValue === 'original' || storedValue === 'enhanced') {
    return storedValue;
  }
  return 'enhanced';
}

export function getNextEdition(current: AppEdition): AppEdition {
  return current === 'enhanced' ? 'original' : 'enhanced';
}

export function getAutoPresentNextScene(current: SceneId): SceneId | null {
  if (current === 'conclusion') return null;
  return getNextScene(current);
}

export function getComponentTechnicalDetails(
  partId: PartId
): ComponentExtraDetails {
  return COMPONENT_TECHNICAL_DETAILS[partId];
}
