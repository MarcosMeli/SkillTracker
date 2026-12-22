/** Guía de agarres: qué es cada uno, cuándo usarlo y en qué skills. */
export type AgarreId = 'prono' | 'supino' | 'neutro' | 'falso'

export interface Agarre {
  id: AgarreId
  nombre: string
  /** cómo se coloca la mano */
  como: string
  /** qué trabaja más */
  trabaja: string
  cuando: string[]
  cuidado: string
}

export const AGARRES: Agarre[] = [
  {
    id: 'prono',
    nombre: 'Prono',
    como: 'Palmas mirando hacia delante, nudillos hacia ti. Pulgar alrededor de la barra.',
    trabaja: 'Dorsal, espalda alta y antebrazo. El bíceps ayuda menos.',
    cuando: ['Es el agarre base: dominadas, muscle-up en barra, front lever y toes to bar', 'Cuando quieras que el trabajo pase a la espalda'],
    cuidado: 'Muy ancho recorta el recorrido y carga el hombro: un poco más que el ancho de hombros es suficiente.',
  },
  {
    id: 'supino',
    nombre: 'Supino',
    como: 'Palmas mirando hacia ti, manos al ancho de los hombros.',
    trabaja: 'Bíceps y dorsal. Suele ser el más fácil para la primera dominada.',
    cuando: ['Para conseguir las primeras dominadas', 'Para sumar trabajo de bíceps'],
    cuidado: 'Si molesta el codo o la muñeca, alterna con neutro. En back lever carga mucho el bíceps: empieza en prono.',
  },
  {
    id: 'neutro',
    nombre: 'Neutro',
    como: 'Palmas enfrentadas, en paralelas, barras paralelas o anillas.',
    trabaja: 'Reparte entre dorsal, bíceps y braquial.',
    cuando: ['Con molestias en codos, hombros o muñecas', 'En fondos, y en L-sit o planche con paralelas', 'Para meter más volumen de tirón sin castigar los codos'],
    cuidado: 'Mantén la muñeca recta, en línea con el antebrazo.',
  },
  {
    id: 'falso',
    nombre: 'Falso (false grip)',
    como: 'La muñeca va por encima de la anilla o la barra, apoyada en el borde de la palma, junto al meñique.',
    trabaja: 'Flexores de la muñeca y antebrazo, además del tirón.',
    cuando: ['Muscle-up en anillas y muscle-up lento: te ahorra recolocar la mano en la transición', 'Dominadas en anillas para preparar ese muscle-up'],
    cuidado: 'Al principio duele la piel y cansa la muñeca: empieza colgado 10-20 s, pocas veces por semana.',
  },
]

/** Agarre recomendado en cada skill, del principal a las alternativas. */
export const AGARRE_SKILL: Record<string, { agarres: AgarreId[]; nota: string }> = {
  'dead-hang': { agarres: ['prono', 'neutro'], nota: 'Prono con el pulgar cerrado. A una mano, la palma girará sola hacia neutro.' },
  'dominadas-supinas': { agarres: ['supino', 'neutro'], nota: 'Al ancho de hombros. Si molesta el codo, pasa a neutro.' },
  'dominadas-prono': { agarres: ['prono'], nota: 'Algo más ancho que los hombros.' },
  'dominadas-anillas': { agarres: ['neutro', 'falso'], nota: 'Neutro para empezar, dejando girar las anillas. El último paso es con false grip.' },
  'toes-to-bar': { agarres: ['prono'], nota: 'Al ancho de hombros, empujando la barra hacia abajo.' },
  'muscle-up': { agarres: ['prono', 'falso'], nota: 'En barra, prono con los nudillos por encima. En anillas, false grip.' },
  'front-lever': { agarres: ['prono', 'neutro'], nota: 'Prono en barra, neutro en anillas.' },
  'back-lever': { agarres: ['prono', 'supino'], nota: 'Empieza en prono, que carga menos el bíceps. El supino es más duro para el codo.' },
  fondos: { agarres: ['neutro'], nota: 'Palmas enfrentadas y muñeca recta. En anillas, gira las palmas hacia delante arriba.' },
  'l-sit': { agarres: ['neutro'], nota: 'En paralelas es más fácil que en el suelo y descansa la muñeca.' },
  planche: { agarres: ['neutro'], nota: 'Las paralelas en neutro descargan la muñeca. En el suelo, manos un poco hacia fuera.' },
  'human-flag': { agarres: ['neutro', 'prono'], nota: 'Mano de arriba en prono, tirando. La de abajo, con los dedos hacia el suelo, empujando.' },
}

export function getAgarre(id: AgarreId) {
  return AGARRES.find((a) => a.id === id)!
}
