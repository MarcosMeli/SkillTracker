/** Una señal corta por skill: lo único que hay que pensar durante la serie. */
export const SENALES: Record<string, string> = {
  'dead-hang': 'Hombros abajo, brazos largos',
  'dominadas-supinas': 'Pecho a la barra, codos a las costillas',
  'dominadas-prono': 'Hombros abajo, codos al suelo',
  'dominadas-anillas': 'Anillas pegadas, codos a las costillas',
  'toes-to-bar': 'Enrolla la pelvis, sin balanceo',
  'dragon-flag': 'Línea de hombros a pies, glúteos apretados',
  'l-sit': 'Empuja el suelo, piernas rectas',
  fondos: 'Hombros abajo, codos atrás',
  flexiones: 'Cuerpo tabla, codos a 45 grados',
  'muscle-up': 'Tira hacia la cadera, pecho sobre la barra',
  'front-lever': 'Escápulas abajo, cadera arriba',
  'back-lever': 'Hombros abiertos, cuerpo recto',
  planche: 'Empuja lejos, inclínate adelante',
  handstand: 'Empuja el suelo, costillas dentro',
  hspu: 'Codos adelante, abdomen apretado',
  'human-flag': 'Empuja abajo, tira arriba',
  'pistol-squat': 'Rodilla fuera, talón pegado',
  'nordic-curl': 'Cadera extendida, baja lento',
  'shrimp-squat': 'Torso erguido, rodilla controlada',
  'calf-raise': 'Sube alto, baja lento',
}

export function senalDe(skillId: string): string | undefined {
  return SENALES[skillId]
}
