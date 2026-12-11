import { Navigate, Route, Routes } from 'react-router-dom'
import Layout from './componentes/Layout.jsx'
import CriarConta from './paginas/CriarConta.jsx'
import Entrar from './paginas/Entrar.jsx'
import Fornecedores from './paginas/Fornecedores.jsx'
import Produtos from './paginas/Produtos.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/entrar" element={<Entrar />} />
      <Route path="/criar-conta" element={<CriarConta />} />
      <Route element={<Layout />}>
        <Route path="/produtos" element={<Produtos />} />
        <Route path="/fornecedores" element={<Fornecedores />} />
      </Route>
      <Route path="*" element={<Navigate to="/produtos" replace />} />
    </Routes>
  )
}
