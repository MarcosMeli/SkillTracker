/**
 * Tests de: bandas, tempo, descanso, reemplazo, velocidad, línea de tiempo, balance,
 * reto sorpresa, rangos, racha congelada y copia de seguridad.
 */
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { registerHooks } from 'node:module'
import type { Estado, Registro } from '../src/lib/types.ts'

// el código de la app importa sin extensión (lo resuelve Vite); aquí lo resolvemos para Node
registerHooks({
  resolve(spec, ctx, next) {
    if (spec.endsWith('.json')) return { ...next(spec, { ...ctx, importAttributes: { type: 'json' } }), importAttributes: { type: 'json' } }
    if (spec.startsWith('.') && !/\.[a-z]+$/.test(spec)) return next(spec + '.ts', ctx)
    return next(spec, ctx)
  },
})
const datos = new Map<string, string>()
globalThis.localStorage = { getItem: (k: string) => datos.get(k) ?? null, setItem: (k: string, v: string) => void datos.set(k, v) } as unknown as Storage

const { parseTempo, posicionEn, textoTempo } = await import('../src/lib/tempo.ts')
const { descansoInteligente, esfuerzoEstimado } = await import('../src/lib/descanso.ts')
const { analizarVelocidad } = await import('../src/lib/velocidad.ts')
const { ContadorReps, reglaReps } = await import('../src/lib/reps.ts')
const { evolucionBanda, sugerirBanda } = await import('../src/lib/bandas.ts')
const { alternativas, aplicarCambios, reemplazarBloque, rutinaDelDia } = await import('../src/lib/rutina.ts')
const { estadoEn, lineaDeSkills } = await import('../src/lib/tiempo.ts')
const { balance } = await import('../src/lib/balance.ts')
const { retoCumplido, retoSorpresa } = await import('../src/lib/sorpresa.ts')
const { RANGOS, rangoActual, xpDelDia, xpTotal } = await import('../src/lib/xp.ts')
const { rachaDias, rachaSemanas } = await import('../src/lib/sesiones.ts')
const { crearCopia, leerCopia } = await import('../src/lib/backup.ts')
const { fusionar } = await import('../src/lib/merge.ts')
const { catalogo, getSkill } = await import('../src/lib/catalogo.ts')
const { ERRORES } = await import('../src/data/errores.ts')
const { AGARRE_SKILL } = await import('../src/data/agarres.ts')
const { movilidad } = await import('../src/lib/catalogo.ts')

const HOY = new Date(2026, 5, 17, 12) // miércoles
const hace = (n: number) => new Date(2026, 5, 17 - n, 10).toISOString()
const dia = (n: number) => {
  const d = new Date(2026, 5, 17 - n)
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
}
let id = 0
const reg = (skillId: string, nivel: number, valor: number, dias: number, extra: Partial<Registro> = {}): Registro => ({ id: `r${id++}`, skillId, nivel, valor, fecha: hace(dias), ...extra })
function estado(regs: Registro[], extra: Partial<Estado> = {}): Estado {
  const historial = [...regs].sort((a, b) => b.fecha.localeCompare(a.fecha))
  const marcas: Estado['marcas'] = {}
  for (const r of historial) if (!marcas[r.skillId] || r.nivel > marcas[r.skillId].nivel) marcas[r.skillId] = { nivel: r.nivel, valor: r.valor, fecha: r.fecha }
  return { version: 1, marcas, historial, actualizado: hace(0), ...extra }
}

test('tempo: 3-1-3 marca bajada, pausa y subida, y termina a tiempo', () => {
  const t = parseTempo('3-1-3')!
  assert.equal(textoTempo(t), '3-1-3')
  assert.equal(posicionEn(t, 2, 0).fase!.nombre, 'Baja')
  assert.equal(posicionEn(t, 2, 3.5).fase!.nombre, 'Pausa')
  assert.equal(posicionEn(t, 2, 4).fase!.nombre, 'Sube')
  assert.equal(posicionEn(t, 2, 7.1).rep, 2)
  assert.equal(posicionEn(t, 2, 14).terminado, true)
  assert.equal(posicionEn(t, 2, 0, true).fase!.nombre, 'Sube', 'las dominadas empiezan subiendo')
  assert.equal(parseTempo('hola'), null)
})

test('descanso: más esfuerzo, más descanso, dentro de los límites', () => {
  assert.equal(esfuerzoEstimado(4, 8), 'limite')
  assert.equal(esfuerzoEstimado(8, 8), 'bien')
  const d = (['facil', 'bien', 'duro', 'limite'] as const).map((e) => descansoInteligente(150, e))
  assert.deepEqual(d, [90, 150, 190, 225])
  assert.equal(descansoInteligente(300, 'limite'), 300)
})

test('velocidad: detecta la rep donde empieza la fatiga', () => {
  assert.equal(analizarVelocidad([20, 20, 21, 21, 25, 30])!.fatigaRep, 5)
  assert.equal(analizarVelocidad([20, 20, 21, 21, 20])!.fatigaRep, undefined)
  assert.equal(analizarVelocidad([20, 20]), null)
})

test('velocidad: el contador mide cuánto dura cada rep', () => {
  const c = new ContadorReps(reglaReps('flexiones', 1)!)
  const ms: number[] = []
  let t = 0
  for (let i = 0; i < 15; i++) c.paso(175, (t += 33))
  for (const dur of [1500, 1500, 3000]) {
    const n = Math.round(dur / 33)
    for (let i = 0; i <= n; i++) {
      const ev = c.paso(175 - 95 * Math.sin((Math.PI * i) / n), (t += 33))
      if (ev?.tipo === 'rep') ms.push(ev.ms)
    }
    for (let i = 0; i < 12; i++) {
      const ev = c.paso(175, (t += 33))
      if (ev?.tipo === 'rep') ms.push(ev.ms)
    }
  }
  assert.equal(ms.length, 3)
  assert.ok(ms[2] > ms[0] * 1.6, `${ms}`)
})

test('bandas: la asistencia baja hasta hacerlo sin banda', () => {
  const e = estado([reg('dominadas-prono', 2, 6, 20, { banda: 4 }), reg('dominadas-prono', 2, 8, 10, { banda: 2 }), reg('dominadas-prono', 3, 1, 1)])
  assert.deepEqual(evolucionBanda(e, 'dominadas-prono').map((p) => p.kg), [32, 12, 0])
  assert.equal(sugerirBanda(estado([reg('dominadas-prono', 2, 99, 1, { banda: 1 })]), 'dominadas-prono')!.siguiente, 'sin')
  assert.deepEqual(evolucionBanda(estado([reg('fondos', 1, 5, 1)]), 'fondos'), [])
})

const base = () => estado([reg('dead-hang', 2, 60, 9), reg('dominadas-prono', 3, 5, 8), reg('dominadas-supinas', 3, 6, 8), reg('flexiones', 1, 15, 7), reg('fondos', 1, 5, 6), reg('pistol-squat', 1, 8, 5)])

test('reemplazar: la alternativa trabaja lo mismo, no repite y el ciclo vuelve al original', () => {
  const e = base()
  for (const s of catalogo.skills) for (const a of alternativas(e, s)) assert.ok(a.primarios.some((m) => s.primarios.includes(m)), `${s.id} → ${a.id}`)
  const r = rutinaDelDia(e, HOY)
  let probado = 0
  for (const b of r.bloques) {
    let bloques = r.bloques
    let actual = b
    for (let i = 0; i < 25; i++) {
      const n = reemplazarBloque(e, bloques, actual, false)
      if (!n) break
      bloques = bloques.map((x) => (x === actual ? n : x))
      actual = n
      assert.equal(new Set(bloques.map((x) => x.skill.id)).size, bloques.length)
      if (n.original) {
        probado++
        const otra = aplicarCambios(e, r, { [b.skill.id]: n.skill.id })
        assert.ok(otra.bloques.some((x) => x.skill.id === n.skill.id))
      } else break
    }
    assert.equal(actual.skill.id, b.skill.id)
  }
  assert.ok(probado > 0)
  const fuera = catalogo.skills.find((s) => !r.bloques.some((b) => b.skill.id === s.id))!
  const otra = catalogo.skills.find((s) => s.id !== fuera.id && !r.bloques.some((b) => b.skill.id === s.id))!
  assert.equal(aplicarCambios(e, r, { [fuera.id]: otra.id }).bloques[0].skill.id, otra.id, 'el elegido sigue aunque el original salga de la rutina')
})

test('línea de tiempo y cuerpo en el tiempo', () => {
  const e = estado([reg('flexiones', 0, 20, 30), reg('flexiones', 1, 10, 10), reg('fondos', 1, 5, 50, { test: true })], { onboarding: hace(50) })
  const l = lineaDeSkills(e)
  assert.deepEqual(l.eventos.map((d) => [d.skillId, d.nivel]), [['flexiones', 1], ['flexiones', 0]])
  assert.equal(l.inicio!.desbloqueos.length, 2)
  assert.equal(estadoEn(e, dia(40)).marcas.flexiones, undefined)
  assert.equal(estadoEn(e, dia(20)).marcas.flexiones.nivel, 0)
  assert.equal(estadoEn(e, dia(0)).marcas.flexiones.nivel, 1)
})

test('balance: avisa del patrón descuidado', () => {
  const muchas = [...Array(5)].flatMap((_, i) => [reg('flexiones', 1, 10, i), reg('dominadas-prono', 3, 5, i)])
  assert.deepEqual(balance(estado(muchas), HOY).avisos.map((a) => a.patron), ['piernas'])
  assert.equal(balance(estado([...muchas, ...[1, 2, 3, 4].map((i) => reg('pistol-squat', 1, 8, i))]), HOY).avisos.length, 0)
  assert.equal(balance(estado([reg('flexiones', 1, 10, 1)]), HOY).avisos.length, 0, 'con pocas series no avisa')
})

test('reto sorpresa: es de tu nivel, estable y se puede cumplir', () => {
  const e = base()
  for (let i = 0; i < 60; i++) {
    const r = retoSorpresa(e, i, HOY)
    if (!r) continue
    const nivel = e.marcas[r.skill.id]?.nivel ?? -1
    assert.ok(r.nivel === nivel || r.nivel === nivel + 1)
    assert.ok(r.objetivo > 0 && r.skill.progresiones[r.nivel])
    assert.equal(retoSorpresa(e, i, HOY)!.texto, r.texto)
    assert.equal(retoCumplido(e, r, HOY), false)
    assert.equal(retoCumplido({ ...e, historial: [reg(r.skill.id, r.nivel, r.objetivo, 0), ...e.historial] }, r, HOY), true)
  }
  assert.ok(retoSorpresa(estado([]), 0, HOY))
})

test('rangos: la XP sube al entrenar y el test inicial no cuenta como entreno', () => {
  assert.equal(rangoActual(estado([])).nombre, 'Novato')
  const e = estado([reg('flexiones', 0, 10, 1), reg('flexiones', 0, 10, 1)])
  assert.equal(xpDelDia(e, dia(1)), 30)
  assert.equal(xpTotal(e), 55)
  assert.equal(xpTotal(estado([reg('flexiones', 0, 10, 1, { test: true })], { onboarding: hace(1) })), 25)
  assert.equal(RANGOS.at(-1)!.nombre, 'Leyenda')
})

test('racha congelada: no rompe ni suma', () => {
  const regs = [0, 1, 5, 6].map((d) => reg('flexiones', 0, 10, d))
  const c = { id: 'c', desde: dia(4), hasta: dia(2), motivo: 'viaje' as const, fecha: hace(4) }
  assert.equal(rachaDias(estado(regs), HOY), 2)
  assert.equal(rachaDias(estado(regs, { congelados: [c] }), HOY), 4)
  assert.equal(rachaDias(estado(regs, { congelados: [{ ...c, cancelada: true }] }), HOY), 2)
  const semanas = [0, 1, 15, 16].map((d) => reg('flexiones', 0, 10, d))
  assert.equal(rachaSemanas(estado(semanas), 2, HOY), 1)
  assert.equal(rachaSemanas(estado(semanas, { congelados: [{ ...c, desde: dia(14), hasta: dia(3) }] }), 2, HOY), 2)
})

test('copia de seguridad: ida y vuelta, formato antiguo y archivos malos', () => {
  const e = estado([reg('flexiones', 0, 10, 1, { banda: 2, repDs: [20, 21, 22] })], { congelados: [{ id: 'c', desde: dia(4), hasta: dia(2), motivo: 'viaje', fecha: hace(4) }] })
  assert.deepEqual(leerCopia(crearCopia(e)).estado, e)
  assert.equal(leerCopia(JSON.stringify(e)).registros, 1)
  assert.throws(() => leerCopia('hola'))
  assert.throws(() => leerCopia('{"a":1}'))
  assert.throws(() => leerCopia('null'))
  const f = fusionar(estado([reg('fondos', 0, 10, 2)]), e).estado
  assert.equal(f.historial.length, 2)
  assert.equal(f.congelados!.length, 1)
})

test('datos: todas las skills tienen errores comunes y los ids existen', () => {
  for (const s of [...catalogo.skills, ...movilidad]) assert.ok(ERRORES[s.id]?.length >= 2, s.id)
  for (const k of [...Object.keys(ERRORES), ...Object.keys(AGARRE_SKILL)]) assert.ok(getSkill(k), k)
})

const { MODULOS, moduloActivo, nivelSugerido } = await import('../src/lib/modulos.ts')
const encendidos = (e: Estado) => MODULOS.filter((m) => moduloActivo(e, m.id)).map((m) => m.id)

test('módulos: cada nivel suma sobre el anterior y se puede personalizar', () => {
  const con = (nivel: 'nuevo' | 'regular' | 'avanzado', cambios?: Record<string, boolean>) => encendidos(estado([], { modulos: { nivel, cambios, fecha: hace(0) } }))
  const [n, r, a] = [con('nuevo'), con('regular'), con('avanzado')]
  assert.ok(n.length < r.length && r.length < a.length)
  assert.ok(n.every((x) => r.includes(x)))
  assert.equal(a.length, MODULOS.length)
  assert.equal(encendidos(estado([])).length, MODULOS.length, 'quien ya usaba la app no pierde nada')
  assert.ok(con('nuevo', { camara: true }).includes('camara'))
  assert.ok(!con('avanzado', { flows: false }).includes('flows'))
  const e = estado([], { modulos: { nivel: 'nuevo', fecha: hace(0) } })
  assert.equal(nivelSugerido(e, 3), null)
  assert.equal(nivelSugerido(e, 8), 'regular')
  assert.equal(nivelSugerido({ ...e, modulos: { ...e.modulos!, descartado: 'regular' } }, 9), null)
})

test('módulos: estrenar otro dispositivo no pisa lo que ya veías', () => {
  const nuevo = estado([], { modulos: { nivel: 'nuevo', auto: true, fecha: hace(0) } })
  const viejo = estado([reg('flexiones', 0, 10, 5)])
  assert.equal(fusionar(nuevo, viejo).estado.modulos, undefined)
  assert.equal(fusionar(viejo, nuevo).estado.modulos, undefined)
  assert.equal(fusionar(nuevo, { ...viejo, modulos: { nivel: 'regular', fecha: hace(5) } }).estado.modulos!.nivel, 'regular')
  assert.equal(fusionar(nuevo, estado([])).estado.modulos!.nivel, 'nuevo')
  assert.equal(fusionar({ ...viejo, modulos: { nivel: 'avanzado', fecha: hace(0) } }, { ...viejo, modulos: { nivel: 'regular', fecha: hace(5) } }).estado.modulos!.nivel, 'avanzado')
})
