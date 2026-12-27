/** Cómo abandonar o caer de cada skill sin lastimarte. */
export interface Salida {
  /** una línea: lo más importante */
  clave: string
  /** pasos concretos */
  pasos: string[]
}

export const SALIDAS: Record<string, Salida> = {
  'dead-hang': { clave: 'Suelta con las rodillas flexionadas, no con el cuerpo rígido.', pasos: ['Antes de que el agarre ceda, apoya los pies en un cajón o baja con un salto controlado.', 'Cae sobre la planta, con rodillas flexionadas.', 'Si el hombro pincha, para: no aguantes "un segundo más".'] },
  'dominadas-supinas': { clave: 'Baja el cuerpo en vez de soltarte desde arriba.', pasos: ['Si no puedes subir, baja controlado (negativa) hasta brazos estirados.', 'Nunca sueltes de golpe con los brazos doblados: el codo y el bíceps pagan la caída.', 'Para la serie cuando la técnica se rompa, no cuando el músculo se rinda.'] },
  'dominadas-prono': { clave: 'Baja el cuerpo en vez de soltarte desde arriba.', pasos: ['Si te quedas a medias, baja lento hasta brazos estirados y suelta desde colgado.', 'Evita saltar con los hombros fríos desde la parte alta.', 'Deja 1-2 reps en reserva en las series estrictas.'] },
  'dominadas-anillas': { clave: 'Si las anillas se abren, baja ya: no las pelees.', pasos: ['Baja con control hasta colgar y suelta con los pies al suelo.', 'Si pierdes el false grip, no intentes recuperarlo en el aire.', 'Pon las anillas a una altura desde la que puedas caer de pie.'] },
  'toes-to-bar': { clave: 'Baja las piernas despacio y suelta desde colgado.', pasos: ['Si las piernas no llegan, déjalas caer controladas, sin péndulo.', 'Cuando el agarre falle, baja al suelo; no sigas balanceándote.', 'Bájalas antes de que la lumbar se arquee.'] },
  'dragon-flag': { clave: 'Si la cadera cae, recoge las piernas y apoya.', pasos: ['Dobla las rodillas al pecho para salir de la fase más difícil.', 'Apoya la espalda alta y los pies al banco, nunca el cuello.', 'Sal por el lado de las piernas, no de golpe sobre la zona lumbar.'] },
  'l-sit': { clave: 'Apoya los pies o dobla las rodillas, no te dejes caer.', pasos: ['Baja las piernas despacio y apoya los pies.', 'Si los hombros se encogen hacia las orejas, termina la serie.', 'Practica sobre paralelas bajas o parallettes.'] },
  fondos: { clave: 'Baja con control y sal por abajo, nunca saltando atrás.', pasos: ['Si te quedas abajo, apoya los pies en el suelo o un cajón.', 'No rebotes en el fondo: los hombros lo notan.', 'Para antes de que el pecho se hunda entre los hombros.'] },
  flexiones: { clave: 'Si no puedes subir, baja el cuerpo entero hasta el suelo.', pasos: ['Baja hasta el suelo con el cuerpo recto y descansa.', 'Si las muñecas protestan, apoya los puños o las paralelas.', 'Para antes de que la cadera se hunda.'] },
  'muscle-up': { clave: 'Si se atasca en la transición, vuelve abajo con control.', pasos: ['Desde la parte alta, baja lento a brazos estirados y suelta desde colgado.', 'Cerca del suelo y con un colchón, para practicar la transición.', 'Nunca sueltes en plena transición: los codos son los que reciben.'] },
  'front-lever': { clave: 'Sal por abajo: baja las piernas y vuelve a colgar.', pasos: ['Al perder la línea, baja las piernas en tuck y vuelve a colgar.', 'No sueltes la barra con el cuerpo horizontal.', 'Para si el hombro o el codo punza; un lever con dolor no es un lever.'] },
  'back-lever': { clave: 'Sal hacia el tuck y baja con los pies al suelo.', pasos: ['Recoge las rodillas y rota hacia delante para volver a colgar.', 'No fuerces el hombro en la posición abierta: es el punto débil.', 'Usa anillas bajas o un colchón durante el aprendizaje.'] },
  planche: { clave: 'Apoya los pies y baja las caderas, no los codos.', pasos: ['Cuando las caderas caigan, baja los pies al suelo.', 'Las muñecas son lo primero: calienta antes y sal si duelen.', 'Practica sobre parallettes con un colchón a un lado.'] },
  handstand: { clave: 'Aprende a salir de lado antes de aprender a quedarte.', pasos: ['Si pierdes el equilibrio, gira una mano y sal en "rueda" (cartwheel) hacia un lado.', 'Entrena la salida contra una pared hasta que sea automática.', 'Si caes, tira con las manos las caderas hacia atrás y cae de pie.'] },
  hspu: { clave: 'Sal por detrás con los pies, o baja el cuerpo despacio.', pasos: ['Si te atascas abajo, no empujes con el cuello: rueda hacia delante si hay colchón.', 'Controla la cabeza: que no golpee el suelo.', 'Contra pared o con colchón mientras aprendes.'] },
  'human-flag': { clave: 'Baja las piernas y suelta el agarre inferior, no el de arriba.', pasos: ['Si pierdes la posición, baja las piernas despacio.', 'Hombros y costillas pagan los errores: calienta bien y no encadenes intentos.', 'Practica en un poste con suelo blando.'] },
  'pistol-squat': { clave: 'Si pierdes el equilibrio, siéntate hacia atrás o apoya la otra pierna.', pasos: ['Ten un cajón o una silla detrás para caer sentado.', 'Mantén el talón pegado al suelo; si se levanta, sube un poco.', 'Para si la rodilla se mete hacia dentro.'] },
  'nordic-curl': { clave: 'Frena con las manos, no con la cara.', pasos: ['Pon las manos delante para amortiguar si caes.', 'Hazlo sobre una superficie blanda.', 'Para si notas un tirón en el isquio: no insistas.'] },
  'shrimp-squat': { clave: 'Apoya la mano en una pared o baja la rodilla despacio.', pasos: ['Si no puedes subir, baja la rodilla trasera al suelo con un cojín.', 'Cuida la rodilla: ni rebotes ni giros.', 'Usa una pared o un poste hasta que el equilibrio sea estable.'] },
  'calf-raise': { clave: 'Baja el talón despacio, sin rebotar en el fondo.', pasos: ['Agárrate a una pared si pierdes el equilibrio.', 'Controla la bajada: el Aquiles agradece la lentitud.', 'Para si notas un pinchazo en el tendón.'] },
}

export function salidaDe(skillId: string): Salida | undefined {
  return SALIDAS[skillId]
}
