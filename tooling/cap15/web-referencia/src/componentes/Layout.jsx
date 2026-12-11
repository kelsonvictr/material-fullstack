import { NavLink, Navigate, Outlet, useNavigate } from 'react-router-dom'

// Moldura das telas de dentro: menu lateral + conteúdo. Sem token, manda para Entrar.
export default function Layout() {
  const navigate = useNavigate()

  if (!localStorage.getItem('token')) {
    return <Navigate to="/entrar" replace />
  }

  function sair() {
    localStorage.removeItem('token')
    navigate('/entrar')
  }

  return (
    <div className="moldura">
      <aside className="menu">
        <h1>GestorPRO</h1>
        <nav>
          <NavLink to="/produtos">Produtos</NavLink>
          <NavLink to="/fornecedores">Fornecedores</NavLink>
        </nav>
        <button type="button" className="botao-sair" onClick={sair}>
          Sair
        </button>
      </aside>
      <main className="conteudo">
        <Outlet />
      </main>
    </div>
  )
}
