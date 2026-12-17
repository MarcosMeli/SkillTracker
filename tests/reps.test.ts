/**
 * Tests del contador de reps con esqueletos simulados (como los que devuelve MediaPipe Pose):
 * ángulos reales de cada ejercicio, ruido del detector, fotogramas perdidos, el lado lejano
 * del cuerpo medio tapado y reps parciales que no deben contar.
 * Ejecutar: npm test
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { ContadorReps, reglaReps, type Punto } from '../src/lib/reps.ts'

const FPS = 30
let semilla = 42
const rnd = () => ((semilla = (semilla * 16807) % 2147483647) / 2147483647)
const gauss = () => Math.sqrt(-2 * Math.log(rnd() || 1e-9)) * Math.cos(2 * Math.PI * rnd())

/** Coloca a-b-c con ángulo θ en b (grados), b en `centro`, girado `rot` grados. */
function trio(centro: Punto, theta: number, rot: number, l1 = 0.12, l2 = 0.12): [Punto, Punto, Punto] {
  const r = (rot * Math.PI) / 180
  const t = ((rot + theta) * Math.PI) / 180
  return [
    { x: centro.x + l1 * Math.cos(r), y: centro.y + l1 * Math.sin(r) },
    { ...centro },
    { x: centro.x + l2 * Math.cos(t), y: centro.y + l2 * Math.sin(t) },
  ]
}

const IDX = {
  codo: [
    [11, 13, 15],
    [12, 14, 16],
  ],
  rodilla: [
    [23, 25, 27],
    [24, 26, 28],
  ],
  cadera: [
    [11, 23, 25],
    [12, 24, 26],
  ],
} as const

interface Escena {
  art: 'codo' | 'rodilla' | 'cadera'
  /** ángulo del lado cercano (más visible) y del lejano */
  cerca: number
  lejos: number
  visLejos: number
  rot: number
}

/** Esqueleto de 33 puntos con ruido del detector (~0,6 % de la imagen) y visibilidades. */
function esqueleto(e: Escena, ruido = 0.006): Punto[] {
  const lm: Punto[] = Array.from({ length: 33 }, () => ({ x: 0.5 + gauss() * 0.05, y: 0.5 + gauss() * 0.05, visibility: 0.9 }))
  const lados = [
    { ang: e.cerca, vis: 0.95, c: { x: 0.5, y: 0.5 } },
    { ang: e.lejos, vis: e.visLejos, c: { x: 0.53, y: 0.49 } },
  ]
  IDX[e.art].forEach((idx, i) => {
    const pts = trio(lados[i].c, lados[i].ang, e.rot)
    idx.forEach((k, j) => (lm[k] = { x: pts[j].x + gauss() * ruido, y: pts[j].y + gauss() * ruido, visibility: lados[i].vis }))
  })
  return lm
}

/** Trayectoria del ángulo: lista de profundidades por rep (ángulo mínimo alcanzado). */
function trayectoria(arriba: number, fondos: number[], opts: { pausa?: number; tempo?: [number, number] } = {}): number[] {
  const out: number[] = []
  const [tmin, tmax] = opts.tempo ?? [1.4, 2.8]
  const quieto = (s: number) => {
    for (let i = 0; i < s * FPS; i++) out.push(arriba + gauss() * 2)
  }
  quieto(1.5) // colocarse
  for (const f of fondos) {
    const n = Math.round((tmin + rnd() * (tmax - tmin)) * FPS)
    for (let i = 0; i < n; i++) out.push(f + ((arriba - f) * (1 + Math.cos((2 * Math.PI * i) / n))) / 2)
    quieto(opts.pausa ?? 0.3)
  }
  quieto(1)
  return out
}

interface Caso {
  nombre: string
  skill: string
  nivel: number
  art: Escena['art']
  arriba: number
  /** ángulos mínimos de cada rep: los < umbral cuentan, los parciales no */
  fondos: number[]
  esperado: number
  parciales: number
  /** ángulo de la otra articulación (lado lejano); por defecto igual que la cercana ±5° */
  lejos?: (a: number) => number
  visLejos?: number
  rot: number
  tempo?: [number, number]
}

function correr(c: Caso) {
  const regla = reglaReps(c.skill, c.nivel)
  assert.ok(regla, `sin regla para ${c.skill} nivel ${c.nivel}`)
  const k = new ContadorReps(regla)
  const ang = trayectoria(c.arriba, c.fondos, { tempo: c.tempo })
  for (let i = 0; i < ang.length; i++) {
    // 4 % de fotogramas sin persona detectada (el detector falla a ratos)
    if (rnd() < 0.04) {
      k.pasoPose([])
      continue
    }
    const a = ang[i]
    const lm = esqueleto({ art: c.art, cerca: a, lejos: c.lejos ? c.lejos(a) : a + gauss() * 5, visLejos: c.visLejos ?? 0.6, rot: c.rot })
    k.pasoPose(lm)
  }
  return k
}

const CASOS: Caso[] = [
  // Flexiones de perfil: codo 170° arriba, 70-90° abajo; una a medias (125°) no cuenta.
  { nombre: 'flexiones', skill: 'flexiones', nivel: 1, art: 'codo', arriba: 170, fondos: [75, 80, 85, 72, 125, 88, 90, 78, 80, 84], esperado: 9, parciales: 1, rot: -60 },
  { nombre: 'flexiones diamante', skill: 'flexiones', nivel: 2, art: 'codo', arriba: 168, fondos: [70, 75, 80, 70, 75], esperado: 5, parciales: 0, rot: -80 },
  // Flexiones inclinadas (cuerpo más vertical): mismo patrón con otra orientación.
  { nombre: 'flexiones inclinadas', skill: 'flexiones', nivel: 0, art: 'codo', arriba: 172, fondos: [85, 90, 88, 92, 86, 90, 85, 88, 92, 89, 91, 87], esperado: 12, parciales: 0, rot: 20 },
  // Dominadas prono, de frente: colgado 170°, barbilla sobre la barra 45-65°; dos medias (110°, 115°).
  { nombre: 'dominadas prono', skill: 'dominadas-prono', nivel: 3, art: 'codo', arriba: 170, fondos: [50, 55, 60, 110, 62, 65, 115], esperado: 5, parciales: 2, visLejos: 0.95, rot: 100 },
  { nombre: 'chin-ups', skill: 'dominadas-supinas', nivel: 3, art: 'codo', arriba: 168, fondos: [40, 45, 50, 55, 58], esperado: 5, parciales: 0, visLejos: 0.95, rot: 95 },
  { nombre: 'dominadas en anillas', skill: 'dominadas-anillas', nivel: 2, art: 'codo', arriba: 170, fondos: [50, 55, 60, 65], esperado: 4, parciales: 0, rot: 90 },
  { nombre: 'negativas de dominada', skill: 'dominadas-prono', nivel: 1, art: 'codo', arriba: 170, fondos: [50, 50, 55], esperado: 3, parciales: 0, rot: 90 },
  { nombre: 'dominadas con lastre', skill: 'dominadas-prono', nivel: 4, art: 'codo', arriba: 170, fondos: [60, 65, 75], esperado: 3, parciales: 0, rot: 90 },
  // Remo australiano: brazos estirados 170°, pecho a la barra 70-90°.
  { nombre: 'remo australiano', skill: 'dominadas-prono', nivel: 0, art: 'codo', arriba: 170, fondos: [80, 85, 75, 90, 95, 125, 85], esperado: 6, parciales: 1, rot: -70 },
  // Fondos en paralelas de perfil: 170° arriba, 80-90° abajo.
  { nombre: 'fondos', skill: 'fondos', nivel: 2, art: 'codo', arriba: 172, fondos: [85, 80, 90, 88, 120, 85, 82, 86], esperado: 7, parciales: 1, rot: -100 },
  { nombre: 'fondos en anillas', skill: 'fondos', nivel: 3, art: 'codo', arriba: 168, fondos: [80, 85, 90, 95], esperado: 4, parciales: 0, rot: -100 },
  // HSPU / pike push-ups.
  { nombre: 'pike push-up', skill: 'hspu', nivel: 0, art: 'codo', arriba: 170, fondos: [70, 75, 80, 85, 90, 85, 80, 78], esperado: 8, parciales: 0, rot: -90 },
  { nombre: 'HSPU contra la pared', skill: 'hspu', nivel: 2, art: 'codo', arriba: 170, fondos: [65, 70, 125, 75], esperado: 3, parciales: 1, rot: 90 },
  // Toes to bar de perfil: cadera (hombro-cadera-rodilla) 175° colgado, 30-50° con pies a la barra.
  { nombre: 'toes to bar', skill: 'toes-to-bar', nivel: 2, art: 'cadera', arriba: 175, fondos: [35, 40, 45, 50, 85, 40, 42], esperado: 6, parciales: 1, visLejos: 0.7, rot: -90 },
  { nombre: 'toes to bar estricto', skill: 'toes-to-bar', nivel: 3, art: 'cadera', arriba: 176, fondos: [38, 45, 50], esperado: 3, parciales: 0, rot: -90 },
  { nombre: 'knee raise', skill: 'toes-to-bar', nivel: 0, art: 'cadera', arriba: 172, fondos: [60, 65, 70, 75, 80, 70, 65, 60, 75, 70], esperado: 10, parciales: 0, rot: -90 },
  { nombre: 'leg raise a 90°', skill: 'toes-to-bar', nivel: 1, art: 'cadera', arriba: 174, fondos: [85, 88, 80, 90, 130, 85], esperado: 5, parciales: 1, rot: -90 },
  // Pistol de perfil: la pierna libre va estirada delante (≈165°) y puede ser la más visible.
  { nombre: 'pistol squat (pierna libre visible)', skill: 'pistol-squat', nivel: 4, art: 'rodilla', arriba: 172, fondos: [45, 50, 55, 115, 48], esperado: 4, parciales: 1, lejos: () => 165 + gauss() * 3, visLejos: 0.99, rot: 90 },
  { nombre: 'sentadilla profunda', skill: 'pistol-squat', nivel: 0, art: 'rodilla', arriba: 175, fondos: [50, 55, 45, 60, 50, 55, 52, 48, 60, 50, 55, 58, 50, 45, 52], esperado: 15, parciales: 0, rot: 90 },
  { nombre: 'búlgara', skill: 'pistol-squat', nivel: 1, art: 'rodilla', arriba: 170, fondos: [85, 90, 88, 92, 86, 90, 85, 87], esperado: 8, parciales: 0, lejos: (a) => a + 20, rot: 90 },
  { nombre: 'shrimp squat', skill: 'shrimp-squat', nivel: 3, art: 'rodilla', arriba: 172, fondos: [45, 50, 55, 60], esperado: 4, parciales: 0, lejos: () => 90 + gauss() * 4, visLejos: 0.99, rot: 90 },
  // Reps rápidas (0,7-1 s cada una, sin pausa casi).
  { nombre: 'flexiones rápidas', skill: 'flexiones', nivel: 1, art: 'codo', arriba: 168, fondos: Array(20).fill(80), esperado: 20, parciales: 0, rot: -60, tempo: [0.7, 1] },
  { nombre: 'dominadas rápidas', skill: 'dominadas-prono', nivel: 3, art: 'codo', arriba: 168, fondos: Array(10).fill(55), esperado: 10, parciales: 0, rot: 90, tempo: [0.9, 1.2] },
]

for (const c of CASOS) {
  test(`${c.nombre}: ${c.esperado} reps, ${c.parciales} parciales`, () => {
    for (let s = 1; s <= 5; s++) {
      semilla = s * 7919
      const k = correr(c)
      assert.equal(k.reps, c.esperado, `semilla ${s}: contó ${k.reps}`)
      assert.equal(k.parciales, c.parciales, `semilla ${s}: ${k.parciales} parciales`)
    }
  })
}

test('no cuenta nada si no te ve o si te quedas quieto', () => {
  const k = new ContadorReps(reglaReps('flexiones', 1)!)
  for (let i = 0; i < 300; i++) k.paso(null)
  for (let i = 0; i < 300; i++) k.paso(170 + gauss() * 4)
  assert.equal(k.reps, 0)
})

test('no empieza a contar hasta que te colocas en la posición de inicio', () => {
  const k = new ContadorReps(reglaReps('dominadas-prono', 3)!)
  // empieza ya arriba (barbilla sobre la barra) y baja: no es una rep
  for (let i = 0; i < 30; i++) k.paso(60)
  for (let i = 0; i < 30; i++) k.paso(60 + i * 4)
  assert.equal(k.reps, 0)
  assert.equal(k.fase, 'inicio')
})

test('sin regla para holds o pasos que no se cuentan', () => {
  assert.equal(reglaReps('fondos', 0), null) // support hold
  assert.equal(reglaReps('l-sit', 3), null)
})

test('toes to bar con balanceo (kipping) entre reps: no cuenta el balanceo como parcial', () => {
  const k = new ContadorReps(reglaReps('toes-to-bar', 2)!)
  for (let i = 0; i < 30; i++) k.paso(176)
  for (let r = 0; r < 5; r++) {
    // balanceo: arco y hollow, la cadera oscila 160-180°
    for (let i = 0; i < 30; i++) k.paso(170 + 10 * Math.sin((2 * Math.PI * i) / 30))
    for (let i = 0; i <= 40; i++) k.paso(40 + (136 * (1 + Math.cos((2 * Math.PI * i) / 40))) / 2)
  }
  assert.equal(k.reps, 5)
  assert.equal(k.parciales, 0)
})

test('dominadas sin estirar los brazos abajo no se cuentan como reps sueltas', () => {
  const k = new ContadorReps(reglaReps('dominadas-prono', 3)!)
  for (let i = 0; i < 30; i++) k.paso(170)
  // 4 reps que abajo solo llegan a 125° (nunca estira): ninguna completa más allá de la primera subida
  for (let r = 0; r < 4; r++) for (let i = 0; i <= 40; i++) k.paso(55 + (70 * (1 + Math.cos((2 * Math.PI * i) / 40))) / 2)
  for (let i = 0; i < 30; i++) k.paso(170)
  assert.equal(k.reps, 1)
})
