/**
 * Tests de: holds a medida, clusters, bajar sobre la marcha, orden óptimo, skills cercanas,
 * reto semanal, silueta de la cámara, salidas, señales y fuerza relativa con otro peso.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import type { Estado, Registro } from '../src/lib/types.ts'

registerHooks({
  resolve(spec, ctx, next) {
    if (spec.endsWith('.json')) return { ...next(spec, { ...ctx, importAttributes: { type: 'json' } }), importAttributes: { type: 'json' } }
    if (spec.startsWith('.') && !/\.[a-z]+$/.test(spec)) return next(spec + '.ts', ctx)
    return next(spec, ctx)
  },
})
const datos = new Map<string, string>()
globalThis.localStorage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v) } as unknown as Storage

const { holdsAMedida, clusters, ofertaBajada, ordenOptimo, skillsCercanas } = await import('../src/lib/entreno.ts')
const { calcularReto, estadoReto, lunesDe } = await import('../src/lib/reto.ts')
const { siluetaIdeal, anclarSilueta } = await import('../src/lib/silueta.ts')
const { soportaPose } = await import('../src/lib/pose.ts')
const { SALIDAS } = await import('../src/data/salidas.ts')
const { SENALES } = await import('../src/data/senales.ts')
const { fuerzaConPeso } = await import('../src/lib/fuerza.ts')
const { fusionar } = await import('../src/lib/merge.ts')
const { catalogo, getSkill } = await import('../src/lib/catalogo.ts')

const HOY = new Date(2026, 5, 17, 12) // miércoles
const hace = (n: number) => new Date(2026, 5, 17 - n, 10).toISOString()
let id = 0
const reg = (skillId: string, nivel: number, valor: number, dias: number, extra: Partial<Registro> = {}): Registro => ({ id: `m${id++}`, skillId, nivel, valor, fecha: hace(dias), ...extra })
function estado(regs: Registro[], extra: Partial<Estado> = {}): Estado {
  const historial = [...regs].sort((a, b) => b.fecha.localeCompare(a.fecha))
  const marcas: Estado['marcas'] = {}
  for (const r of historial) if (!marcas[r.skillId] || r.nivel > marcas[r.skillId].nivel) marcas[r.skillId] = { nivel: r.nivel, valor: r.valor, fecha: r.fecha }
  return { version: 1, marcas, historial, actualizado: hace(0), ...extra }
}

test('holds a medida: ~70 % del máximo, sin pasar de la meta', () => {
  assert.equal(holdsAMedida(0, 30), null)
  assert.equal(holdsAMedida(10, 30)!.porSerie, 7)
  assert.equal(holdsAMedida(40, 60)!.porSerie, 30)
  assert.equal(holdsAMedida(100, 60)!.porSerie, 60)
})

test('clusters: parten la meta en mini series que suman la meta', () => {
  assert.equal(clusters(8, 8), null, 'si llegas, no hace falta')
  assert.equal(clusters(0, 10), null)
  for (const [mejor, meta] of [[3, 10], [5, 20], [2, 30], [6, 8]]) {
    const c = clusters(mejor, meta)!
    assert.equal(c.partes.reduce((a, b) => a + b, 0), meta)
    assert.ok(c.partes.length >= 2 && c.partes.length <= 6)
    assert.ok(c.partes.every((p) => p >= 1))
  }
})

test('bajar sobre la marcha: solo con series flojas y pasos anteriores', () => {
  const dom = getSkill('dominadas-prono')!
  assert.equal(ofertaBajada(dom, 0, 1, 10), null, 'ya es el primer paso')
  assert.equal(ofertaBajada(dom, 3, 7, 8), null, 'serie buena')
  const o = ofertaBajada(dom, 3, 2, 8)!
  assert.equal(o.nivel, 2)
  assert.ok(o.objetivo >= 1)
  const h = ofertaBajada(getSkill('front-lever')!, 3, 3, 10)!
  assert.equal(h.metrica, 'segundos')
  assert.equal(h.objetivo % 5, 0)
})

test('orden óptimo: técnica primero, lo que cansa al final, y es estable', () => {
  const b = (id: string) => ({ skill: getSkill(id)! })
  const orden = ordenOptimo([b('dead-hang'), b('flexiones'), b('handstand'), b('calf-raise'), b('planche')]).map((x) => x.skill.id)
  assert.deepEqual(orden, ['handstand', 'planche', 'flexiones', 'dead-hang', 'calf-raise'])
  const igual = ordenOptimo([b('fondos'), b('flexiones')]).map((x) => x.skill.id)
  assert.deepEqual(igual, ['fondos', 'flexiones'])
})

test('skills cercanas: las más cerca de pasar de paso, máximo 3', () => {
  const e = estado([reg('flexiones', 1, 4, 3), reg('dominadas-prono', 3, 8, 3), reg('fondos', 1, 1, 3), reg('pistol-squat', 1, 2, 3)])
  const c = skillsCercanas(e)
  assert.equal(c.length, 3)
  assert.equal(c[0].skill.id, 'dominadas-prono')
  assert.ok(c[0].listo)
  assert.ok(c[0].pct >= c[1].pct && c[1].pct >= c[2].pct)
  assert.deepEqual(skillsCercanas(estado([])), [])
})

test('reto semanal: el ejercicio más atrasado, meta redonda y progreso de la semana', () => {
  const e = estado([reg('dominadas-prono', 3, 10, 2), reg('flexiones', 1, 6, 2), reg('fondos', 2, 10, 2)])
  const r = calcularReto(e)!
  assert.equal(r.skillId, 'flexiones', 'es el que va peor frente a su estándar')
  assert.equal(r.meta % 5, 0)
  assert.ok(r.meta >= 15)
  assert.equal(calcularReto(estado([]))!.skillId, 'flexiones')

  const semana = lunesDe(HOY)
  assert.equal(semana, '2026-06-15')
  const con = estado([reg('flexiones', 1, 20, 1), reg('flexiones', 1, 15, 0), reg('flexiones', 1, 50, 5)], { retos: { [semana]: { skillId: 'flexiones', nivel: 1, meta: 100, fecha: hace(2) } } })
  const s = estadoReto(con, HOY)!
  assert.equal(s.hecho, 35, 'solo cuenta desde el lunes')
  assert.equal(s.cumplido, false)
  assert.equal(s.diasRestantes, 5)
  assert.equal(s.porDia, 13)
  assert.equal(estadoReto(estado([]), HOY), null)
  // racha: la semana anterior cumplida
  const previa = '2026-06-08'
  const ra = estado([reg('flexiones', 1, 120, 7), reg('flexiones', 1, 5, 0)], { retos: { [semana]: { skillId: 'flexiones', nivel: 1, meta: 100, fecha: hace(0) }, [previa]: { skillId: 'flexiones', nivel: 1, meta: 100, fecha: hace(9) } } })
  assert.equal(estadoReto(ra, HOY)!.racha, 1)
})

test('reto semanal: los clusters suman reps pero no la marca', () => {
  const e = estado([reg('flexiones', 1, 8, 3), reg('flexiones', 1, 40, 0, { cluster: true })], { retos: { '2026-06-15': { skillId: 'flexiones', nivel: 1, meta: 40, fecha: hace(2) } } })
  assert.equal(estadoReto(e, HOY)!.hecho, 40)
  assert.ok(estadoReto(e, HOY)!.cumplido)
})

test('reto semanal: se fusiona entre dispositivos', () => {
  const a = estado([], { retos: { '2026-06-15': { skillId: 'flexiones', nivel: 1, meta: 50, fecha: hace(2) } } })
  const b = estado([], { retos: { '2026-06-15': { skillId: 'fondos', nivel: 1, meta: 40, fecha: hace(1) }, '2026-06-08': { skillId: 'fondos', nivel: 0, meta: 30, fecha: hace(8) } } })
  const f = fusionar(a, b).estado
  assert.equal(f.retos!['2026-06-15'].skillId, 'fondos')
  assert.equal(Object.keys(f.retos!).length, 2)
})

test('silueta: cada skill con cámara tiene la suya y se coloca sobre el hombro', () => {
  for (const s of catalogo.skills) if (soportaPose(s.id)) for (let n = 0; n < s.progresiones.length; n++) assert.ok(siluetaIdeal(s.id, n), `${s.id} ${n}`)
  const ideal = siluetaIdeal('front-lever', 4)!
  const user = { hombro: { x: 0.7, y: 0.4 }, tobillo: { x: 0.2, y: 0.42 } }
  const a = anclarSilueta(ideal, user)
  assert.ok(Math.abs(a.hombro.x - 0.7) < 1e-9 && Math.abs(a.hombro.y - 0.4) < 1e-9)
  assert.ok(a.tobillo.x < a.hombro.x, 'mira hacia donde miras')
  assert.ok(Math.abs(a.tobillo.x - 0.2) < 0.05, 'escala a tu cuerpo')
})

test('datos: todas las skills de fuerza tienen salida segura y señal clave', () => {
  for (const s of catalogo.skills) {
    assert.ok(SALIDAS[s.id]?.pasos.length >= 2, `salida ${s.id}`)
    assert.ok(SENALES[s.id]?.length > 5 && SENALES[s.id].length < 60, `señal ${s.id}`)
  }
  for (const k of [...Object.keys(SALIDAS), ...Object.keys(SENALES)]) assert.ok(getSkill(k), k)
})

test('fuerza relativa: con menos peso corporal sube', () => {
  const e = estado([reg('dominadas-prono', 3, 8, 3)], { pesos: [{ fecha: hace(1), kg: 80 }] })
  const menos = fuerzaConPeso(e, 70)[0]
  const mas = fuerzaConPeso(e, 90)[0]
  assert.ok(menos.relativaNueva > menos.relativa)
  assert.ok(menos.repsNuevas > menos.reps, 'con menos peso salen más reps')
  assert.ok(mas.repsNuevas < mas.reps)
  assert.equal(fuerzaConPeso(e, 80)[0].repsNuevas, fuerzaConPeso(e, 80)[0].reps)
  assert.deepEqual(fuerzaConPeso(estado([]), 70), [])
})

test('avisos del reto: lunes 10:00 y domingo 20:00, con el balance de la semana', async () => {
  const { proximoAviso, textoAviso, icsAvisosReto } = await import('../src/lib/avisosReto.ts')
  const a = proximoAviso(HOY) // miércoles 17 → domingo 21
  assert.equal(a.tipo, 'balance')
  assert.equal(a.cuando.getDay(), 0)
  assert.equal(a.cuando.getHours(), 20)
  const lun = proximoAviso(new Date(2026, 5, 21, 20, 30))
  assert.equal(lun.tipo, 'inicio')
  assert.equal(lun.cuando.getDay(), 1)
  assert.equal(lun.cuando.getHours(), 10)
  assert.equal(proximoAviso(new Date(2026, 5, 21, 19, 59)).tipo, 'balance')
  const e = estado([reg('flexiones', 1, 40, 1)], { retos: { '2026-06-15': { skillId: 'flexiones', nivel: 1, meta: 100, fecha: hace(2) } } })
  assert.match(textoAviso(e, a).texto, /40\/100/)
  assert.match(textoAviso(estado([reg('flexiones', 1, 6, 9)]), lun).texto, /reps de flexiones/)
  const ics = icsAvisosReto('https://x/', HOY)
  assert.ok(ics.includes('BYDAY=MO') && ics.includes('BYDAY=SU') && ics.includes('T100000') && ics.includes('T200000'))
})

test('push del servidor: solo avisa lunes 10:00 y domingo 20:00 en la hora local de cada uno', async () => {
  const { avisoToca } = await import('../supabase/functions/enviar-avisos/horario.ts')
  // domingo 21 jun 2026, 20:00 en Buenos Aires (UTC-3) = domingo 21 jun 2026, 23:00 UTC
  assert.equal(avisoToca(new Date('2026-06-21T23:00:00Z'), 'America/Argentina/Buenos_Aires'), 'balance')
  // lunes 22 jun 10:00 en Buenos Aires = 13:00 UTC
  assert.equal(avisoToca(new Date('2026-06-22T13:00:00Z'), 'America/Argentina/Buenos_Aires'), 'inicio')
  assert.equal(avisoToca(new Date('2026-06-22T13:00:00Z'), 'Europe/Madrid'), null, 'en Madrid ya son las 15:00')
  assert.equal(avisoToca(new Date('2026-06-22T08:00:00Z'), 'Europe/Madrid'), 'inicio')
  assert.equal(avisoToca(new Date('2026-06-23T13:00:00Z'), 'America/Argentina/Buenos_Aires'), null)
  assert.equal(avisoToca(new Date('2026-06-22T13:00:00Z'), 'No/Existe'), null)
})

test('push: los textos listos incluyen el balance y el inicio', async () => {
  const { avisosListos } = await import('../src/lib/avisosReto.ts')
  const e = estado([reg('flexiones', 1, 40, 1)], { retos: { '2026-06-15': { skillId: 'flexiones', nivel: 1, meta: 100, fecha: hace(2) } } })
  const t = avisosListos(e, HOY)
  assert.match(t.balance.texto, /40\/100/)
  assert.match(t.inicio.titulo, /Empieza el reto/)
})
