/**
 * Tests de: nota de calidad del hold, oxidación de skills, flows y modos de intervalos.
 * Ejecutar: npm test
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { CalidadHold, puntuarTemblor } from '../src/lib/calidad.ts'
import { oxidoDe, skillsOxidadas } from '../src/lib/oxido.ts'
import { duracionFlow, lineaDeTiempo } from '../src/lib/flows.ts'
import { CONFIG_DEFECTO, duracionPlan, planIntervalos, resultadoIntervalos } from '../src/lib/intervalos.ts'
import type { Estado } from '../src/lib/types.ts'
import type { Punto } from '../src/lib/pose.ts'

/** Esqueleto de perfil con la línea hombro-cadera-tobillo; `banana` mueve la cadera fuera de la línea. */
function esqueleto(banana = 0, ruido = 0): Punto[] {
  const lm: Punto[] = Array.from({ length: 33 }, () => ({ x: 0.5, y: 0.5, visibility: 0.99 }))
  const j = () => (Math.random() - 0.5) * 2 * ruido
  const set = (i: number, x: number, y: number) => (lm[i] = { x: x + j(), y: y + j(), visibility: 0.99 })
  // planche/front lever: cuerpo horizontal de izquierda a derecha, y = 0.5
  for (const [h, m, c, r, t] of [[11, 15, 23, 25, 27], [12, 16, 24, 26, 28]]) {
    set(h, 0.3, 0.5)
    set(m, 0.3, 0.38)
    set(c, 0.5, 0.5 + banana)
    set(r, 0.6, 0.5)
    set(t, 0.8, 0.5)
  }
  return lm
}

test('calidad: línea recta puntúa alto y cadera caída puntúa bajo', () => {
  const recta = new CalidadHold('planche', 4)
  const caida = new CalidadHold('planche', 4)
  for (let i = 0; i < 60; i++) {
    recta.add(i * 33, esqueleto(0))
    caida.add(i * 33, esqueleto(0.1))
  }
  const a = recta.resultado()!
  const b = caida.resultado()!
  assert.ok(a.linea > 95, `recta ${a.linea}`)
  assert.ok(b.linea < 60, `caída ${b.linea}`)
  assert.ok(a.total > b.total + 25)
})

test('calidad: el temblor baja la nota y la deriva lenta no', () => {
  const quieto = Array.from({ length: 90 }, (_, i) => ({ t: i * 33, hx: 0.3, hy: 0.5, cx: 0.5, cy: 0.5, torso: 0.2 }))
  const tiembla = quieto.map((p, i) => ({ ...p, cy: 0.5 + (i % 2 ? 0.02 : -0.02), hy: 0.5 + (i % 2 ? -0.015 : 0.015) }))
  const deriva = quieto.map((p, i) => ({ ...p, cy: 0.5 + i * 0.0005 }))
  assert.ok(puntuarTemblor(quieto) > 99)
  assert.ok(puntuarTemblor(tiembla) < 60, `tiembla ${puntuarTemblor(tiembla)}`)
  assert.ok(puntuarTemblor(deriva) > 90, `deriva ${puntuarTemblor(deriva)}`)
})

test('calidad: sin fotogramas suficientes no hay nota', () => {
  const c = new CalidadHold('planche', 4)
  for (let i = 0; i < 5; i++) c.add(i * 33, esqueleto(0))
  assert.equal(c.resultado(), null)
})

const DIA = 86400000
function estado(registros: { skillId: string; hace: number }[], ahora: number): Estado {
  const marcas: Estado['marcas'] = {}
  const historial = registros.map((r, i) => {
    const fecha = new Date(ahora - r.hace * DIA).toISOString()
    marcas[r.skillId] ??= { nivel: 0, valor: 1, fecha }
    return { id: String(i), skillId: r.skillId, nivel: 0, valor: 1, fecha }
  })
  return { version: 1, marcas, historial, actualizado: '' }
}

test('oxido: fresca, oxidada y muy oxidada según los días', () => {
  const ahora = Date.now()
  const e = estado([{ skillId: 'a', hace: 3 }, { skillId: 'b', hace: 20 }, { skillId: 'c', hace: 50 }], ahora)
  assert.equal(oxidoDe(e, 'a', ahora)!.estado, 'fresca')
  assert.equal(oxidoDe(e, 'b', ahora)!.estado, 'oxidada')
  assert.equal(oxidoDe(e, 'c', ahora)!.estado, 'muy-oxidada')
  assert.equal(oxidoDe(e, 'z', ahora), null)
  assert.deepEqual(skillsOxidadas(e, undefined, ahora).map((o) => o.skillId), ['c', 'b'])
})

test('oxido: una serie tras un parón largo hace que brille unos días', () => {
  const ahora = Date.now()
  const e = estado([{ skillId: 'a', hace: 1 }, { skillId: 'a', hace: 30 }, { skillId: 'b', hace: 1 }, { skillId: 'b', hace: 4 }], ahora)
  assert.equal(oxidoDe(e, 'a', ahora)!.brilla, true)
  assert.equal(oxidoDe(e, 'b', ahora)!.brilla, false)
})

test('flows: línea de tiempo con cuenta atrás, trabajo y descanso sin descanso final', () => {
  const pasos = [
    { skillId: 'l-sit', nivel: 0, valor: 15, descanso: 10 },
    { skillId: 'muscle-up', nivel: 0, valor: 3, descanso: 20 },
  ]
  const t = lineaDeTiempo(pasos, (p) => p.skillId === 'l-sit')
  assert.deepEqual(t.map((e) => e.tipo), ['prep', 'trabajo', 'descanso', 'prep', 'trabajo'])
  assert.equal(t[1].dur, 15)
  assert.equal(t[4].dur, 0)
  assert.equal(duracionFlow({ pasos }, (p) => p.skillId === 'l-sit'), 3 + 15 + 10 + 3 + 9)
})

test('intervalos: planes de EMOM, Tabata, AMRAP y escalera', () => {
  const emom = planIntervalos({ modo: 'emom', ...CONFIG_DEFECTO.emom, minutos: 6 })
  assert.equal(emom.filter((s) => s.tipo === 'trabajo').length, 6)
  assert.equal(duracionPlan(emom), 5 + 360)
  const tabata = planIntervalos({ modo: 'tabata', ...CONFIG_DEFECTO.tabata })
  assert.equal(tabata.filter((s) => s.tipo === 'trabajo').length, 8)
  assert.equal(duracionPlan(tabata) - 5, 8 * 20 + 7 * 10)
  const amrap = planIntervalos({ modo: 'amrap', ...CONFIG_DEFECTO.amrap, minutos: 5 })
  assert.equal(amrap.length, 2)
  assert.equal(amrap[1].dur, 300)
  const esc = planIntervalos({ modo: 'escalera', ...CONFIG_DEFECTO.escalera, objetivo: 4, descanso: 45 })
  assert.deepEqual(esc.filter((s) => s.tipo === 'trabajo').map((s) => s.reps), [1, 2, 3, 4])
  assert.equal(esc.filter((s) => s.tipo === 'descanso').length, 3)
})

test('intervalos: la marca es la mejor serie y el total suma todo', () => {
  assert.deepEqual(resultadoIntervalos([5, 5, 0, 4, 6]), { mejor: 6, total: 20, rondas: 4 })
  assert.deepEqual(resultadoIntervalos([]), { mejor: 0, total: 0, rondas: 0 })
})
