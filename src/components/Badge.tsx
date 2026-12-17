import { useId } from 'react'

/** Badge hexagonal dorado sobre negro. Bloqueado = contorno apagado con el progreso. */
export default function Badge({ sigla, conseguido, progreso = 0, size = 72 }: { sigla: string; conseguido: boolean; progreso?: number; size?: number }) {
  const id = 'g' + useId().replace(/[^a-zA-Z0-9]/g, '')
  const hex = 'M50 4 L90 27 L90 73 L50 96 L10 73 L10 27 Z'
  const inner = 'M50 14 L81 32 L81 68 L50 86 L19 68 L19 32 Z'
  const len = 276 // perímetro aprox. del hexágono interior para el trazo de progreso
  const fs = sigla.length > 2 ? 20 : 26
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#FFE9A3" />
          <stop offset="0.45" stopColor="#D4AF37" />
          <stop offset="1" stopColor="#8A6A12" />
        </linearGradient>
      </defs>
      {conseguido ? (
        <>
          <path d={hex} fill={`url(#${id})`} />
          <path d={inner} fill="#0B0B0C" stroke={`url(#${id})`} strokeWidth="1.5" />
          <text x="50" y={50 + fs / 3} textAnchor="middle" fontSize={fs} fontWeight="800" fill={`url(#${id})`} letterSpacing="0.5">
            {sigla}
          </text>
        </>
      ) : (
        <>
          <path d={hex} fill="#141414" stroke="#2C2A24" strokeWidth="2" />
          <path d={inner} fill="#0B0B0C" stroke="#2C2A24" strokeWidth="1.5" />
          {progreso > 0 && (
            <path d={inner} fill="none" stroke="#8A6A12" strokeWidth="3" strokeDasharray={`${progreso * len} ${len}`} strokeLinecap="round" />
          )}
          <text x="50" y={50 + fs / 3} textAnchor="middle" fontSize={fs} fontWeight="800" fill="#7A7258">
            {sigla}
          </text>
        </>
      )}
    </svg>
  )
}
