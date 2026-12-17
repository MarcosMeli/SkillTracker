import type { Metrica } from '../lib/types'
import { GUIAS_MOVILIDAD } from './movilidad'

/**
 * Guía de cada progresión, en el mismo orden que `progresiones` en catalogo.json.
 * - como: instrucciones de ejecución.
 * - porque: qué aporta este paso hacia la skill.
 * - meta / series: criterio para pasar al siguiente paso (ej. 3 series de 8 reps).
 * - metrica: si el paso se mide distinto que la skill (ej. un hold dentro de una skill de reps).
 * - buscar: término en inglés para buscar vídeos de técnica.
 * Criterios inspirados en la Recommended Routine de r/bodyweightfitness (3×5-8 reps, holds de 10-30 s).
 */
export interface Guia {
  como: string
  porque: string
  meta: number
  series: number
  metrica?: Metrica
  buscar: string
}

const g = (como: string, porque: string, meta: number, series: number, buscar: string, metrica?: Metrica): Guia => ({
  como, porque, meta, series, buscar, metrica,
})

export const GUIAS: Record<string, Guia[]> = {
  'dead-hang': [
    g('Barra baja con los pies apoyados en el suelo o un cajón. Agarre completo (pulgar rodeando), brazos estirados, deja caer parte del peso en las manos.',
      'Acostumbra manos, muñecas y hombros a colgar sin cargar todo el peso. Base para cualquier ejercicio en barra.', 30, 3, 'assisted dead hang feet supported'),
    g('Cuélgate de la barra con los brazos totalmente estirados, hombros activos (sin encogerte hacia las orejas) y el cuerpo quieto, sin balanceo.',
      'Construye la fuerza de agarre y la salud de hombro que necesitan dominadas, toes to bar y levers.', 30, 3, 'dead hang proper form'),
    g('Igual que el anterior, buscando 60 s seguidos. Respira lento y mantén las costillas recogidas.',
      'Un agarre de 60 s hace que el agarre deje de ser el límite en series largas de dominadas o en holds.', 60, 2, 'dead hang 60 seconds grip'),
    g('Cuélgate de una mano, con la otra cerca por seguridad. Hombro activo y cuerpo quieto. Empieza con pocos segundos por lado.',
      'Agarre y estabilidad escapular unilateral: preparación para dominadas a un brazo y la bandera humana.', 15, 3, 'one arm dead hang progression'),
  ],
  'dominadas-supinas': [
    g('Barra a la altura de la cadera, cuerpo recto como una tabla. Tira hasta tocar la barra con el pecho, junta escápulas, baja controlado. Más horizontal = más difícil.',
      'Enseña a tirar con la espalda y a retraer escápulas con una carga menor que el peso corporal.', 10, 3, 'australian row inverted row form'),
    g('Sube con un salto o un cajón hasta tener la barbilla sobre la barra y baja lo más lento posible (3-5 s) hasta brazos estirados.',
      'La fase excéntrica es la más fuerte: crea fuerza en todo el recorrido antes de poder subir solo.', 5, 3, 'negative chin up eccentric'),
    g('Banda elástica atada a la barra bajo las rodillas o los pies. Dominada completa: desde brazos estirados hasta barbilla sobre la barra.',
      'Practicas el gesto completo con ayuda. Usa bandas cada vez más finas.', 8, 3, 'band assisted chin up'),
    g('Agarre supino (palmas hacia ti) al ancho de hombros. Desde brazos estirados hasta barbilla sobre la barra, sin patada. Baja controlado.',
      'La dominada de referencia. Con 3×8 tienes base para lastre, anillas y muscle-up.', 8, 3, 'chin up proper form'),
    g('Chin-up con peso (cinturón de lastre, mochila o mancuerna entre los pies). Empieza con +5 kg y la misma técnica estricta.',
      'Más fuerza máxima de tracción, lo que se traslada al front lever y al muscle-up.', 5, 3, 'weighted chin up'),
  ],
  'dominadas-prono': [
    g('Barra a la altura de la cadera, agarre prono, cuerpo recto. Tira hasta tocar la barra con el pecho y baja controlado.',
      'Fuerza de dorsales y escápulas sin cargar todo el peso.', 10, 3, 'australian row inverted row form'),
    g('Sube con un salto (palmas hacia delante) y baja lento, en 3-5 s, hasta brazos estirados.',
      'La excéntrica crea la fuerza para tu primera pull-up.', 5, 3, 'negative pull up eccentric'),
    g('Banda bajo rodillas o pies. Pull-up completa desde brazos estirados hasta barbilla sobre la barra.',
      'Volumen con el gesto real. Reduce la banda a medida que avanzas.', 8, 3, 'band assisted pull up'),
    g('Agarre prono algo más ancho que los hombros. Empieza colgando con escápulas activas, sube hasta la barbilla sobre la barra, sin kipping. Baja controlado.',
      'Base de casi todas las skills de tirón: muscle-up, front lever y bandera.', 8, 3, 'pull up proper form'),
    g('Pull-up estricta con lastre. Empieza con +5 kg.',
      'Más fuerza máxima: hace que las pull-ups con peso corporal se sientan ligeras y acelera el front lever.', 5, 3, 'weighted pull up'),
  ],
  'dominadas-anillas': [
    g('Anillas a la altura de la cadera, cuerpo recto. Tira girando las palmas hacia ti hasta las costillas y baja controlado.',
      'Las anillas son inestables: este remo enseña a estabilizarlas y a tirar con la espalda.', 10, 3, 'ring row form'),
    g('Sube con un salto con las anillas junto al pecho y baja lento (3-5 s), manteniéndolas cerca del cuerpo.',
      'Control excéntrico con la inestabilidad de las anillas.', 5, 3, 'ring pull up negative'),
    g('Dominada completa en anillas, dejando que las muñecas giren con naturalidad. Sube hasta las anillas a la altura del pecho alto.',
      'Más amable con codos y hombros que la barra. Prepara el muscle-up en anillas.', 8, 3, 'ring pull up'),
    g('Agarre falso: la muñeca apoyada sobre la anilla, la palma encima. Mantenlo toda la serie.',
      'El false grip es imprescindible para el muscle-up en anillas sin kipping.', 5, 3, 'false grip ring pull up'),
  ],
  'toes-to-bar': [
    g('Colgado de la barra, sube las rodillas al pecho redondeando la espalda baja y baja controlado, sin balanceo.',
      'Activa el abdomen colgado y enseña a controlar el balanceo.', 12, 3, 'hanging knee raise'),
    g('Colgado, sube las piernas estiradas hasta la horizontal (90°) y baja lento.',
      'Fuerza de flexores de cadera y abdomen con palanca larga: base del L-sit y del toes to bar.', 10, 3, 'hanging leg raise 90 degrees'),
    g('Desde colgado, sube las piernas hasta tocar la barra con los pies. Se permite un pequeño balanceo controlado.',
      'Recorrido completo: requiere compresión y control de cadera.', 10, 3, 'toes to bar tutorial'),
    g('Toes to bar sin balanceo: cada rep empieza quieta, piernas rectas, y baja en 2-3 s.',
      'Fuerza pura de compresión: se traslada al V-sit, al dragon flag y al front lever.', 10, 3, 'strict toes to bar'),
  ],
  'dragon-flag': [
    g('Tumbado en un banco, agárrate detrás de la cabeza. Sube las rodillas recogidas hasta apoyarte en los hombros y baja despacio con la cadera alineada.',
      'Enseña el apoyo en la espalda alta y el control excéntrico con poca palanca.', 5, 3, 'dragon flag negative tuck'),
    g('Mantén el cuerpo en línea desde los hombros hasta las rodillas con las piernas recogidas. Sube y baja sin doblar la cadera.',
      'Primer paso con el cuerpo en tabla: el abdomen debe impedir que la cadera se doble.', 5, 3, 'tuck dragon flag'),
    g('Igual que el tuck, pero con una pierna extendida y la otra recogida. Alterna las piernas.',
      'Aumenta la palanca poco a poco antes de la versión completa.', 5, 3, 'single leg dragon flag'),
    g('Desde arriba con el cuerpo recto, baja en 5 s hasta casi tocar el banco sin doblar la cadera.',
      'La excéntrica completa crea la fuerza para subir con el cuerpo recto.', 5, 3, 'dragon flag negative'),
    g('Cuerpo recto de hombros a pies, sube y baja controlado sin doblar la cadera.',
      'Skill completa: core anterior muy fuerte, útil para el front lever.', 5, 3, 'dragon flag full'),
  ],
  'l-sit': [
    g('En paralelas o en el suelo, brazos bloqueados y hombros hundidos (lejos de las orejas). Rodillas dobladas y pies apoyados ligeramente.',
      'Enseña la depresión escapular y el soporte con brazos rectos.', 30, 3, 'foot supported l-sit'),
    g('Igual, con una pierna estirada al frente en el aire y la otra apoyada o recogida. Alterna.',
      'Primera carga real de compresión de cadera.', 20, 3, 'one leg l-sit'),
    g('Rodillas al pecho y pies en el aire, brazos bloqueados y hombros hundidos.',
      'La versión del RR para construir tiempo bajo tensión antes del L completo.', 20, 3, 'tuck l-sit'),
    g('Piernas estiradas y juntas a la altura de la cadera, puntas de los pies estiradas, brazos bloqueados.',
      'Skill clave: base del V-sit y del manna, y mucha fuerza de tríceps y core.', 20, 3, 'l-sit tutorial'),
    g('Desde el L-sit, sube las piernas por encima de la horizontal llevando la cadera hacia atrás.',
      'Compresión avanzada, de camino al manna.', 10, 3, 'v-sit progression'),
  ],
  fondos: [
    g('En paralelas, brazos bloqueados, hombros hundidos y cuerpo quieto.',
      'Estabilidad de hombro arriba de las paralelas, antes de doblar los codos.', 30, 3, 'parallel bar support hold', 'segundos'),
    g('Sube con un salto a brazos estirados y baja en 3-5 s hasta los hombros por debajo de los codos.',
      'Fuerza excéntrica y movilidad del hombro en el fondo del rango.', 5, 3, 'negative dips'),
    g('Bajada hasta los hombros por debajo de los codos, cuerpo ligeramente inclinado, y subida hasta bloquear.',
      'Ejercicio de empuje base: pecho, tríceps y la transición del muscle-up.', 8, 3, 'parallel bar dips form'),
    g('Fondos en anillas: anillas pegadas al cuerpo, giradas hacia fuera (RTO) arriba.',
      'Exige estabilidad y prepara para el muscle-up en anillas.', 8, 3, 'ring dips'),
  ],
  flexiones: [
    g('Manos en un banco o una pared, cuerpo recto, codos a unos 45°. Baja hasta tocar con el pecho.',
      'Patrón correcto de flexión con menos carga.', 12, 3, 'incline push up form'),
    g('Manos bajo los hombros, cuerpo recto (glúteos y abdomen apretados), pecho al suelo y bloquea arriba.',
      'Empuje horizontal base, estabilidad de core y de escápula.', 15, 3, 'push up proper form'),
    g('Manos juntas formando un rombo bajo el pecho y codos pegados.',
      'Más tríceps y pecho interno, de camino al empuje a un brazo.', 12, 3, 'diamond push up'),
    g('Manos a la altura de la cadera, dedos hacia fuera, cuerpo inclinado hacia delante. Mantén la inclinación toda la rep.',
      'Fortalece el hombro anterior en la posición de la planche.', 8, 3, 'pseudo planche push up'),
    g('Pies abiertos, una mano bajo el pecho y la otra a la espalda. Cuerpo recto sin rotar.',
      'Fuerza unilateral y anti-rotación.', 5, 3, 'one arm push up progression'),
  ],
  'muscle-up': [
    g('Dominada explosiva tocando la barra con el pecho (no la barbilla).',
      'El muscle-up exige subir mucho más alto que una dominada normal.', 5, 3, 'chest to bar pull up'),
    g('Dominada explosiva intentando que la barra llegue al ombligo, separando un poco el cuerpo de la barra.',
      'La altura y la potencia hacen posible la transición.', 5, 3, 'explosive pull up for muscle up'),
    g('Con una banda, practica pasar del tirón al empuje sobre la barra (muñecas por encima) y termina con un fondo.',
      'Practica la transición, que es la parte técnica, con ayuda.', 5, 3, 'muscle up transition band'),
    g('Muscle-up en barra: tirón explosivo, transición rápida de muñecas y fondo hasta bloquear. Poco kipping.',
      'Skill completa: une tirón y empuje.', 3, 3, 'bar muscle up tutorial'),
    g('En anillas con false grip: tirón a las costillas, transición cerrando las anillas y fondo en anillas.',
      'Versión más estricta y exigente.', 3, 3, 'ring muscle up false grip'),
  ],
  'front-lever': [
    g('Colgado, rodillas al pecho, espalda paralela al suelo y brazos rectos; empuja la barra hacia la cadera.',
      'Enseña la depresión escapular con brazos rectos con la palanca más corta.', 15, 3, 'tuck front lever'),
    g('Igual, con la espalda plana y la cadera abierta a 90°, con las rodillas más lejos del pecho.',
      'La palanca aumenta mucho: es el paso más largo de la progresión.', 15, 3, 'advanced tuck front lever'),
    g('Una pierna estirada y la otra en advanced tuck. Alterna los lados.',
      'Puente entre el advanced tuck y el straddle.', 10, 3, 'one leg front lever'),
    g('Piernas estiradas y abiertas, cuerpo horizontal y cadera extendida.',
      'Casi la palanca completa, con algo de ventaja.', 10, 3, 'straddle front lever'),
    g('Cuerpo recto horizontal con piernas juntas, brazos bloqueados y escápulas deprimidas.',
      'Skill completa: tirón con brazos rectos al máximo.', 10, 2, 'full front lever'),
  ],
  'back-lever': [
    g('En anillas o barra, pasa por skin the cat hasta colgar con los hombros en extensión. Entra y sal despacio.',
      'Prepara la movilidad y los tendones del hombro y el bíceps para la extensión. ¡No te lo saltes!', 30, 3, 'german hang'),
    g('Boca abajo, rodillas al pecho, espalda horizontal y brazos rectos.',
      'Primer hold de back lever con la palanca corta.', 15, 3, 'tuck back lever'),
    g('Espalda plana y cadera a 90°.',
      'Aumenta la palanca y fortalece el pecho y el bíceps en estiramiento.', 15, 3, 'advanced tuck back lever'),
    g('Piernas estiradas y abiertas, cuerpo horizontal.',
      'Antesala del full.', 10, 3, 'straddle back lever'),
    g('Cuerpo recto horizontal boca abajo, piernas juntas, brazos rectos.',
      'Skill completa de empuje y tirón con brazos rectos.', 10, 2, 'full back lever'),
  ],
  planche: [
    g('En posición de flexión, inclínate hacia delante con los hombros pasando las manos y los brazos bloqueados, con protracción (espalda alta redondeada).',
      'Fortalece el hombro anterior y la muñeca con brazos rectos, la base de toda la planche.', 30, 3, 'planche lean'),
    g('En cuclillas, manos en el suelo, rodillas sobre los codos; inclínate hasta levantar los pies.',
      'Equilibrio sobre las manos y primera vez sin pies.', 30, 3, 'frog stand'),
    g('Rodillas al pecho, pies en el aire, brazos rectos y espalda redondeada (sin apoyar las rodillas en los codos).',
      'La primera planche real.', 15, 3, 'tuck planche'),
    g('Espalda plana y cadera abierta, brazos rectos.',
      'Gran salto de palanca; aquí se gana la mayoría de la fuerza.', 15, 3, 'advanced tuck planche'),
    g('Piernas abiertas y estiradas, cuerpo horizontal.',
      'Casi la palanca completa.', 10, 3, 'straddle planche'),
    g('Cuerpo recto horizontal con piernas juntas, apoyado solo en las manos.',
      'Una de las skills de empuje más difíciles.', 10, 2, 'full planche'),
  ],
  handstand: [
    g('Pies en un cajón y cadera sobre los hombros formando una L invertida. Empuja el suelo y lleva las orejas entre los brazos.',
      'Fuerza y posición de hombro por encima de la cabeza.', 30, 3, 'pike hold box handstand'),
    g('Pecho mirando a la pared (subiendo con los pies por la pared), manos a 10-20 cm, cuerpo en línea.',
      'Practicas la línea recta sin preocuparte del equilibrio.', 60, 2, 'chest to wall handstand'),
    g('Sube con una patada controlada y aguanta lo que puedas; sal con una rueda lateral (pirueta) si te pasas.',
      'Aprendes la entrada y la salida segura.', 5, 3, 'handstand kick up bail'),
    g('Handstand libre: corrige con los dedos (si caes hacia delante) y la base de la palma.',
      'Primer equilibrio estable.', 10, 3, 'freestanding handstand'),
    g('Lo mismo, durante 30 s seguidos con la línea limpia.',
      'Base para HSPU libre y press.', 30, 2, 'handstand 30 seconds'),
  ],
  hspu: [
    g('Pies en el suelo, cadera alta en V invertida, baja la cabeza delante de las manos (triángulo) y empuja.',
      'Empuje vertical con parte del peso.', 10, 3, 'pike push up'),
    g('Igual, con los pies en un cajón para cargar más los hombros.',
      'Más carga y un ángulo más vertical.', 8, 3, 'elevated pike push up'),
    g('Contra la pared, baja hasta la cabeza en el suelo (o en un cojín) y empuja hasta bloquear.',
      'El HSPU completo con la pared para el equilibrio.', 5, 3, 'wall handstand push up'),
    g('Sin pared: baja controlado manteniendo el equilibrio y empuja.',
      'Fuerza más equilibrio.', 3, 3, 'freestanding handstand push up'),
  ],
  'human-flag': [
    g('En una barra vertical, brazo de arriba tirando y el de abajo empujando. Cuerpo vertical con los pies en el aire.',
      'Aprendes el agarre tirar-empujar y cargas el oblicuo.', 10, 3, 'vertical flag'),
    g('Lleva la cadera hacia la horizontal con las rodillas recogidas.',
      'Primera bandera con palanca corta.', 10, 3, 'tuck human flag'),
    g('Piernas abiertas y estiradas, cuerpo horizontal.',
      'Aumenta la palanca reduciendo la distancia.', 5, 3, 'straddle human flag'),
    g('Cuerpo recto horizontal con piernas juntas.',
      'Skill completa.', 5, 2, 'full human flag'),
  ],
  'pistol-squat': [
    g('Sentadilla profunda con los talones en el suelo y el pecho erguido; aguanta abajo.',
      'Movilidad de tobillo y cadera para el pistol.', 20, 3, 'deep squat form'),
    g('Pie de atrás en un banco, baja la rodilla de atrás hacia el suelo.',
      'Fuerza a una pierna con apoyo extra.', 10, 3, 'bulgarian split squat'),
    g('Pistol sentándote en un cajón y levantándote sin impulso; baja el cajón con el tiempo.',
      'Rango parcial a una pierna.', 8, 3, 'box pistol squat'),
    g('Pistol completo con un disco o mancuerna al frente como contrapeso.',
      'El peso adelante facilita el equilibrio en la parte baja.', 5, 3, 'counterbalance pistol squat'),
    g('Una pierna estirada al frente, baja hasta abajo del todo y sube sin ayuda.',
      'Skill completa de fuerza, equilibrio y movilidad.', 8, 3, 'pistol squat tutorial'),
  ],
  'nordic-curl': [
    g('Rodillas en una superficie blanda, tobillos sujetos y una banda en el pecho. Baja lento con la cadera extendida.',
      'Excéntrica de isquios con ayuda.', 5, 3, 'band assisted nordic curl'),
    g('Sin banda, baja lo más lento posible y frena con las manos abajo; vuelve empujando.',
      'Gran estímulo excéntrico: protege de lesiones de isquios.', 5, 3, 'nordic curl negative'),
    g('Baja lento, empuja el suelo un poco con las manos y sube con los isquios.',
      'Fase concéntrica con poca ayuda.', 5, 3, 'nordic curl hand assist'),
    g('Baja y sube solo con los isquios, con la cadera extendida.',
      'Skill completa.', 5, 3, 'full nordic curl'),
  ],
  'shrimp-squat': [
    g('Zancada estática con el pie de atrás apoyado, bajando la rodilla hacia el suelo.',
      'Fuerza básica a una pierna.', 12, 3, 'split squat form'),
    g('Agarra el pie de atrás y baja tocando el suelo con la rodilla, sujetándote a un apoyo.',
      'Patrón de shrimp con ayuda.', 8, 3, 'assisted shrimp squat'),
    g('Shrimp sin ayuda hasta una altura (un cojín o un bloque) bajo la rodilla.',
      'Rango parcial.', 8, 3, 'shrimp squat progression'),
    g('Sin ayuda, la rodilla de atrás toca el suelo, agarrándote el pie de atrás.',
      'Skill completa de cuádriceps.', 8, 3, 'shrimp squat full'),
  ],
  'calf-raise': [
    g('De pie en un escalón, sube a puntillas y baja el talón por debajo del escalón.',
      'Fuerza de gemelo y tendón de Aquiles.', 20, 3, 'calf raise step'),
    g('Lo mismo con una pierna, sujetándote con la mano para el equilibrio.',
      'Duplica la carga.', 15, 3, 'single leg calf raise'),
    g('Una pierna, rango completo con pausa arriba y abajo.',
      'Tendón robusto para saltos y carrera.', 20, 3, 'single leg calf raise full range'),
  ],
}

export function guiaDe(skillId: string, nivel: number): Guia | undefined {
  return GUIAS[skillId]?.[nivel] ?? GUIAS_MOVILIDAD[skillId]?.[nivel]
}

export function urlVideo(g: Guia): string {
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(g.buscar)}`
}

export const RR_URL = 'https://www.reddit.com/r/bodyweightfitness/wiki/kb/recommended_routine/'
