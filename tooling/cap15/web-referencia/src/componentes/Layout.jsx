import { useEffect, useState } from 'react'
import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'
import api from '../api.js'
import { IconeCaixa, IconeCaminhao, IconeSair, Logo } from './Icones.jsx'

// Moldura das telas de dentro: menu lateral (no celular, barra embaixo) + conteúdo.
export default function Layout() {
  const navigate = useNavigate()
  const [usuario, setUsuario] = useState(null)
  const temToken = Boolean(localStorage.getItem('token'))

  useEffect(() => {
    if (!temToken) return
    api.get('/auth/eu').then((resposta) => setUsuario(resposta.data)).catch(() => {})
  }, [temToken])

  if (!temToken) {
    return <Navigate to="/entrar" replace />
  }

  function sair() {
    localStorage.removeItem('token')
    navigate('/entrar')
  }

  const iniciais = usuario ? usuario.nome.trim().slice(0, 2).toUpperCase() : '··'

  return (
    <div className="moldura">
      <aside className="menu">
        <Logo claro />
        <nav>
          <NavLink to="/produtos"><IconeCaixa /> <span>Produtos</span></NavLink>
          <NavLink to="/fornecedores"><IconeCaminhao /> <span>Fornecedores</span></NavLink>
        </nav>
        <div className="menu-usuario">
          <span className="avatar">{iniciais}</span>
          <div>
            <strong>{usuario ? usuario.nome : 'Carregando'}</strong>
            <small>{usuario ? usuario.email : ''}</small>
          </div>
          <button type="button" className="botao-icone" onClick={sair} aria-label="Sair" title="Sair">
            <IconeSair />
          </button>
        </div>
      </aside>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}
