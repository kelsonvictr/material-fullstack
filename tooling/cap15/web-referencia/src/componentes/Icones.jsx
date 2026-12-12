// Ícones desenhados em SVG (traço fino, herdam a cor do texto). Sem biblioteca extra.
function Icone({ children, tamanho = 20 }) {
  return (
    <svg width={tamanho} height={tamanho} viewBox="0 0 24 24" fill="none" stroke="currentColor"
      strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      {children}
    </svg>
  )
}

export const IconeCaixa = (p) => (<Icone {...p}><path d="M21 8 12 3 3 8v8l9 5 9-5V8Z" /><path d="m3 8 9 5 9-5" /><path d="M12 13v8" /></Icone>)
export const IconeCaminhao = (p) => (<Icone {...p}><path d="M3 6h11v10H3z" /><path d="M14 9h4l3 3v4h-7" /><circle cx="7" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></Icone>)
export const IconeSair = (p) => (<Icone {...p}><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4" /><path d="m16 17 5-5-5-5" /><path d="M21 12H9" /></Icone>)
export const IconeMais = (p) => (<Icone {...p}><path d="M12 5v14M5 12h14" /></Icone>)
export const IconeBusca = (p) => (<Icone {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icone>)
export const IconeLixeira = (p) => (<Icone {...p}><path d="M4 7h16" /><path d="M10 11v6M14 11v6" /><path d="M6 7l1 13h10l1-13" /><path d="M9 7V4h6v3" /></Icone>)
export const IconeFechar = (p) => (<Icone {...p}><path d="M6 6l12 12M18 6 6 18" /></Icone>)
export const IconeCerto = (p) => (<Icone {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icone>)
export const IconeMoeda = (p) => (<Icone {...p}><circle cx="12" cy="12" r="9" /><path d="M15 9.5C14.5 8.6 13.4 8 12 8c-1.7 0-3 .9-3 2.1 0 2.9 6 1.5 6 4.3 0 1.200-1.300 2.100-3 2.100" /><path d="M12 6v2M12 16.5V18" /></Icone>)
export const IconeAlerta = (p) => (<Icone {...p}><path d="M12 4 2.5 20h19L12 4Z" /><path d="M12 10v4.5M12 17.5v.01" /></Icone>)
export const IconeTelefone = (p) => (<Icone {...p}><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2Z" /></Icone>)

export function Logo({ claro = false }) {
  return (
    <span className={claro ? 'logo logo-claro' : 'logo'}>
      <span className="logo-marca"><IconeCaixa tamanho={18} /></span>
      <span>Gestor<b>PRO</b></span>
    </span>
  )
}
