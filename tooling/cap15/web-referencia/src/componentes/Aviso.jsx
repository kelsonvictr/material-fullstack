import { useEffect } from 'react'
import { IconeCerto } from './Icones.jsx'

// Aviso verde que aparece no canto e some sozinho depois de 3 segundos
export default function Aviso({ texto, aoSumir }) {
  useEffect(() => {
    if (!texto) return
    const relogio = setTimeout(aoSumir, 3000)
    return () => clearTimeout(relogio)
  }, [texto, aoSumir])

  if (!texto) return null
  return (
    <div className="aviso" role="status">
      <IconeCerto tamanho={18} /> {texto}
    </div>
  )
}
