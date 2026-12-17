/**
 * Qué desbloquea qué: para empezar una skill conviene tener estos niveles en otras.
 * nivel = índice de la progresión requerida (0-based).
 */
export const REQUISITOS: Record<string, { skillId: string; nivel: number }[]> = {
  'dominadas-supinas': [{ skillId: 'dead-hang', nivel: 1 }],
  'dominadas-prono': [{ skillId: 'dead-hang', nivel: 1 }],
  'dominadas-anillas': [{ skillId: 'dominadas-prono', nivel: 2 }],
  'toes-to-bar': [{ skillId: 'dead-hang', nivel: 1 }],
  'dragon-flag': [{ skillId: 'toes-to-bar', nivel: 1 }],
  'muscle-up': [
    { skillId: 'dominadas-prono', nivel: 3 },
    { skillId: 'fondos', nivel: 2 },
  ],
  'front-lever': [
    { skillId: 'dominadas-prono', nivel: 3 },
    { skillId: 'toes-to-bar', nivel: 1 },
  ],
  'back-lever': [
    { skillId: 'dominadas-prono', nivel: 2 },
    { skillId: 'fondos', nivel: 2 },
  ],
  fondos: [{ skillId: 'flexiones', nivel: 1 }],
  planche: [
    { skillId: 'flexiones', nivel: 3 },
    { skillId: 'l-sit', nivel: 2 },
  ],
  handstand: [{ skillId: 'flexiones', nivel: 1 }],
  hspu: [
    { skillId: 'handstand', nivel: 1 },
    { skillId: 'fondos', nivel: 2 },
  ],
  'human-flag': [
    { skillId: 'dominadas-prono', nivel: 3 },
    { skillId: 'handstand', nivel: 1 },
  ],
  'l-sit': [{ skillId: 'fondos', nivel: 0 }],
  'pistol-squat': [],
  'shrimp-squat': [{ skillId: 'pistol-squat', nivel: 1 }],
  'nordic-curl': [],
  'calf-raise': [],
  'dead-hang': [],
  flexiones: [],
}

/** Ramas del árbol, en orden de dificultad. */
export const RAMAS: { nombre: string; skills: string[] }[] = [
  { nombre: 'Tirón', skills: ['dead-hang', 'dominadas-supinas', 'dominadas-prono', 'dominadas-anillas', 'muscle-up', 'front-lever', 'human-flag'] },
  { nombre: 'Empuje', skills: ['flexiones', 'fondos', 'handstand', 'hspu', 'planche', 'back-lever'] },
  { nombre: 'Core', skills: ['toes-to-bar', 'l-sit', 'dragon-flag'] },
  { nombre: 'Piernas', skills: ['pistol-squat', 'shrimp-squat', 'nordic-curl', 'calf-raise'] },
]
