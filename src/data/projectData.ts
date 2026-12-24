export type SceneId =
  | 'intro'
  | 'problematique'
  | 'solution'
  | 'alerts'
  | 'showcase'
  | 'explore'
  | 'exploded'
  | 'wiring'
  | 'arduino'
  | 'simulation'
  | 'conclusion';

export type CameraPresetId =
  | 'perspective'
  | 'front'
  | 'profileLeft'
  | 'profileRight'
  | 'rear'
  | 'boxCloseUp'
  | 'buzzerCloseUp'
  | 'ledsCloseUp'
  | 'sensorsCloseUp'
  | 'mainSupportCloseUp'
  | 'exploded';

export type AlertLevel = 'normal' | 'alert' | 'danger';

export type PartId =
  | 'buzzer'
  | 'leds'
  | 'controlBox'
  | 'column'
  | 'sensorSupports'
  | 'waterSensors'
  | 'oRings'
  | 'mainSupport'
  | 'columnSupport'
  | 'screws';

export interface NomenclatureItem {
  id: PartId;
  number: number; // Exact reference number (1..10) from Worksheet 2
  name: string;
  sheetSpelling: string;
  quantity: number;
  role: string;
  location: string;
  note?: string;
  cameraOffset: [number, number, number];
  cameraTarget: [number, number, number];
}

export interface SceneDefinition {
  id: SceneId;
  number: string;
  shortLabel: string;
  title: string;
  subtitle: string;
}

export const PROJECT_IDENTITY = {
  title: 'SMART FLOOD GUARD',
  subtitle: 'Système intelligent de détection et d’alerte contre les inondations',
  slogan: 'ANTICIPER LE DANGER, PROTÉGER LES VIES.',
  studentName: 'HANCHA YASSINE',
  classCode: '1S9',
  classLabel: '1ère année secondaire',
  school: 'LPA',
  discipline: 'Projet scolaire de technologie',
} as const;

export const ORIGINAL_SHEET_PATHS = {
  sheet1: '/assets/aistudio/Image_ChatGPT_22_d_c._2026__15_16_27_2bffa43c.jpg',
  sheet2: '/assets/aistudio/Image_ChatGPT_22_d_c._2026__15_16_32_a2fc740a.jpg',
  arduino1: '/assets/aistudio/Image_ChatGPT_22_d_c._2026__18_11_25_4c1e69ae.png',
  arduino2: '/assets/aistudio/Image_ChatGPT_22_d_c._2026__18_11_27_410a6b2c.png',
} as const;

export interface ArduinoCondition {
  id: 'normal' | 'alert' | 'danger';
  title: string;
  badge: string;
  accentHex: string;
  softBg: string;
  borderHex: string;
  textHex: string;
  inputs: { pin8: 0 | 1; pin9: 0 | 1; pin10: 0 | 1 };
  outputs: { pin11: 0 | 1; pin12: 0 | 1; pin13: 0 | 1; pin7: 0 | 1 };
  blockCondition: string;
  note: string;
}

/** Exact logical pin definitions transcribed strictly from the two uploaded Arduino/mBlock photos */
export const ARDUINO_PINS = {
  inputs: [
    { pin: 8, mode: 'INPUT', label: 'Entrée broche 8' },
    { pin: 9, mode: 'INPUT', label: 'Entrée broche 9' },
    { pin: 10, mode: 'INPUT', label: 'Entrée broche 10' },
  ],
  outputs: [
    { pin: 11, mode: 'OUTPUT', label: 'Sortie broche 11', activeOn: 'Condition 1' },
    { pin: 12, mode: 'OUTPUT', label: 'Sortie broche 12', activeOn: 'Condition 2' },
    { pin: 13, mode: 'OUTPUT', label: 'Sortie broche 13', activeOn: 'Condition 3' },
    { pin: 7, mode: 'OUTPUT', label: 'Sortie broche 7', activeOn: 'Condition 3' },
  ],
} as const;

export interface ArduinoWiringConnection {
  id: string;
  component: string;
  refNumber: string;
  componentPin: string;
  arduinoPin: string;
  direction: 'INPUT' | 'OUTPUT';
  wireColor: string;
  wireColorLabel: string;
  role: string;
  activeConditions: readonly (0 | 1 | 2)[];
}

/**
 * Verified pin-to-component mapping aligned strictly with ARDUINO_PINS
 * (inputs D8, D9, D10; outputs D11, D12, D13, D7) from Photos 1 & 2.
 * Zero pin conflicts: 7 unique digital pins on Arduino Uno R3.
 */
export const ARDUINO_WIRING_CONNECTIONS: readonly ArduinoWiringConnection[] = [
  {
    id: 'sensor-low',
    component: 'Capteur d’eau bas',
    refNumber: 'Rep. 6',
    componentPin: 'S (Signal) · +5V · GND',
    arduinoPin: 'D8',
    direction: 'INPUT',
    wireColor: '#38BDF8',
    wireColorLabel: 'Cyan',
    role: 'Détecte le 1er palier d’eau (condition 8=1).',
    activeConditions: [0, 1, 2],
  },
  {
    id: 'sensor-mid',
    component: 'Capteur d’eau intermédiaire',
    refNumber: 'Rep. 6',
    componentPin: 'S (Signal) · +5V · GND',
    arduinoPin: 'D9',
    direction: 'INPUT',
    wireColor: '#0EA5E9',
    wireColorLabel: 'Bleu clair',
    role: 'Détecte le palier de pré-alerte (condition 8=1, 9=1).',
    activeConditions: [1, 2],
  },
  {
    id: 'sensor-high',
    component: 'Capteur d’eau haut',
    refNumber: 'Rep. 6',
    componentPin: 'S (Signal) · +5V · GND',
    arduinoPin: 'D10',
    direction: 'INPUT',
    wireColor: '#818CF8',
    wireColorLabel: 'Indigo',
    role: 'Détecte le seuil critique (condition 8=1, 9=1, 10=1).',
    activeConditions: [2],
  },
  {
    id: 'led-green',
    component: 'LED Verte',
    refNumber: 'Rep. 2',
    componentPin: 'Anode + (220 Ω) · Cathode −',
    arduinoPin: 'D11',
    direction: 'OUTPUT',
    wireColor: '#22C55E',
    wireColorLabel: 'Vert',
    role: 'Signal normal : HAUT quand 8=1, 9=0, 10=0.',
    activeConditions: [0],
  },
  {
    id: 'led-orange',
    component: 'LED Orange',
    refNumber: 'Rep. 2',
    componentPin: 'Anode + (220 Ω) · Cathode −',
    arduinoPin: 'D12',
    direction: 'OUTPUT',
    wireColor: '#F97316',
    wireColorLabel: 'Orange',
    role: 'Pré-alerte : HAUT quand 8=1, 9=1, 10=0.',
    activeConditions: [1],
  },
  {
    id: 'led-red',
    component: 'LED Rouge',
    refNumber: 'Rep. 2',
    componentPin: 'Anode + (220 Ω) · Cathode −',
    arduinoPin: 'D13',
    direction: 'OUTPUT',
    wireColor: '#EF4444',
    wireColorLabel: 'Rouge',
    role: 'Danger imminent : HAUT quand 8=1, 9=1, 10=1.',
    activeConditions: [2],
  },
  {
    id: 'buzzer-main',
    component: 'Buzzer',
    refNumber: 'Rep. 1',
    componentPin: 'Borne + (Signal) · Borne −',
    arduinoPin: 'D7',
    direction: 'OUTPUT',
    wireColor: '#FACC15',
    wireColorLabel: 'Jaune',
    role: 'Alerte sonore : HAUT avec D13 en état rouge.',
    activeConditions: [2],
  },
];

/** Exact three logical conditions transcribed strictly from Photo 1 & Photo 2 */
export const ARDUINO_CONDITIONS: readonly ArduinoCondition[] = [
  {
    id: 'normal',
    title: 'Condition 1 — État 8=1, 9=0, 10=0',
    badge: 'Broche 11 à HAUT',
    accentHex: '#16A34A',
    softBg: '#F0FDF4',
    borderHex: '#BBF7D0',
    textHex: '#166534',
    inputs: { pin8: 1, pin9: 0, pin10: 0 },
    outputs: { pin11: 1, pin12: 0, pin13: 0, pin7: 0 },
    blockCondition: 'broche 8 = 1 et broche 9 = 0 et broche 10 = 0',
    note: 'Seule la broche 11 passe à haut ; les broches 12, 13 et 7 restent à bas.',
  },
  {
    id: 'alert',
    title: 'Condition 2 — État 8=1, 9=1, 10=0',
    badge: 'Broche 12 à HAUT',
    accentHex: '#EA580C',
    softBg: '#FFF7ED',
    borderHex: '#FED7AA',
    textHex: '#9A3412',
    inputs: { pin8: 1, pin9: 1, pin10: 0 },
    outputs: { pin11: 0, pin12: 1, pin13: 0, pin7: 0 },
    blockCondition: 'broche 8 = 1 et broche 9 = 1 et broche 10 = 0',
    note: 'Seule la broche 12 passe à haut ; les broches 11, 13 et 7 restent à bas.',
  },
  {
    id: 'danger',
    title: 'Condition 3 — État 8=1, 9=1, 10=1',
    badge: 'Broches 13 et 7 à HAUT',
    accentHex: '#DC2626',
    softBg: '#FEF2F2',
    borderHex: '#FECACA',
    textHex: '#991B1B',
    inputs: { pin8: 1, pin9: 1, pin10: 1 },
    outputs: { pin11: 0, pin12: 0, pin13: 1, pin7: 1 },
    blockCondition: 'broche 8 = 1 et broche 9 = 1 et broche 10 = 1',
    note: 'Les broches 13 et 7 passent à haut ensemble ; les broches 11 et 12 restent à bas.',
  },
];

/** Exact C++ lines visible on the right edge of Photo 2 — cropped sections marked explicitly */
export const ARDUINO_CPP_VISIBLE_LINES: readonly { num: string; code: string; cropped?: boolean }[] = [
  { num: '3', code: '#include <SoftwareSeria[...]', cropped: true },
  { num: '4', code: '' },
  { num: '5', code: 'double angle_rad = PI/[...]', cropped: true },
  { num: '6', code: 'double angle_deg = 180.[...]', cropped: true },
  { num: '8', code: 'void setup(){' },
  { num: '9', code: '    pinMode(11,OUTPUT);' },
  { num: '10', code: '    pinMode(12,OUTPUT);' },
  { num: '11', code: '    pinMode(13,OUTPUT);' },
  { num: '12', code: '    pinMode(7,OUTPUT);' },
  { num: '13', code: '    pinMode(8,INPUT);' },
  { num: '14', code: '    pinMode(9,INPUT);' },
  { num: '15', code: '    pinMode(10,INPUT);' },
  { num: '16', code: '}' },
  { num: '18', code: 'void loop(){' },
  { num: '19', code: '    digitalWrite(11,0);' },
  { num: '20', code: '    digitalWrite(12,0);' },
  { num: '21', code: '    digitalWrite(13,0);' },
  { num: '22', code: '    digitalWrite(7,0);' },
  { num: '23', code: '    if((((digitalRead(8[...]', cropped: true },
  { num: '24', code: '        digitalWrite(11,[...]', cropped: true },
  { num: '25', code: '        digitalWrite(12,[...]', cropped: true },
  { num: '26', code: '        digitalWrite(13,[...]', cropped: true },
  { num: '27', code: '        digitalWrite(7,0[...]', cropped: true },
  { num: '28', code: '    }else{' },
  { num: '29', code: '        if((((digitalRea[...]', cropped: true },
  { num: '30', code: '            digitalWrite[...]', cropped: true },
  { num: '31', code: '            digitalWrite[...]', cropped: true },
  { num: '32', code: '            digitalWrite[...]', cropped: true },
  { num: '33', code: '            digitalWrite[...]', cropped: true },
  { num: '34', code: '        }else{' },
  { num: '35', code: '            if((((digita[...]', cropped: true },
  { num: '36', code: '                digitalW[...]', cropped: true },
  { num: '37', code: '                digitalW[...]', cropped: true },
];

/** Exact wording transcribed from the group's first worksheet */
export const ORIGINAL_TEXT =
  "Face aux pertes humaines causées par la montée soudaine des eaux et l'absence de dispositifs d'alerte précoce, nous avons conçu un système autonome et intelligent de surveillance hydrique. Cette solution analyse en temps réel l'évolution du niveau d'eau et déclenche une signalisation lumineuse graduée selon trois seuils critiques : vigilance normale, pré-alerte et danger imminent.";

/**
 * Exact nomenclature transcribed strictly from Worksheet 2:
 * Total = 1 + 3 + 1 + 1 + 3 + 3 + 3 + 1 + 1 + 4 = 21 pièces
 */
export const NOMENCLATURE: readonly NomenclatureItem[] = [
  {
    id: 'buzzer',
    number: 1,
    name: 'Buzzer',
    sheetSpelling: 'buzzeur',
    quantity: 1,
    role: "Émet une alerte sonore lorsque le niveau d'eau atteint le seuil de danger imminent (état rouge). Sa grille frontale horizontale laisse passer le son vers l'extérieur.",
    location: 'En haut à droite de la face avant du boîtier de commande.',
    cameraOffset: [2.1, 2.65, 3.05],
    cameraTarget: [0.38, 2.34, 0.36],
  },
  {
    id: 'leds',
    number: 2,
    name: 'LED',
    sheetSpelling: 'led',
    quantity: 3,
    role: "Assurent la signalisation lumineuse graduée selon trois seuils : verte (niveau normal), orange (pré-alerte) et rouge (danger imminent).",
    location: 'Alignées horizontalement en bas de la face avant du boîtier de commande.',
    note: "L'ordre précis gauche/droite n'est pas annoté sur la figure ; la présentation suit Vert · Orange · Rouge.",
    cameraOffset: [0.35, 1.62, 3.25],
    cameraTarget: [0, 1.58, 0.38],
  },
  {
    id: 'controlBox',
    number: 3,
    name: 'Boîtier de commande',
    sheetSpelling: 'boitié de controle',
    quantity: 1,
    role: "Enveloppe principale placée au sommet du dispositif. Il porte le buzzer (1) et les trois LED (2) en face avant et reçoit la fixation de la colonne à l'arrière.",
    location: 'Partie supérieure du dispositif, devant le support principal.',
    note: 'Les schémas ne montrent pas les composants électroniques internes.',
    cameraOffset: [3.1, 2.45, 4.3],
    cameraTarget: [0, 2.02, 0.08],
  },
  {
    id: 'column',
    number: 4,
    name: 'Colonne',
    sheetSpelling: 'colone',
    quantity: 1,
    role: "Structure verticale placée sous le boîtier de commande. Elle accueille les trois niveaux de détection le long de sa face avant afin de suivre la montée des eaux.",
    location: 'Sous le boîtier de commande, devant le support principal.',
    cameraOffset: [2.95, -0.25, 4.85],
    cameraTarget: [0, -0.35, 0.0],
  },
  {
    id: 'sensorSupports',
    number: 5,
    name: 'Supports de capteur',
    sheetSpelling: 'support de capteur',
    quantity: 3,
    role: "Maintiennent chacun des trois capteurs d'eau en position fixe le long de la colonne, aux trois hauteurs de détection représentées.",
    location: 'Superposés verticalement sur la face avant de la colonne (bas, milieu, haut).',
    cameraOffset: [2.35, -0.32, 3.05],
    cameraTarget: [0, -0.39, 0.14],
  },
  {
    id: 'waterSensors',
    number: 6,
    name: "Capteurs d'eau",
    sheetSpelling: "capteur d'eau",
    quantity: 3,
    role: "Détectent la présence et l'élévation de l'eau à trois hauteurs différentes, correspondant aux trois seuils de vigilance : normal, pré-alerte et danger.",
    location: 'Logés dans leurs trois supports le long de la colonne, face vers la rue.',
    cameraOffset: [-2.05, -0.62, 2.9],
    cameraTarget: [0, -0.65, 0.18],
  },
  {
    id: 'oRings',
    number: 7,
    name: 'Joints toriques',
    sheetSpelling: 'join torique',
    quantity: 3,
    role: "Représentés dans le détail A de la fiche 1 : chaque joint entoure l'emplacement du capteur pour assurer l'étanchéité et le maintien entre le capteur et son logement.",
    location: "Autour de chacun des trois logements de capteur d'eau (détail A).",
    cameraOffset: [1.78, 0.48, 2.35],
    cameraTarget: [0, 0.42, 0.17],
  },
  {
    id: 'mainSupport',
    number: 8,
    name: 'Support principal',
    sheetSpelling: 'support',
    quantity: 1,
    role: "Long montant vertical représenté sur la vue de profil à l'arrière de l'ensemble. Il porte le boîtier de commande et la colonne sur toute leur hauteur.",
    location: "À l'arrière du boîtier de commande et de la colonne (vue de profil).",
    cameraOffset: [4.6, 0.65, -4.3],
    cameraTarget: [0, 0.25, -0.42],
  },
  {
    id: 'columnSupport',
    number: 9,
    name: 'Support de colonne',
    sheetSpelling: 'support de colone',
    quantity: 1,
    role: "Pièce de liaison visible sur la vue arrière (fiche 2) : sa platine carrée à collier cylindrique et étrier en U relie la colonne au dos du boîtier de commande.",
    location: 'Fixé sur la face arrière du boîtier de commande (fiche 2).',
    cameraOffset: [-2.6, 2.1, -3.9],
    cameraTarget: [0, 1.78, -0.26],
  },
  {
    id: 'screws',
    number: 10,
    name: 'Vis cylindriques à tête fendue',
    sheetSpelling: 'vis à tête cylindrique fendue',
    quantity: 4,
    role: "Fixent mécaniquement le support de colonne (9) sur la face arrière du boîtier de commande (3). Quatre vis réparties aux quatre angles de la platine.",
    location: 'Aux quatre angles de la platine du support de colonne (vue arrière).',
    note: 'Fiche 2 : « vis à tête cylindrique fendue » (aussi désignées à tête arrondie).',
    cameraOffset: [2.1, 2.25, -3.15],
    cameraTarget: [0, 1.88, -0.34],
  },
];

export const NOMENCLATURE_BY_ID: Record<PartId, NomenclatureItem> =
  NOMENCLATURE.reduce(
    (acc, item) => {
      acc[item.id] = item;
      return acc;
    },
    {} as Record<PartId, NomenclatureItem>
  );

export const SCENES: readonly SceneDefinition[] = [
  {
    id: 'intro',
    number: '01',
    shortLabel: 'Introduction',
    title: 'SMART FLOOD GUARD',
    subtitle: 'Introduction cinématique',
  },
  {
    id: 'problematique',
    number: '02',
    shortLabel: 'Problématique',
    title: 'La montée soudaine des eaux',
    subtitle: 'Constats de la fiche 1',
  },
  {
    id: 'solution',
    number: '03',
    shortLabel: 'Solution',
    title: 'Surveillance hydrique autonome',
    subtitle: 'De l’eau vers le studio',
  },
  {
    id: 'alerts',
    number: '04',
    shortLabel: 'Alertes',
    title: 'Les trois niveaux d’alerte',
    subtitle: 'Vert · Orange · Rouge',
  },
  {
    id: 'showcase',
    number: '05',
    shortLabel: 'Modèle 3D',
    title: 'Chorégraphie à 360°',
    subtitle: 'Vues techniques complètes',
  },
  {
    id: 'explore',
    number: '06',
    shortLabel: 'Composants',
    title: 'Exploration interactive',
    subtitle: '10 repères cliquables',
  },
  {
    id: 'exploded',
    number: '07',
    shortLabel: 'Vue éclatée',
    title: 'Organisation des 21 pièces',
    subtitle: 'Séparation et reconstruction',
  },
  {
    id: 'wiring',
    number: '08',
    shortLabel: 'Câblage',
    title: 'Câblage électronique Arduino',
    subtitle: 'Carte Arduino Uno · Broches D7 à D13',
  },
  {
    id: 'arduino',
    number: '09',
    shortLabel: 'Arduino',
    title: 'Circuit et programmation Arduino',
    subtitle: 'Entrées 8, 9, 10 · Sorties 11, 12, 13, 7',
  },
  {
    id: 'simulation',
    number: '10',
    shortLabel: 'Simulation',
    title: 'Montée progressive des eaux',
    subtitle: 'Démonstration pédagogique',
  },
  {
    id: 'conclusion',
    number: '11',
    shortLabel: 'Conclusion',
    title: 'SMART FLOOD GUARD',
    subtitle: 'Anticiper le danger, protéger les vies',
  },
];

export const ALERT_STATE_INFO: Record<
  AlertLevel,
  {
    label: string;
    shortName: string;
    colorHex: string;
    softBg: string;
    borderHex: string;
    textHex: string;
    description: string;
    buzzerActive: boolean;
    waterTarget: number;
  }
> = {
  normal: {
    label: 'VERT — Niveau normal',
    shortName: 'Vert · Normal',
    colorHex: '#16A34A',
    softBg: '#F0FDF4',
    borderHex: '#BBF7D0',
    textHex: '#166534',
    description:
      "L'eau reste basse au pied de la colonne. La LED verte est allumée et le buzzer demeure silencieux.",
    buzzerActive: false,
    waterTarget: 12,
  },
  alert: {
    label: 'ORANGE — Pré-alerte',
    shortName: 'Orange · Pré-alerte',
    colorHex: '#EA580C',
    softBg: '#FFF7ED',
    borderHex: '#FED7AA',
    textHex: '#9A3412',
    description:
      "L'eau atteint le niveau intermédiaire de la colonne. La LED orange s'allume pour signaler une vigilance renforcée.",
    buzzerActive: false,
    waterTarget: 55,
  },
  danger: {
    label: 'ROUGE — Danger imminent',
    shortName: 'Rouge · Danger',
    colorHex: '#DC2626',
    softBg: '#FEF2F2',
    borderHex: '#FECACA',
    textHex: '#991B1B',
    description:
      "Le seuil critique est atteint sur le capteur supérieur. La LED rouge s'allume et active l'alerte sonore du buzzer.",
    buzzerActive: true,
    waterTarget: 88,
  },
};

export const PROBLEMATIQUE_POINTS = [
  {
    num: '01',
    title: 'Montée soudaine des eaux',
    text: "Le niveau d'eau peut monter brusquement le long des trottoirs et des routes lors de fortes précipitations.",
  },
  {
    num: '02',
    title: 'Risques humains majeurs',
    text: "Sans prévention visuelle ou sonore immédiate, les habitants sont exposés à un danger grave.",
  },
  {
    num: '03',
    title: "Absence d'alerte précoce",
    text: "Les zones sensibles manquent souvent d'un dispositif simple signalant clairement l'évolution de la crue.",
  },
  {
    num: '04',
    title: 'Surveillance intelligente',
    text: "Le suivi gradué en temps réel permet d'anticiper la montée des eaux selon trois seuils critiques.",
  },
] as const;

export const SOLUTION_STEPS = [
  {
    num: '01',
    title: 'Détection à trois hauteurs',
    text: "Trois capteurs d'eau (repère 6) sont étagés sur la colonne pour repérer chaque stade de la crue.",
  },
  {
    num: '02',
    title: 'Signalisation lumineuse graduée',
    text: "Trois LED alignées sur le boîtier (repère 2) passent du vert à l'orange puis au rouge.",
  },
  {
    num: '03',
    title: 'Alerte sonore immédiate',
    text: "En état rouge (danger imminent), le buzzer (repère 1) avertit les personnes à proximité.",
  },
] as const;

export const SHOWCASE_SHOTS = [
  { id: 'perspective', label: 'Perspective' },
  { id: 'buzzerCloseUp', label: 'Zoom buzzer' },
  { id: 'ledsCloseUp', label: 'Zoom 3 LED' },
  { id: 'sensorsCloseUp', label: 'Capteurs' },
  { id: 'profileLeft', label: 'Profil' },
  { id: 'rear', label: 'Vue arrière' },
  { id: 'mainSupportCloseUp', label: 'Support principal' },
] as const;
