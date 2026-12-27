import type { Estado, Marca, NotaSesion } from './types'

export interface ResultadoFusion {
  estado: Estado
  /** cambios que llegaron del otro lado */
  traidos: number
  /** elementos editados en los dos lados (se quedó el más reciente) */
  conflictos: number
}

/**
 * Módulos: gana la edición más reciente, pero el nivel "Nuevo" puesto solo al estrenar un dispositivo
 * no pisa lo elegido en el otro (ni a quien ya tenía datos y lo veía todo).
 */
function fusionarModulos(a: Estado, b: Estado): Estado['modulos'] {
  const [x, y] = [a.modulos, b.modulos]
  if (x && y) {
    if (!!x.auto !== !!y.auto) return x.auto ? y : x
    return x.fecha >= y.fecha ? x : y
  }
  const [m, otro] = x ? [x, b] : [y, a]
  return m?.auto && otro.historial.length ? undefined : m
}

const max = (a?: string, b?: string) => ((a ?? '') > (b ?? '') ? a : b)

/**
 * Fusiona dos copias del estado sin perder datos:
 * - historial y pesos: unión por id/fecha, respetando borrados;
 * - marcas y notas: gana la edición más reciente de cada skill/día;
 * - logros: unión, con la fecha más antigua;
 * - recordatorio: el de la copia editada más tarde.
 */
export function fusionar(local: Estado, remoto: Estado): ResultadoFusion {
  let traidos = 0
  let conflictos = 0
  const borrados: Record<string, string> = { ...(remoto.borrados ?? {}) }
  for (const [k, f] of Object.entries(local.borrados ?? {})) borrados[k] = max(borrados[k], f)!

  // historial
  const porId = new Map(local.historial.map((r) => [r.id, r]))
  for (const r of remoto.historial) {
    if (!porId.has(r.id)) {
      porId.set(r.id, r)
      traidos++
    }
  }
  const historial = [...porId.values()].filter((r) => !borrados['r:' + r.id]).sort((a, b) => b.fecha.localeCompare(a.fecha))

  // marcas
  const marcas: Record<string, Marca> = {}
  const ids = new Set([...Object.keys(local.marcas), ...Object.keys(remoto.marcas)])
  for (const id of ids) {
    const a = local.marcas[id]
    const b = remoto.marcas[id]
    let m = a && b ? (b.fecha > a.fecha ? b : a) : (a ?? b)
    if (a && b && (a.nivel !== b.nivel || a.valor !== b.valor)) conflictos++
    if (m === b && b !== a && !(a && b && a.fecha === b.fecha)) traidos++
    const tomb = borrados['m:' + id]
    if (tomb && m && tomb >= m.fecha) m = undefined as unknown as Marca
    if (m) marcas[id] = m
  }

  // notas
  const notas: Record<string, NotaSesion> = { ...(local.notas ?? {}) }
  for (const [dia, n] of Object.entries(remoto.notas ?? {})) {
    const l = notas[dia]
    if (!l) {
      notas[dia] = n
      traidos++
    } else if ((n.fecha ?? '') > (l.fecha ?? '')) {
      notas[dia] = n
      conflictos++
    }
  }

  // logros
  const logros: Record<string, string> = { ...(local.logros ?? {}) }
  for (const [id, f] of Object.entries(remoto.logros ?? {})) logros[id] = logros[id] && logros[id] < f ? logros[id] : f

  // pesos
  const pesosMap = new Map((local.pesos ?? []).map((p) => [p.fecha, p]))
  for (const p of remoto.pesos ?? []) if (!pesosMap.has(p.fecha)) pesosMap.set(p.fecha, p)
  const pesos = [...pesosMap.values()].sort((a, b) => a.fecha.localeCompare(b.fecha))

  // lesiones: unión por id, gana la edición más reciente; respeta borrados
  const lesMap = new Map((local.lesiones ?? []).map((l) => [l.id, l]))
  for (const l of remoto.lesiones ?? []) {
    const x = lesMap.get(l.id)
    if (!x || l.fecha > x.fecha) lesMap.set(l.id, l)
  }
  const lesiones = [...lesMap.values()].filter((l) => !borrados['l:' + l.id] || borrados['l:' + l.id] < l.fecha).sort((a, b) => b.desde.localeCompare(a.desde))

  // tests de movilidad: unión por id, respetando borrados
  const romMap = new Map((local.rom ?? []).map((r) => [r.id, r]))
  for (const r of remoto.rom ?? []) if (!romMap.has(r.id)) romMap.set(r.id, r)
  const rom = [...romMap.values()].filter((r) => !borrados['rom:' + r.id]).sort((a, b) => b.fecha.localeCompare(a.fecha))
  // movilidad por día: gana la edición más reciente
  const movilidad = { ...(local.movilidad ?? {}) }
  for (const [d, m] of Object.entries(remoto.movilidad ?? {})) if (!movilidad[d] || m.fecha > movilidad[d].fecha) movilidad[d] = m
  // tendones: gana la edición más reciente por tendón y por día
  const porFecha = <T extends { fecha: string }>(a: Record<string, T> = {}, b: Record<string, T> = {}) => {
    const r = { ...a }
    for (const [k, v] of Object.entries(b)) if (!r[k] || v.fecha > r[k].fecha) r[k] = v
    return r
  }
  // flows: unión por id, gana la edición más reciente; respeta borrados
  const flowMap = new Map((local.flows ?? []).map((f) => [f.id, f]))
  for (const f of remoto.flows ?? []) {
    const x = flowMap.get(f.id)
    if (!x || f.fecha > x.fecha) flowMap.set(f.id, f)
  }
  const flows = [...flowMap.values()].filter((f) => !borrados['f:' + f.id] || borrados['f:' + f.id] < f.fecha)
  // congelaciones de racha: unión por id, gana la edición más reciente
  const congMap = new Map((local.congelados ?? []).map((c) => [c.id, c]))
  for (const c of remoto.congelados ?? []) {
    const x = congMap.get(c.id)
    if (!x || c.fecha > x.fecha) congMap.set(c.id, c)
  }
  const congelados = [...congMap.values()]
  const tendones = porFecha(local.tendones, remoto.tendones)
  const tendonesLog = porFecha(local.tendonesLog, remoto.tendonesLog)
  const retos = porFecha(local.retos, remoto.retos)

  const masReciente = remoto.actualizado > local.actualizado ? remoto : local
  return {
    estado: {
      version: 1,
      marcas,
      historial,
      notas,
      logros,
      pesos,
      borrados,
      recordatorio: masReciente.recordatorio ?? local.recordatorio ?? remoto.recordatorio,
      deload: masReciente.deload ?? (masReciente === local ? remoto.deload : local.deload),
      tema: masReciente.tema ?? local.tema ?? remoto.tema,
      cuerpo: (local.cuerpo?.fecha ?? '') >= (remoto.cuerpo?.fecha ?? '') ? local.cuerpo : remoto.cuerpo,
      onboarding: max(local.onboarding, remoto.onboarding),
      lesiones,
      rom,
      movilidad,
      tendones,
      flows,
      congelados,
      modulos: fusionarModulos(local, remoto),
      tendonesLog,
      retos,
      gtg: (local.gtg?.fecha ?? '') >= (remoto.gtg?.fecha ?? '') ? local.gtg : remoto.gtg,
      estilo: masReciente.estilo ?? local.estilo ?? remoto.estilo,
      actualizado: max(local.actualizado, remoto.actualizado)!,
    },
    traidos,
    conflictos,
  }
}
