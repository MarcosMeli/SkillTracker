import type { Metrica, Skill } from '../lib/types'

/**
 * Movilidad: skills con progresiones (como las de fuerza, pero aparte: no suman al % de fuerza),
 * tests de rango de movimiento, rutinas guiadas, requisitos por skill y enfriamientos.
 * Progresiones y criterios inspirados en guías públicas (r/bodyweightfitness, GMB, Tom Merrick);
 * son orientativos.
 */

export type ZonaMov = 'cadera' | 'hombros' | 'munecas' | 'columna' | 'tobillos'
export const ZONAS_MOV: { id: ZonaMov; nombre: string }[] = [
  { id: 'cadera', nombre: 'Cadera e isquios' },
  { id: 'hombros', nombre: 'Hombros' },
  { id: 'munecas', nombre: 'Muñecas' },
  { id: 'columna', nombre: 'Columna' },
  { id: 'tobillos', nombre: 'Tobillos' },
]

const sk = (id: string, nombre: string, zonas: ZonaMov[], primarios: string[], secundarios: string[], progresiones: string[], objetivo: number): Skill => ({
  id,
  nombre,
  metrica: 'segundos',
  objetivo,
  primarios,
  secundarios,
  progresiones,
  fuerza: [],
  tipo: 'movilidad',
  zonas,
})

export const SKILLS_MOVILIDAD: Skill[] = [
  sk('pike-fold', 'Pike (flexión de tronco)', ['cadera', 'columna'], ['hamstring'], ['lower-back', 'calves'],
    ['Manos a las rodillas', 'Manos a los tobillos', 'Palmas al suelo', 'Pecho a los muslos'], 60),
  sk('pancake', 'Pancake', ['cadera'], ['adductor', 'hamstring'], ['lower-back'],
    ['Straddle sentado con manos al suelo', 'Pecho a medio camino', 'Antebrazos al suelo', 'Pecho al suelo'], 60),
  sk('spagat-frontal', 'Spagat frontal', ['cadera'], ['hamstring', 'quadriceps'], ['gluteal'],
    ['Zancada baja', 'A un palmo del suelo', 'A 10 cm del suelo', 'Spagat frontal completo'], 60),
  sk('spagat-lateral', 'Spagat lateral', ['cadera'], ['adductor'], ['hamstring', 'gluteal'],
    ['Caballo abierto', 'Frog stretch', 'A un palmo del suelo', 'Spagat lateral completo'], 60),
  sk('puente', 'Puente', ['columna', 'hombros'], ['front-deltoids', 'lower-back'], ['chest', 'abs', 'quadriceps'],
    ['Puente de glúteo', 'Puente apoyando la cabeza', 'Puente con brazos rectos', 'Hombros sobre las manos', 'Puente con piernas estiradas'], 30),
  sk('german-hang-mov', 'Extensión de hombro (German hang)', ['hombros'], ['front-deltoids', 'chest'], ['biceps'],
    ['Pecho en el marco de la puerta', 'Skin the cat con pies apoyados', 'German hang con pies apoyados', 'German hang colgado'], 30),
  sk('sentadilla-profunda', 'Sentadilla profunda (deep squat)', ['cadera', 'tobillos'], ['gluteal', 'calves'], ['adductor', 'quadriceps'],
    ['Con talones elevados', 'Agarrado a un soporte', 'Libre 30 s', 'Libre 2 min, pecho erguido'], 120),
  sk('munecas', 'Muñecas', ['munecas'], ['forearm'], [],
    ['Movilidad en cuadrupedia', 'Dedos hacia atrás', 'Lean con palmas planas', 'Apoyo sobre el dorso'], 30),
]

/** Nombres estilo CrossFit / inglés. */
export const NOMBRES_MOV_EN: Record<string, { nombre: string; progresiones: string[] }> = {
  'pike-fold': { nombre: 'Pike fold', progresiones: ['Hands to knees', 'Hands to ankles', 'Palms to floor', 'Chest to thighs'] },
  pancake: { nombre: 'Pancake', progresiones: ['Seated straddle, hands down', 'Chest halfway', 'Forearms down', 'Chest to floor'] },
  'spagat-frontal': { nombre: 'Front split', progresiones: ['Low lunge', 'Hand-width off the floor', '10 cm off the floor', 'Full front split'] },
  'spagat-lateral': { nombre: 'Middle split', progresiones: ['Horse stance', 'Frog stretch', 'Hand-width off the floor', 'Full middle split'] },
  puente: { nombre: 'Bridge', progresiones: ['Glute bridge', 'Head-supported bridge', 'Straight-arm bridge', 'Shoulders over hands', 'Straight-leg bridge'] },
  'german-hang-mov': { nombre: 'Shoulder extension (German hang)', progresiones: ['Doorway chest stretch', 'Feet-supported skin the cat', 'Feet-supported German hang', 'Hanging German hang'] },
  'sentadilla-profunda': { nombre: 'Deep squat', progresiones: ['Heels elevated', 'Holding a support', 'Free 30 s', 'Free 2 min, chest up'] },
  munecas: { nombre: 'Wrists', progresiones: ['Quadruped wrist circles', 'Fingers backward', 'Flat-palm lean', 'Back-of-hand support'] },
}

type G = { como: string; porque: string; meta: number; series: number; buscar: string; metrica?: Metrica }
const g = (como: string, porque: string, meta: number, series: number, buscar: string): G => ({ como, porque, meta, series, buscar })

/** Guías por progresión (mismo formato que las de fuerza). La meta son segundos aguantando la posición. */
export const GUIAS_MOVILIDAD: Record<string, G[]> = {
  'pike-fold': [
    g('Sentado con las piernas juntas y estiradas, inclínate desde la cadera con la espalda larga hasta las rodillas.', 'Empieza a soltar isquios sin redondear la espalda.', 45, 3, 'seated pike stretch beginner'),
    g('Igual, llegando a agarrar los tobillos. Rodillas estiradas y rótulas hacia arriba.', 'Más rango de cadera; base para el L-sit y el V-sit.', 45, 3, 'pike stretch ankles'),
    g('De pie o sentado, palmas planas en el suelo junto a los pies.', 'El rango que piden el press a handstand y el toes to bar estricto.', 45, 3, 'standing pike palms to floor'),
    g('Sentado, pecho apoyado en los muslos sin tirar con los brazos.', 'Pike completo: compresión para el V-sit y el manna.', 60, 2, 'pike compression chest to thighs'),
  ],
  pancake: [
    g('Piernas abiertas sentado (straddle), manos en el suelo delante, espalda recta.', 'Abre aductores e isquios a la vez.', 45, 3, 'pancake stretch beginner'),
    g('Lleva el pecho hacia el suelo hasta la mitad, inclinando desde la cadera.', 'Más rango; base para el press a handstand en straddle.', 45, 3, 'pancake stretch progression'),
    g('Antebrazos apoyados en el suelo con la espalda larga.', 'Casi todo el rango del pancake.', 60, 3, 'pancake forearms floor'),
    g('Pecho al suelo con las piernas abiertas y rodillas hacia arriba.', 'Pancake completo.', 60, 2, 'full pancake stretch'),
  ],
  'spagat-frontal': [
    g('Zancada baja con la rodilla de atrás apoyada y la cadera hacia delante.', 'Abre el flexor de la cadera de la pierna de atrás.', 45, 2, 'low lunge hip flexor stretch'),
    g('Desliza las piernas con bloques bajo las manos hasta un palmo del suelo. Cadera cuadrada.', 'Isquios de delante y flexor de atrás a la vez.', 45, 2, 'front split progression blocks'),
    g('Igual, a unos 10 cm del suelo, con un cojín bajo la cadera.', 'Casi el rango completo con apoyo.', 60, 2, 'front splits almost'),
    g('Spagat frontal completo, cadera apoyada y cuadrada. Por cada lado.', 'Rango completo de cadera en flexión y extensión.', 60, 2, 'full front splits'),
  ],
  'spagat-lateral': [
    g('De pie, piernas muy abiertas y cadera baja (caballo), espalda recta.', 'Activa y abre los aductores.', 45, 3, 'horse stance stretch'),
    g('En cuadrupedia, rodillas muy abiertas y pies hacia fuera; lleva la cadera hacia atrás.', 'Aductores profundos sin cargar la rodilla.', 60, 3, 'frog stretch'),
    g('Abre las piernas de pie con manos o bloques en el suelo hasta un palmo.', 'Rango casi completo con apoyo.', 60, 2, 'middle split progression'),
    g('Spagat lateral completo, cadera en el suelo o casi, pecho erguido.', 'Rango completo de abducción.', 60, 2, 'full middle splits'),
  ],
  puente: [
    g('Tumbado boca arriba, pies apoyados: sube la cadera apretando glúteos.', 'Activa glúteos y prepara la extensión de cadera.', 30, 3, 'glute bridge'),
    g('Sube a puente apoyando la coronilla; manos junto a las orejas.', 'Primer paso de extensión de columna con apoyo.', 20, 3, 'head supported bridge'),
    g('Puente completo con brazos estirados.', 'Extensión de hombros y columna: base para el handstand.', 20, 3, 'full bridge straight arms'),
    g('Lleva los hombros por encima de las manos, piernas algo más rectas.', 'Abre los hombros: lo que pide un handstand recto.', 20, 3, 'bridge shoulders over hands'),
    g('Puente con piernas estiradas y hombros encima de las manos.', 'Puente completo.', 20, 3, 'straight leg bridge'),
  ],
  'german-hang-mov': [
    g('Antebrazos en el marco de una puerta y avanza el pecho.', 'Estira pecho y hombro anterior sin carga.', 45, 3, 'doorway chest stretch'),
    g('En anillas bajas o barra baja, pies en el suelo: pasa por detrás hasta notar el estiramiento.', 'Primer contacto con la extensión de hombro.', 20, 3, 'skin the cat assisted'),
    g('German hang con los pies apoyados para regular el peso.', 'Extensión de hombro con parte del peso.', 20, 3, 'german hang feet supported'),
    g('German hang colgado del todo, hombros relajados hacia abajo.', 'Rango completo para back lever y muscle-up.', 30, 2, 'german hang'),
  ],
  'sentadilla-profunda': [
    g('Sentadilla profunda con un disco o libro bajo los talones.', 'Sentadilla profunda sin depender del tobillo.', 60, 2, 'heels elevated deep squat'),
    g('Agarrado a un poste o una puerta, talones en el suelo, abajo del todo.', 'Abre tobillos y cadera con apoyo.', 60, 2, 'assisted deep squat hold'),
    g('Sentadilla profunda libre, talones en el suelo, 30 s.', 'Posición de descanso natural; base para el pistol.', 30, 3, 'deep squat hold'),
    g('Libre 2 minutos con el pecho erguido y las rodillas hacia fuera.', 'Movilidad completa de tobillo y cadera.', 120, 2, 'deep squat 2 minutes'),
  ],
  munecas: [
    g('En cuadrupedia: círculos, balanceos adelante y atrás y de lado con las palmas.', 'Prepara las muñecas para cualquier apoyo.', 45, 2, 'wrist mobility routine'),
    g('En cuadrupedia con los dedos hacia las rodillas; lleva la cadera atrás suave.', 'Estira flexores del antebrazo.', 30, 3, 'wrist flexor stretch fingers back'),
    g('Posición de flexión con palmas planas e inclínate hacia delante (lean).', 'La extensión que piden la plancha y el handstand.', 30, 3, 'planche lean wrist'),
    g('Apoyo suave sobre el dorso de las manos, rodillas en el suelo.', 'Rango completo de flexión de muñeca.', 30, 2, 'back of hand wrist stretch'),
  ],
}

/** Tests de rango de movimiento. `camara` = se puede medir con la cámara. */
export interface TestRom {
  id: string
  nombre: string
  zona: ZonaMov
  unidad: 'cm' | '°'
  /** 'mayor': más es mejor; 'menor': menos es mejor */
  mejor: 'mayor' | 'menor'
  como: string
  /** referencias orientativas: [justo, bien] */
  ref: [number, number]
  camara?: 'pike' | 'puente' | 'spagat'
}

export const TESTS_ROM: TestRom[] = [
  { id: 'manos-suelo', nombre: 'Manos al suelo (de pie)', zona: 'cadera', unidad: 'cm', mejor: 'mayor', ref: [0, 10],
    como: 'De pie, piernas juntas y estiradas, inclínate. Mide la distancia de las puntas de los dedos al suelo: negativo si no llegas (−15), positivo si pasas el suelo con un escalón (+5).' },
  { id: 'rodilla-pared', nombre: 'Tobillo: rodilla a la pared', zona: 'tobillos', unidad: 'cm', mejor: 'mayor', ref: [8, 12],
    como: 'Un pie frente a la pared, lleva la rodilla a tocarla sin levantar el talón. La distancia máxima del dedo gordo a la pared, por el lado peor.' },
  { id: 'palo-hombros', nombre: 'Hombros: dislocaciones con palo', zona: 'hombros', unidad: 'cm', mejor: 'menor', ref: [90, 70],
    como: 'Con un palo o una banda, pasa los brazos estirados de delante a atrás. Mide la distancia entre las manos más estrecha con la que lo consigues.' },
  { id: 'pike-angulo', nombre: 'Pike: ángulo de cadera', zona: 'cadera', unidad: '°', mejor: 'menor', ref: [70, 45], camara: 'pike',
    como: 'Sentado con piernas estiradas, de perfil a la cámara, inclínate todo lo que puedas. Ángulo entre tronco y piernas: cuanto menor, mejor.' },
  { id: 'puente-angulo', nombre: 'Puente: apertura de hombros', zona: 'hombros', unidad: '°', mejor: 'mayor', ref: [150, 170], camara: 'puente',
    como: 'Puente con brazos rectos de perfil a la cámara. Ángulo entre brazo y tronco en el hombro: 180° = hombros totalmente abiertos.' },
  { id: 'spagat-angulo', nombre: 'Spagat: apertura de piernas', zona: 'cadera', unidad: '°', mejor: 'mayor', ref: [120, 160], camara: 'spagat',
    como: 'Spagat lateral de frente a la cámara (o frontal de perfil). Ángulo entre las dos piernas: 180° = spagat completo.' },
]

/** Rutinas guiadas: cada paso tiene segundos; `lados` = se hace por cada lado (dura el doble). */
export interface PasoRutina {
  nombre: string
  seg: number
  lados?: boolean
  pista?: string
}
export interface RutinaMov {
  id: string
  nombre: string
  zona: ZonaMov | 'todo'
  pasos: PasoRutina[]
}

const p = (nombre: string, seg: number, lados = false, pista?: string): PasoRutina => ({ nombre, seg, lados, pista })

export const RUTINAS_MOV: RutinaMov[] = [
  { id: 'munecas-5', nombre: 'Muñecas', zona: 'munecas', pasos: [
    p('Círculos de muñeca', 40, false, 'Dedos entrelazados, círculos amplios'),
    p('Balanceos en cuadrupedia', 45, false, 'Adelante y atrás con las palmas planas'),
    p('Dedos hacia las rodillas', 45, false, 'Cadera atrás suave'),
    p('Dorso de las manos', 30, false, 'Peso suave sobre el dorso'),
    p('Lean con palmas planas', 40, false, 'Hombros por delante de las manos'),
    p('Puños: flexión y extensión', 40),
    p('Estiramiento de antebrazo', 30, true),
  ] },
  { id: 'hombros-5', nombre: 'Hombros', zona: 'hombros', pasos: [
    p('Círculos de brazos', 40),
    p('Dislocaciones con palo o banda', 45),
    p('Pecho en el marco de la puerta', 30, true),
    p('Wall slides', 45, false, 'Espalda y brazos pegados a la pared'),
    p('Estiramiento de dorsal en pared', 30, true),
    p('Puente o German hang suave', 40),
  ] },
  { id: 'cadera-5', nombre: 'Cadera', zona: 'cadera', pasos: [
    p('Zancada baja', 40, true, 'Rodilla de atrás apoyada, cadera adelante'),
    p('Frog stretch', 60),
    p('Pike sentado', 45, false, 'Espalda larga, desde la cadera'),
    p('Pancake', 45),
    p('Sentadilla profunda', 45, false, 'Talones en el suelo'),
  ] },
  { id: 'cuerpo-10', nombre: 'Cuerpo completo', zona: 'todo', pasos: [
    p('Círculos de brazos y cadera', 45),
    p('Círculos de muñeca en cuadrupedia', 45),
    p('Gato-camello', 45, false, 'Columna vértebra a vértebra'),
    p('Dislocaciones con palo o banda', 45),
    p('Zancada baja', 40, true),
    p('Pike sentado', 60),
    p('Pancake', 60),
    p('Frog stretch', 60),
    p('Sentadilla profunda', 60),
    p('Puente', 30),
    p('Pecho en el marco de la puerta', 30, true),
  ] },
  { id: 'splits-20', nombre: 'Spagat y pancake', zona: 'cadera', pasos: [
    p('Movilidad articular de cadera', 60),
    p('Zancada baja', 60, true),
    p('Isquio con pierna en alto', 60, true),
    p('Spagat frontal con bloques', 90, true, 'Cadera cuadrada, sin rebotes'),
    p('Frog stretch', 90),
    p('Caballo abierto', 60),
    p('Spagat lateral con apoyo', 90),
    p('Pancake', 90),
    p('Pike sentado', 90),
    p('Paloma (pigeon)', 60, true),
    p('Sentadilla profunda', 60),
  ] },
  { id: 'hombros-20', nombre: 'Hombros para handstand', zona: 'hombros', pasos: [
    p('Círculos de brazos', 60),
    p('Muñecas en cuadrupedia', 60),
    p('Dislocaciones con palo', 90),
    p('Pecho en el marco de la puerta', 60, true),
    p('Dorsal en pared', 60, true),
    p('Wall slides', 60),
    p('Puente con brazos rectos', 60),
    p('Hombros abiertos en pared (pecho a la pared)', 90),
    p('German hang con pies apoyados', 60),
    p('Lean con palmas planas', 60),
    p('Rotación externa con banda', 60, true),
  ] },
]

/** Duración en minutos (redondeado). */
export function minutosRutina(r: RutinaMov): number {
  return Math.round(r.pasos.reduce((a, x) => a + x.seg * (x.lados ? 2 : 1), 0) / 60)
}

/** Movilidad que conviene tener para avanzar en cada skill de fuerza (desde qué nivel se pide). */
export const REQUISITOS_MOVILIDAD: Record<string, { desde: number; skillId: string; nivel: number; porque: string }[]> = {
  handstand: [
    { desde: 1, skillId: 'puente', nivel: 2, porque: 'Un handstand recto pide hombros abiertos (flexión completa)' },
    { desde: 0, skillId: 'munecas', nivel: 1, porque: 'Todo el peso va sobre las muñecas extendidas' },
  ],
  hspu: [{ desde: 2, skillId: 'puente', nivel: 2, porque: 'El HSPU pide flexión completa de hombro' }],
  planche: [{ desde: 0, skillId: 'munecas', nivel: 2, porque: 'La planche pide mucha extensión de muñeca' }],
  'l-sit': [
    { desde: 3, skillId: 'pike-fold', nivel: 1, porque: 'Para el L-sit hay que poder estirar las piernas sentado' },
    { desde: 4, skillId: 'pike-fold', nivel: 3, porque: 'El V-sit necesita mucha compresión' },
  ],
  'back-lever': [{ desde: 0, skillId: 'german-hang-mov', nivel: 2, porque: 'El back lever arranca desde la extensión de hombro' }],
  'muscle-up': [{ desde: 3, skillId: 'german-hang-mov', nivel: 1, porque: 'La transición pasa por extensión de hombro' }],
  'pistol-squat': [{ desde: 2, skillId: 'sentadilla-profunda', nivel: 2, porque: 'Bajar en pistol pide tobillo y cadera móviles' }],
  'shrimp-squat': [{ desde: 1, skillId: 'sentadilla-profunda', nivel: 1, porque: 'Flexión profunda de rodilla y tobillo' }],
  'toes-to-bar': [{ desde: 3, skillId: 'pike-fold', nivel: 1, porque: 'Estricto con piernas rectas pide isquios largos' }],
  flexiones: [{ desde: 3, skillId: 'munecas', nivel: 2, porque: 'La pseudo planche push-up adelanta mucho los hombros sobre las muñecas' }],
}

/** Enfriamiento por grupo muscular trabajado (estiramientos suaves, ~45 s). */
export const ENFRIAMIENTO: Record<string, PasoRutina[]> = {
  espalda: [p('Dorsal en pared', 45, true), p('Postura del niño con brazos largos', 45)],
  hombros: [p('Pecho en el marco de la puerta', 40, true), p('Hombro cruzado', 30, true)],
  pecho: [p('Pecho en el marco de la puerta', 40, true)],
  brazos: [p('Estiramiento de antebrazo', 30, true), p('Tríceps por detrás de la cabeza', 30, true)],
  core: [p('Cobra suave', 40), p('Gato-camello', 40)],
  piernas: [p('Isquio con pierna en alto', 40, true), p('Cuádriceps de pie', 30, true), p('Sentadilla profunda', 45)],
}

/** Cómo se hace cada ejercicio de las rutinas guiadas, y qué buscar en vídeo. */
export const COMO_EJ: Record<string, { como: string; buscar: string }> = {
  'Balanceos en cuadrupedia': { como: 'A cuatro patas, palmas planas bajo los hombros. Lleva el peso adelante y atrás despacio, sin levantar las palmas.', buscar: 'quadruped wrist rocks' },
  'Caballo abierto': { como: 'Piernas muy abiertas, puntas hacia fuera, baja la cadera como en sentadilla con el tronco recto. Empuja las rodillas hacia fuera.', buscar: 'horse stance stretch' },
  'Cobra suave': { como: 'Boca abajo, manos bajo los hombros. Estira los brazos levantando el pecho, cadera en el suelo y glúteos relajados.', buscar: 'cobra stretch' },
  'Cuádriceps de pie': { como: 'De pie, agarra el empeine y lleva el talón al glúteo. Rodillas juntas y cadera un poco adelante.', buscar: 'standing quad stretch' },
  'Círculos de brazos y cadera': { como: 'Círculos amplios con los brazos hacia delante y atrás, y luego círculos de cadera con las manos en la cintura.', buscar: 'arm circles hip circles warm up' },
  'Círculos de brazos': { como: 'Brazos estirados, círculos amplios hacia delante y luego hacia atrás, cada vez más grandes.', buscar: 'arm circles warm up' },
  'Círculos de muñeca en cuadrupedia': { como: 'A cuatro patas, palmas en el suelo. Haz círculos con el torso cargando las muñecas en todas las direcciones.', buscar: 'quadruped wrist circles' },
  'Círculos de muñeca': { como: 'Dedos entrelazados, haz círculos amplios con las muñecas en ambos sentidos.', buscar: 'wrist circles warm up' },
  'Dedos hacia las rodillas': { como: 'A cuatro patas con los dedos apuntando hacia las rodillas. Lleva la cadera atrás suave hasta sentir el antebrazo.', buscar: 'reverse wrist stretch fingers towards knees' },
  'Dorso de las manos': { como: 'Apoya el dorso de las manos en el suelo, dedos hacia las rodillas, y carga un poco de peso con suavidad.', buscar: 'back of hand wrist stretch' },
  'Dislocaciones con palo o banda': { como: 'Agarre ancho, brazos estirados: pasa el palo por encima de la cabeza hasta detrás de la espalda y vuelve. Estrecha el agarre con el tiempo.', buscar: 'shoulder dislocates stick' },
  'Dislocaciones con palo': { como: 'Agarre ancho, brazos estirados: pasa el palo por encima de la cabeza hasta detrás de la espalda y vuelve. Estrecha el agarre con el tiempo.', buscar: 'shoulder dislocates stick' },
  'Dorsal en pared': { como: 'Manos en la pared a la altura de la cadera, camina atrás y baja el pecho con los brazos estirados. Saca la cadera hacia un lado para un solo dorsal.', buscar: 'lat stretch wall' },
  'Estiramiento de dorsal en pared': { como: 'Manos en la pared a la altura de la cadera, camina atrás y baja el pecho con los brazos estirados. Saca la cadera hacia un lado para un solo dorsal.', buscar: 'lat stretch wall' },
  'Estiramiento de antebrazo': { como: 'Brazo estirado al frente, palma arriba: tira de los dedos hacia ti con la otra mano. Luego palma abajo.', buscar: 'forearm stretch flexor extensor' },
  'Frog stretch': { como: 'A cuatro patas, abre las rodillas todo lo que puedas con los tobillos a su altura. Lleva la cadera atrás despacio.', buscar: 'frog stretch' },
  'Gato-camello': { como: 'A cuatro patas, redondea la espalda mirando al ombligo y luego húndela mirando al frente, vértebra a vértebra.', buscar: 'cat camel stretch' },
  'German hang con pies apoyados': { como: 'En anillas o barra baja, pasa las piernas por dentro y deja los pies en el suelo detrás. Baja los hombros poco a poco.', buscar: 'german hang feet supported' },
  'Hombro cruzado': { como: 'Cruza un brazo por delante del pecho y acércalo con el otro brazo, sin subir el hombro.', buscar: 'cross body shoulder stretch' },
  'Hombros abiertos en pared (pecho a la pared)': { como: 'De cara a la pared, manos arriba apoyadas. Acerca el pecho a la pared manteniendo las costillas dentro.', buscar: 'wall shoulder flexion stretch handstand' },
  'Isquio con pierna en alto': { como: 'Talón sobre un banco o silla, pierna estirada. Inclínate desde la cadera con la espalda recta.', buscar: 'elevated hamstring stretch' },
  'Lean con palmas planas': { como: 'En plancha o de rodillas con palmas planas, lleva los hombros por delante de las manos sin doblar los codos.', buscar: 'planche lean wrist' },
  'Movilidad articular de cadera': { como: 'De pie, círculos de rodilla hacia fuera y hacia dentro (abrir y cerrar la puerta), y círculos de cadera.', buscar: 'hip mobility open close the gate' },
  'Muñecas en cuadrupedia': { como: 'A cuatro patas, cambia la orientación de las manos (dedos adelante, a los lados, atrás) y balancéate suave.', buscar: 'wrist warm up calisthenics' },
  'Paloma (pigeon)': { como: 'Una pierna doblada delante, con la espinilla en el suelo, y la otra estirada atrás. Inclínate sobre la pierna de delante.', buscar: 'pigeon stretch' },
  Pancake: { como: 'Sentado con las piernas muy abiertas y estiradas, inclínate hacia delante desde la cadera con la espalda larga.', buscar: 'pancake stretch tutorial' },
  'Pecho en el marco de la puerta': { como: 'Antebrazo en el marco de la puerta con el codo a la altura del hombro. Da un paso adelante hasta notar el pecho.', buscar: 'doorway chest stretch' },
  'Pike sentado': { como: 'Sentado con las piernas juntas y estiradas, inclínate desde la cadera. Espalda larga, no redondees.', buscar: 'seated pike stretch' },
  'Postura del niño con brazos largos': { como: 'De rodillas, siéntate sobre los talones y estira los brazos al frente en el suelo, pecho hacia abajo.', buscar: 'child pose extended arms' },
  'Puente con brazos rectos': { como: 'Tumbado boca arriba, manos junto a las orejas: empuja hasta estirar los brazos y lleva los hombros sobre las manos.', buscar: 'bridge straight arms tutorial' },
  'Puente o German hang suave': { como: 'Un puente desde el suelo o un German hang con los pies apoyados, sin forzar, solo hasta donde estés cómodo.', buscar: 'bridge progression beginner' },
  Puente: { como: 'Tumbado boca arriba, manos junto a las orejas y pies cerca de los glúteos. Empuja y sube la cadera y el pecho.', buscar: 'bridge tutorial calisthenics' },
  'Puños: flexión y extensión': { como: 'Cierra el puño y flexiona y extiende la muñeca con control, luego abre los dedos todo lo posible.', buscar: 'wrist flexion extension fist' },
  'Rotación externa con banda': { como: 'Codo pegado al costado a 90°, gira el antebrazo hacia fuera contra la banda y vuelve despacio.', buscar: 'band external rotation' },
  'Sentadilla profunda': { como: 'Baja todo lo que puedas con los talones en el suelo y el pecho arriba. Empuja las rodillas hacia fuera con los codos.', buscar: 'deep squat hold' },
  'Spagat frontal con bloques': { como: 'Una pierna delante y otra atrás, manos sobre bloques o libros. Baja la cadera despacio con la cadera cuadrada.', buscar: 'front split with blocks' },
  'Spagat lateral con apoyo': { como: 'Piernas abiertas de lado con las manos o los antebrazos en el suelo o en bloques. Baja poco a poco.', buscar: 'middle split stretch supported' },
  'Tríceps por detrás de la cabeza': { como: 'Lleva una mano detrás de la nuca y empuja el codo hacia abajo con la otra mano.', buscar: 'overhead triceps stretch' },
  'Wall slides': { como: 'Espalda, cabeza y brazos en la pared en forma de W. Desliza los brazos hacia arriba sin despegarlos.', buscar: 'wall slides shoulder' },
  'Zancada baja': { como: 'Una rodilla en el suelo y el otro pie delante. Lleva la cadera adelante con el tronco erguido.', buscar: 'low lunge hip flexor stretch' },
}
