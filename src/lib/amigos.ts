import { getEstado } from './store'
import { onTrasSync, supabase, usuarioId } from './sync'
import { porcentajePorGrupo, porcentajeTotal } from './progreso'
import { rachaDias, rachaSemanas, resumenSemanal } from './sesiones'
import { logrosConseguidos } from './logros'
import { tonelajeSemanal } from './carga'
import type { Estado, GrupoId } from './types'

/** Lo que ven tus amigos de ti (nada más: ni notas, ni peso, ni email). */
export interface Resumen {
  total: number
  grupos: Record<GrupoId, number>
  marcas: Record<string, { nivel: number; valor: number }>
  racha: number
  semanas: number
  logros: number
  /** registros = series de los últimos 7 días; kg = kg movidos (si hay peso guardado) */
  semana: { dias: number; registros: number; kg?: number }
  recientes: { skillId: string; nivel: number; valor: number; fecha: string }[]
  actualizado: string
}

export interface Perfil {
  user_id: string
  codigo: string
  nombre: string
  resumen: Resumen
  updated_at: string
}

export interface Reto {
  id: string
  de: string
  para: string
  skill_id: string
  nivel: number
  meta: number
  hasta: string | null
  mensaje: string | null
  estado: 'pendiente' | 'aceptado' | 'rechazado' | 'cerrado'
  created_at: string
}

export function resumenDe(e: Estado): Resumen {
  const marcas: Resumen['marcas'] = {}
  for (const [id, m] of Object.entries(e.marcas)) marcas[id] = { nivel: m.nivel, valor: m.valor }
  const sem = resumenSemanal(e)
  return {
    total: porcentajeTotal(e),
    grupos: porcentajePorGrupo(e),
    marcas,
    racha: rachaDias(e),
    semanas: rachaSemanas(e),
    logros: logrosConseguidos(e).length,
    semana: { dias: sem.dias, registros: sem.registros, kg: tonelajeSemanal(e) || undefined },
    recientes: e.historial.slice(0, 8).map((r) => ({ skillId: r.skillId, nivel: r.nivel, valor: r.valor, fecha: r.fecha })),
    actualizado: e.actualizado,
  }
}

/** Traduce errores de Supabase a algo entendible (p. ej. falta ejecutar el SQL). */
function err(e: { message?: string; code?: string } | null): never {
  const m = e?.message ?? 'Error desconocido'
  if (e?.code === '42P01' || e?.code === 'PGRST205' || e?.code === 'PGRST202' || /does not exist|schema cache/i.test(m))
    throw new Error('Falta activar el modo amigos en Supabase: ejecuta supabase/amigos.sql en el SQL Editor.')
  throw new Error(m)
}

function cliente() {
  const id = usuarioId()
  if (!supabase || !id) throw new Error('Inicia sesión (Perfil › Sincronización) para usar amigos.')
  return { sb: supabase, id }
}

const ALFABETO = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'
function nuevoCodigo() {
  const a = crypto.getRandomValues(new Uint8Array(6))
  return [...a].map((n) => ALFABETO[n % ALFABETO.length]).join('')
}

export async function miPerfil(): Promise<Perfil | null> {
  const { sb, id } = cliente()
  const { data, error } = await sb.from('perfiles').select('*').eq('user_id', id).maybeSingle()
  if (error) err(error)
  return data as Perfil | null
}

export async function publicarPerfil(nombre: string): Promise<Perfil> {
  const { sb, id } = cliente()
  const actual = await miPerfil()
  const fila = { user_id: id, codigo: actual?.codigo ?? nuevoCodigo(), nombre: nombre.trim().slice(0, 40), resumen: resumenDe(getEstado()), updated_at: new Date().toISOString() }
  const { data, error } = await sb.from('perfiles').upsert(fila).select().single()
  if (error) err(error)
  return data as Perfil
}

export async function dejarDeCompartir() {
  const { sb, id } = cliente()
  const { error } = await sb.from('perfiles').delete().eq('user_id', id)
  if (error) err(error)
}

/** Actualiza el resumen público tras cada sincronización (si el perfil existe). */
let ultimoResumen = 0
onTrasSync(async () => {
  if (!supabase || !usuarioId() || Date.now() - ultimoResumen < 60000) return
  ultimoResumen = Date.now()
  await supabase
    .from('perfiles')
    .update({ resumen: resumenDe(getEstado()), updated_at: new Date().toISOString() })
    .eq('user_id', usuarioId()!)
})

export async function agregarAmigo(codigo: string) {
  const { sb } = cliente()
  const { error } = await sb.rpc('agregar_amigo', { p_codigo: codigo })
  if (error) err(error)
}

export async function quitarAmigo(amigoId: string) {
  const { sb, id } = cliente()
  const { error } = await sb.from('amistades').delete().or(`and(user_id.eq.${id},amigo_id.eq.${amigoId}),and(user_id.eq.${amigoId},amigo_id.eq.${id})`)
  if (error) err(error)
}

export async function listarAmigos(): Promise<{ perfiles: Perfil[]; sinPerfil: string[] }> {
  const { sb, id } = cliente()
  const { data: am, error } = await sb.from('amistades').select('amigo_id').eq('user_id', id)
  if (error) err(error)
  const ids = (am ?? []).map((a) => a.amigo_id as string)
  if (!ids.length) return { perfiles: [], sinPerfil: [] }
  const { data, error: e2 } = await sb.from('perfiles').select('*').in('user_id', ids)
  if (e2) err(e2)
  const perfiles = (data ?? []) as Perfil[]
  return { perfiles, sinPerfil: ids.filter((x) => !perfiles.some((p) => p.user_id === x)) }
}

export async function listarRetos(): Promise<Reto[]> {
  const { sb } = cliente()
  const { data, error } = await sb.from('retos').select('*').order('created_at', { ascending: false }).limit(50)
  if (error) err(error)
  return (data ?? []) as Reto[]
}

export async function crearReto(r: Pick<Reto, 'para' | 'skill_id' | 'nivel' | 'meta' | 'hasta' | 'mensaje'>) {
  const { sb, id } = cliente()
  const { error } = await sb.from('retos').insert({ ...r, de: id })
  if (error) err(error)
}

export async function cambiarEstadoReto(id: string, estado: Reto['estado']) {
  const { sb } = cliente()
  const { error } = await sb.from('retos').update({ estado }).eq('id', id)
  if (error) err(error)
}

/** Avance hacia un reto (0-1) según las marcas: nivel superior = cumplido. */
export function avanceReto(r: Pick<Reto, 'nivel' | 'meta'>, marca?: { nivel: number; valor: number }): number {
  if (!marca) return 0
  if (marca.nivel > r.nivel) return 1
  if (marca.nivel < r.nivel) return 0
  return Math.min(1, marca.valor / r.meta)
}

export type CriterioRanking = 'skill' | 'racha' | 'volumen' | 'total'

export interface FilaRanking {
  id: string
  nombre: string
  yo: boolean
  /** valor para ordenar (mayor = mejor) */
  orden: number[]
  /** texto principal y secundario */
  valor: string
  detalle?: string
}

/** Clasificación entre tus amigos y tú por skill, racha, volumen semanal o % total. */
export function ranking(yo: { id: string; resumen: Resumen }, amigos: Perfil[], criterio: CriterioRanking, skillId?: string): FilaRanking[] {
  const gente = [{ id: yo.id, nombre: 'Tú', yo: true, r: yo.resumen }, ...amigos.map((a) => ({ id: a.user_id, nombre: a.nombre, yo: false, r: a.resumen }))]
  const filas: FilaRanking[] = []
  for (const p of gente) {
    const r = p.r ?? ({} as Resumen)
    if (criterio === 'skill') {
      const m = skillId ? r.marcas?.[skillId] : undefined
      if (!m) continue
      filas.push({ id: p.id, nombre: p.nombre, yo: p.yo, orden: [m.nivel, m.valor], valor: '', detalle: '' })
      // el texto lo pone la pantalla (necesita el catálogo)
    } else if (criterio === 'racha') {
      filas.push({ id: p.id, nombre: p.nombre, yo: p.yo, orden: [r.racha ?? 0, r.semanas ?? 0], valor: `${r.racha ?? 0} d`, detalle: `${r.semanas ?? 0} semanas seguidas` })
    } else if (criterio === 'volumen') {
      const kg = r.semana?.kg
      filas.push({
        id: p.id,
        nombre: p.nombre,
        yo: p.yo,
        orden: [r.semana?.registros ?? 0, kg ?? 0],
        valor: `${r.semana?.registros ?? 0} series`,
        detalle: `${r.semana?.dias ?? 0} días${kg ? ` · ${kg.toLocaleString('es')} kg` : ''}`,
      })
    } else {
      filas.push({ id: p.id, nombre: p.nombre, yo: p.yo, orden: [r.total ?? 0], valor: `${r.total ?? 0}%`, detalle: `${r.logros ?? 0} logros` })
    }
  }
  const cmp = (a: number[], b: number[]) => {
    for (let i = 0; i < Math.max(a.length, b.length); i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (b[i] ?? 0) - (a[i] ?? 0)
    return 0
  }
  return filas.sort((a, b) => cmp(a.orden, b.orden) || (a.yo ? -1 : b.yo ? 1 : 0))
}
