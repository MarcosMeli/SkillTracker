/** Errores comunes de cada skill y cómo corregirlos. */
export interface ErrorComun {
  error: string
  /** qué hacer para corregirlo */
  corregir: string
}

export const ERRORES: Record<string, ErrorComun[]> = {
  'dead-hang': [
    { error: 'Hombros pegados a las orejas, colgando de las articulaciones', corregir: 'Baja un poco los hombros, como si quisieras alargar el cuello. Brazos estirados, sin doblar los codos.' },
    { error: 'Agarrar solo con los dedos', corregir: 'Mete la barra en la base de los dedos y cierra el pulgar alrededor.' },
    { error: 'Aguantar la respiración', corregir: 'Respira por la nariz a ritmo lento: aguantarás más y el cuerpo dejará de balancearse.' },
  ],
  'dominadas-supinas': [
    { error: 'No estirar los brazos abajo', corregir: 'Empieza cada rep con los codos estirados. Si pierdes reps, haz menos y completas.' },
    { error: 'Estirar el cuello para pasar la barbilla', corregir: 'Mira al frente y piensa en llevar el pecho a la barra, no la cabeza.' },
    { error: 'Tirar solo con los brazos', corregir: 'Antes de doblar los codos, baja los hombros. Luego lleva los codos hacia las costillas.' },
    { error: 'Dolor en la parte interna del codo', corregir: 'Junta o separa un poco las manos, o alterna con agarre neutro y baja volumen unos días.' },
  ],
  'dominadas-prono': [
    { error: 'Balancearse o dar patadas para subir', corregir: 'Aprieta glúteos y abdomen con los pies un poco adelantados. Si no sale estricta, usa banda o negativas.' },
    { error: 'Codos muy abiertos hacia los lados', corregir: 'Manos algo más anchas que los hombros y codos apuntando un poco hacia delante.' },
    { error: 'Dejarse caer en la bajada', corregir: 'Baja en 2-3 segundos: la bajada controlada es donde más fuerza ganas.' },
    { error: 'Empezar con los hombros sueltos', corregir: 'Haz primero una dominada escapular: baja los hombros sin doblar los codos y después tira.' },
  ],
  'dominadas-anillas': [
    { error: 'Las anillas se abren al subir', corregir: 'Mantén las anillas cerca del cuerpo y los codos pegados a las costillas.' },
    { error: 'Forzar el giro de las manos', corregir: 'Deja que las anillas giren solas: palmas al frente abajo y hacia ti arriba.' },
    { error: 'Perder el false grip a mitad de la serie', corregir: 'Cuélgate primero en false grip 10-20 s y haz pocas reps. Para la serie cuando la muñeca resbale.' },
  ],
  'toes-to-bar': [
    { error: 'Usar el balanceo en vez del abdomen', corregir: 'Para el cuerpo entre reps y baja las piernas en 2-3 segundos.' },
    { error: 'Subir las piernas sin girar la pelvis', corregir: 'Al pasar de 90°, enrolla la pelvis hacia las costillas. Sin ese giro trabaja sobre todo la cadera.' },
    { error: 'Colgar con los hombros sueltos', corregir: 'Empuja la barra hacia abajo con los brazos estirados: te da una base estable.' },
  ],
  'dragon-flag': [
    { error: 'Doblar la cadera al bajar', corregir: 'Aprieta glúteos y piensa en una línea de hombros a pies. Si se rompe, recoge una pierna.' },
    { error: 'Apoyar el peso en el cuello', corregir: 'El apoyo va en la parte alta de la espalda. Tira fuerte del agarre para descargar el cuello.' },
    { error: 'Arquear la zona lumbar', corregir: 'Mantén las costillas abajo y baja solo hasta donde la espalda no se arquee.' },
  ],
  'l-sit': [
    { error: 'Hombros encogidos', corregir: 'Empuja el suelo y aleja los hombros de las orejas antes de levantar los pies.' },
    { error: 'Codos doblados', corregir: 'Bloquea los codos. Si no puedes, vuelve al paso anterior o usa paralelas.' },
    { error: 'Rodillas que se doblan', corregir: 'Aprieta los cuádriceps y estira la punta del pie. Si tiran los isquios, trabaja el pike.' },
    { error: 'Caderas detrás de las manos', corregir: 'Inclina un poco el tronco hacia delante y lleva la cadera entre las manos.' },
  ],
  fondos: [
    { error: 'Bajar con los hombros hacia delante y arriba', corregir: 'Hombros lejos de las orejas y pecho abierto. Baja hasta que el hombro quede a la altura del codo, no más.' },
    { error: 'Codos muy abiertos', corregir: 'Llévalos hacia atrás, con los antebrazos casi verticales.' },
    { error: 'No bloquear arriba', corregir: 'Termina cada rep con los codos estirados y empujando las barras hacia abajo.' },
    { error: 'Pasar a anillas demasiado pronto', corregir: 'Aguanta antes 30 s de apoyo estable en anillas con las palmas giradas hacia delante.' },
  ],
  flexiones: [
    { error: 'Cadera caída o culo arriba', corregir: 'Aprieta glúteos y abdomen: una línea de la cabeza a los talones. Si se rompe, inclínalas en un banco.' },
    { error: 'Codos a 90° del cuerpo', corregir: 'Llévalos a unos 45°, como una flecha y no como una T.' },
    { error: 'Medio recorrido', corregir: 'Pecho a un puño del suelo y codos estirados arriba.' },
    { error: 'Escápulas quietas', corregir: 'Arriba, empuja un poco más el suelo hasta separar las escápulas.' },
  ],
  'muscle-up': [
    { error: 'Pasar un brazo antes que el otro', corregir: 'Vuelve a la transición con banda hasta que suban los dos a la vez: hacerlo torcido castiga hombro y codo.' },
    { error: 'Tirar recto hacia arriba', corregir: 'Haz una curva: tira hacia atrás y luego lleva la barra a la cadera.' },
    { error: 'No tirar lo bastante alto', corregir: 'Trabaja dominadas explosivas hasta el pecho bajo o el ombligo antes de intentar la transición.' },
    { error: 'Dejarse caer al bajar', corregir: 'Practica la bajada lenta: enseña la transición y protege los hombros.' },
  ],
  'front-lever': [
    { error: 'Codos doblados', corregir: 'Brazos estirados siempre. Si se doblan, vuelve a una posición más recogida.' },
    { error: 'Cadera por debajo de los hombros', corregir: 'Empuja la barra hacia la cadera y aprieta glúteos. Mejor 5 s en línea que 15 s caído.' },
    { error: 'Escápulas sueltas', corregir: 'Hombros abajo y atrás antes de levantar el cuerpo, y mantenlos ahí.' },
    { error: 'Espalda redonda en advanced tuck', corregir: 'Aplana la espalda y abre la cadera a 90°. Es lo que prepara el straddle.' },
  ],
  'back-lever': [
    { error: 'Bajar rápido desde el german hang', corregir: 'Entra despacio: bíceps y hombro van muy estirados. Suma segundos semana a semana.' },
    { error: 'Codos doblados', corregir: 'Bloquéalos. Si molesta la parte interna del codo, usa agarre prono y una posición más fácil.' },
    { error: 'Arquear la espalda', corregir: 'Aprieta glúteos y mete costillas hasta tener una línea recta.' },
  ],
  planche: [
    { error: 'Codos doblados', corregir: 'Bloquea los codos y gíralos un poco hacia delante. Si ceden, inclínate menos.' },
    { error: 'Escápulas juntas', corregir: 'Empuja el suelo hasta redondear la parte alta de la espalda, y además baja los hombros.' },
    { error: 'Poca inclinación', corregir: 'Los hombros van por delante de las manos. Trabaja el planche lean con los pies apoyados.' },
    { error: 'Dolor de muñecas', corregir: 'Caliéntalas siempre, usa paralelas o gira un poco las manos hacia fuera.' },
  ],
  handstand: [
    { error: 'Espalda en forma de plátano', corregir: 'Mete costillas y aprieta glúteos. Practica mirando a la pared, con el pecho hacia ella.' },
    { error: 'Hombros hundidos', corregir: 'Empuja el suelo y lleva los hombros a las orejas (aquí sí).' },
    { error: 'Corregir el equilibrio con las piernas', corregir: 'Corrige con las manos: aprieta los dedos si te vas de espaldas y carga la palma si te caes hacia el pecho.' },
    { error: 'Dar la patada con mucha fuerza', corregir: 'Patea suave hasta quedarte corto y ajusta poco a poco. Aprende a salir girando de lado.' },
  ],
  hspu: [
    { error: 'Codos abiertos hacia los lados', corregir: 'Codos a unos 45° y antebrazos verticales.' },
    { error: 'Bajar la cabeza entre las manos', corregir: 'La cabeza va un poco por delante de las manos, formando un triángulo.' },
    { error: 'Arquear la espalda para subir', corregir: 'Aprieta abdomen y glúteos. Si no puedes, vuelve al pike push-up elevado.' },
    { error: 'Dejar caer la cabeza al suelo', corregir: 'Baja en 2-3 s y roza una colchoneta, sin rebotar.' },
  ],
  'human-flag': [
    { error: 'Doblar el brazo de abajo', corregir: 'El de abajo empuja completamente estirado y el de arriba tira.' },
    { error: 'Girar el pecho hacia el suelo', corregir: 'Pecho mirando al frente y cadera apilada. Empieza en vertical y baja poco a poco.' },
    { error: 'Entrenar solo el lado bueno', corregir: 'Empieza por el lado débil y haz el mismo tiempo en los dos.' },
  ],
  'pistol-squat': [
    { error: 'El talón se levanta', corregir: 'Trabaja la movilidad de tobillo, usa un contrapeso delante o pon un disco fino bajo el talón mientras tanto.' },
    { error: 'La rodilla se va hacia dentro', corregir: 'Que siga la línea del segundo dedo del pie. Si se escapa, vuelve a la pistol a caja.' },
    { error: 'Dejarse caer al final', corregir: 'Baja en 3 s a una caja, y ve bajando la caja.' },
  ],
  'nordic-curl': [
    { error: 'Doblar la cadera', corregir: 'Aprieta glúteos y mantén la línea de rodillas a hombros. Baja menos si hace falta.' },
    { error: 'Caer sin frenar en la segunda mitad', corregir: 'Usa una banda en el pecho para poder frenar todo el recorrido.' },
    { error: 'Empezar con mucho volumen', corregir: 'Con 2-3 series de 3-5 reps basta: las agujetas de isquios son fuertes. Protege también las rodillas con algo blando.' },
  ],
  'shrimp-squat': [
    { error: 'Golpear la rodilla de atrás', corregir: 'Baja controlado hasta rozar. Pon una colchoneta para calcular la distancia.' },
    { error: 'Tronco muy inclinado', corregir: 'Es normal inclinarse algo, pero mantén el pecho abierto y estira un brazo delante como contrapeso.' },
    { error: 'Impulsarse con el pie de atrás', corregir: 'Sujétalo con la mano o no lo apoyes: todo el trabajo es de la pierna de delante.' },
  ],
  'calf-raise': [
    { error: 'Rebotar abajo', corregir: 'Para 1 segundo abajo, con el gemelo estirado, y sube.' },
    { error: 'Medio recorrido', corregir: 'Usa un escalón: talón por debajo del borde y hasta la punta arriba.' },
    { error: 'Cargar el borde de fuera del pie', corregir: 'Empuja con el dedo gordo y mantén el tobillo recto.' },
  ],
  'pike-fold': [
    { error: 'Redondear la espalda para llegar más lejos', corregir: 'Inclina la pelvis hacia delante y dobla un poco las rodillas. Cuenta la cadera, no las manos.' },
    { error: 'Rebotar', corregir: 'Entra al soltar el aire y quédate quieto 30 s o más.' },
  ],
  pancake: [
    { error: 'Encorvarse hacia el suelo', corregir: 'Siéntate sobre un bloque y lleva el ombligo, no la cabeza, hacia delante.' },
    { error: 'Rodillas que caen hacia dentro', corregir: 'Rodillas y puntas de los pies mirando al techo.' },
  ],
  'spagat-frontal': [
    { error: 'Cadera abierta hacia un lado', corregir: 'Las dos crestas de la cadera miran al frente. Usa bloques en las manos y baja menos.' },
    { error: 'Peso sobre la rótula de atrás', corregir: 'Pon algo blando debajo y apoya el muslo, no la rótula.' },
  ],
  'spagat-lateral': [
    { error: 'Dolor en la cara interna de la rodilla', corregir: 'Sube la postura o apoya las rodillas: tiene que tirar el muslo, nunca la rodilla.' },
    { error: 'Pelvis metida hacia dentro', corregir: 'Lleva el culo un poco hacia atrás para dejar sitio a la cadera.' },
  ],
  puente: [
    { error: 'Todo el arco en la zona lumbar', corregir: 'Aprieta glúteos y lleva el pecho hacia la pared de detrás de las manos: tienen que abrirse los hombros.' },
    { error: 'Codos doblados', corregir: 'Eleva los pies en un banco hasta que puedas estirar los brazos.' },
  ],
  'german-hang-mov': [
    { error: 'Entrar rápido o soltarse de golpe', corregir: 'Entra con los pies apoyados y ve quitando ayuda poco a poco. Sal también despacio.' },
    { error: 'Aguantar un pinchazo delante del hombro', corregir: 'Debe tirar el pecho y el bíceps, sin pinchar. Si pincha, sube los pies o vuelve al paso anterior.' },
  ],
  'sentadilla-profunda': [
    { error: 'Los talones se levantan', corregir: 'Pon un disco o libro bajo los talones y trabaja el tobillo con la rodilla a la pared.' },
    { error: 'Las rodillas se van hacia dentro', corregir: 'Empújalas hacia fuera con los codos, en la línea de los pies.' },
    { error: 'Pecho hundido', corregir: 'Agárrate a un soporte y estira la columna; ve soltándote con las semanas.' },
  ],
  munecas: [
    { error: 'Cargar todo el peso desde el primer día', corregir: 'Empieza en cuadrupedia y mueve los hombros por delante de las manos poco a poco.' },
    { error: 'Levantar la base de la palma', corregir: 'Reparte el peso por toda la mano y retrocede hasta poder apoyarla.' },
  ],
}

export function erroresDe(skillId: string): ErrorComun[] {
  return ERRORES[skillId] ?? []
}
