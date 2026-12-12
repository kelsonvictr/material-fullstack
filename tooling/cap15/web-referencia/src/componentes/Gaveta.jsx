import { useEffect } from 'react'
import { IconeFechar } from './Icones.jsx'

// Painel que desliza da direita (no celular, sobe de baixo). Fecha no X, no fundo escuro e no Esc.
export default function Gaveta({ titulo, aberta, aoFechar, children }) {
  useEffect(() => {
    if (!aberta) return
    function tecla(evento) {
      if (evento.key === 'Escape') aoFechar()
    }
    window.addEventListener('keydown', tecla)
    return () => window.removeEventListener('keydown', tecla)
  }, [aberta, aoFechar])

  if (!aberta) return null
  return (
    <div className="gaveta-fundo" onClick={aoFechar}>
      <section className="gaveta" role="dialog" aria-modal="true" aria-label={titulo} onClick={(e) => e.stopPropagation()}>
        <header>
          <h3>{titulo}</h3>
          <button type="button" className="botao-icone" onClick={aoFechar} aria-label="Fechar">
            <IconeFechar />
          </button>
        </header>
        {children}
      </section>
    </div>
  )
}
