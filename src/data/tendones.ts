/**
 * Fortalecimiento de tendones. Los tendones se adaptan más lento que el músculo (semanas o meses),
 * así que conviene trabajarlos aparte, 2-3 veces por semana, con carga lenta y sin llegar al fallo.
 * Progresión típica: isométricos (calman el dolor) → excéntricos lentos → carga pesada y lenta → elástico.
 * Basado en guías públicas de rehabilitación de tendinopatías (isométricos de Rio et al., excéntricos de
 * Alfredson, heavy slow resistance de Kongsgaard) y prehab de calistenia; es orientativo.
 */

export interface EjTendon {
  nombre: string
  dosis: string
  como: string
  buscar: string
}

export interface Tendon {
  id: string
  nombre: string
  detalle: string
  /** skills que cargan este tendón */
  skills: string[]
  progresion: EjTendon[]
}

const e = (nombre: string, dosis: string, como: string, buscar: string): EjTendon => ({ nombre, dosis, como, buscar })

export const TENDONES: Tendon[] = [
  {
    id: 'munecas',
    nombre: 'Muñecas y antebrazo',
    detalle: 'Flexores y extensores de la muñeca. Cargan todo el peso en los apoyos.',
    skills: ['planche', 'handstand', 'hspu', 'flexiones', 'l-sit', 'fondos', 'human-flag'],
    progresion: [
      e('Isométrico de muñeca con banda', '5 × 45 s', 'Sostén la muñeca recta contra una banda o mancuerna ligera, hacia arriba y hacia abajo.', 'isometric wrist extension band'),
      e('Curl y curl invertido de muñeca lentos', '3 × 15, 3 s bajando', 'Antebrazo apoyado en el muslo, con mancuerna o botella. Sube en 1 s, baja en 3 s.', 'wrist curl reverse wrist curl slow'),
      e('Flexiones de muñeca en cuadrupedia', '3 × 12', 'Palmas en el suelo, levanta y baja el talón de la mano. Luego con el dorso apoyado.', 'wrist push ups calisthenics'),
      e('Planche lean con carga progresiva', '5 × 20 s', 'Palmas planas, hombros por delante de las manos. Avanza unos centímetros cada semana.', 'planche lean wrist conditioning'),
    ],
  },
  {
    id: 'codos',
    nombre: 'Codos',
    detalle: 'Bíceps distal y epicóndilos. Los brazos rectos (levers, planche) los cargan mucho.',
    skills: ['front-lever', 'back-lever', 'planche', 'muscle-up', 'human-flag', 'dominadas-supinas', 'dominadas-prono', 'dominadas-anillas'],
    progresion: [
      e('Curl isométrico a 90°', '5 × 45 s', 'Con banda o mancuerna moderada, codo a 90°. Sin dolor o como mucho 3/10.', 'isometric bicep curl tendon'),
      e('Curl excéntrico lento', '3 × 8, 4 s bajando', 'Sube con ayuda de la otra mano y baja en 4 s con un brazo.', 'eccentric bicep curl slow'),
      e('Extensión de muñeca excéntrica (codo de tenista)', '3 × 15', 'Con barra flexible o mancuerna ligera: baja lento con el codo estirado.', 'tyler twist eccentric wrist extension'),
      e('Curl de bíceps en anillas', '3 × 10, 3 s bajando', 'Cuerpo inclinado, codos altos. Más horizontal = más carga.', 'ring bicep curl'),
      e('Curl en anillas con brazos casi rectos', '3 × 6, lento', 'Prepara el tendón para back lever y planche. Inclinación poca al principio.', 'straight arm ring curl'),
    ],
  },
  {
    id: 'dedos',
    nombre: 'Dedos y agarre',
    detalle: 'Poleas y flexores de los dedos. Todo lo que es colgarse.',
    skills: ['dead-hang', 'dominadas-prono', 'dominadas-supinas', 'dominadas-anillas', 'muscle-up', 'front-lever', 'toes-to-bar', 'human-flag'],
    progresion: [
      e('Abrir y cerrar la mano con goma', '3 × 30', 'Goma elástica alrededor de los dedos: ábrelos contra la resistencia y cierra el puño.', 'finger extensor band exercise'),
      e('Colgados cortos activos', '6 × 10 s, 1 min descanso', 'A dos manos, lejos del fallo. Mejor muchas series cortas que una larga.', 'dead hang repeaters grip'),
      e('Colgado con toalla', '4 × 15 s', 'Toallas sobre la barra, agarre más grueso y exigente para los dedos.', 'towel hang grip strength'),
      e('Colgado a una mano asistido', '4 × 10 s por mano', 'Una mano en la barra y la otra en una banda o toalla, ayudando lo justo.', 'assisted one arm hang'),
    ],
  },
  {
    id: 'hombros',
    nombre: 'Hombros (manguito rotador)',
    detalle: 'Manguito rotador y bíceps largo. Equilibran tanto empuje y tirón.',
    skills: ['handstand', 'hspu', 'back-lever', 'muscle-up', 'planche', 'fondos', 'german-hang-mov'],
    progresion: [
      e('Rotación externa isométrica en pared', '5 × 30 s por lado', 'Codo pegado al cuerpo a 90°, empuja el dorso de la mano contra la pared.', 'isometric external rotation wall'),
      e('Rotación externa con banda', '3 × 15 lento', 'Codo pegado al costado, gira hacia fuera en 2 s y vuelve en 3 s.', 'band external rotation'),
      e('Y-T-W boca abajo', '3 × 8 de cada', 'Tumbado boca abajo o inclinado, pulgares arriba, escápulas atrás y abajo.', 'prone YTW exercise'),
      e('Skin the cat lento', '3 × 3, 5 s bajando', 'Entra y sal del German hang despacio. Solo hasta donde no duela.', 'skin the cat slow tutorial'),
      e('Cuban press', '3 × 10', 'Mancuerna o disco ligero: remo alto, rota hacia arriba y empuja.', 'cuban press'),
    ],
  },
  {
    id: 'rodillas',
    nombre: 'Rodillas (tendón rotuliano)',
    detalle: 'Las sentadillas a una pierna y profundas lo cargan mucho.',
    skills: ['pistol-squat', 'shrimp-squat', 'sentadilla-profunda'],
    progresion: [
      e('Sentadilla en pared isométrica', '5 × 45 s', 'Rodillas a 60-90°. Molestia como mucho 3/10.', 'wall sit isometric patellar tendon'),
      e('Spanish squat con banda', '5 × 45 s', 'Banda fuerte detrás de las rodillas, tronco recto, baja hasta 90°.', 'spanish squat band'),
      e('Bajada de escalón excéntrica', '3 × 10 por pierna, 4 s', 'De pie en un escalón, baja el otro talón al suelo despacio.', 'eccentric step down'),
      e('Sentadilla con talones elevados lenta', '3 × 12, 3 s bajando', 'Talones sobre un disco o libro, rodillas por delante de los dedos.', 'heels elevated squat slow'),
      e('Sentadilla búlgara profunda', '3 × 8 por pierna', 'Rodilla de delante bien por delante del pie. Lento y controlado.', 'deep bulgarian split squat knee over toes'),
    ],
  },
  {
    id: 'aquiles',
    nombre: 'Aquiles y tobillo',
    detalle: 'Tendón de Aquiles y gemelos. Saltos, pistol y elevaciones de talón.',
    skills: ['calf-raise', 'pistol-squat', 'shrimp-squat', 'sentadilla-profunda'],
    progresion: [
      e('Elevación de talones isométrica', '5 × 45 s', 'A dos piernas, de puntillas a media altura.', 'isometric calf raise hold'),
      e('Elevación excéntrica en escalón', '3 × 15 por pierna', 'Sube con dos piernas y baja con una en 3 s, por debajo del escalón.', 'alfredson eccentric heel drop'),
      e('Elevación con rodilla flexionada', '3 × 15 por pierna', 'Trabaja el sóleo, que protege mucho el Aquiles.', 'bent knee calf raise soleus'),
      e('Saltos a la comba', '3 × 60 s', 'Saltos bajos y rápidos, rodillas suaves.', 'jump rope basic bounce'),
      e('Pogo jumps', '3 × 20', 'Saltos rígidos con los tobillos, sin doblar mucho las rodillas.', 'pogo jumps'),
    ],
  },
]

export const PRINCIPIOS_TENDONES = [
  '2-3 veces por semana, con al menos un día de descanso entre sesiones del mismo tendón.',
  'Lento y pesado, nunca al fallo. Las molestias deben ser como mucho 3 de 10 y no empeorar al día siguiente.',
  'Los isométricos de 30-45 s calman el dolor: buenos como calentamiento antes de entrenar la skill.',
  'Sube de ejercicio cuando hagas la dosis completa 4 sesiones sin molestias. Los tendones tardan meses en adaptarse.',
]

/** Sesiones necesarias en un ejercicio antes de sugerir el siguiente. */
export const SESIONES_PARA_SUBIR = 4
