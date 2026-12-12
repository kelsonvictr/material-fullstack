import { IconeCerto, Logo } from './Icones.jsx'

// Moldura de Entrar e Criar conta: painel escuro da marca de um lado, formulário do outro
export default function TelaPublica({ children }) {
  return (
    <div className="publica">
      <aside className="publica-marca">
        <Logo claro />
        <div>
          <h2>Seu estoque e seus fornecedores, em um só lugar.</h2>
          <ul>
            <li><IconeCerto tamanho={18} /> Produtos com preço e estoque sempre à mão</li>
            <li><IconeCerto tamanho={18} /> Fornecedores organizados por categoria</li>
            <li><IconeCerto tamanho={18} /> Acesso protegido por login</li>
          </ul>
        </div>
        <p className="publica-rodape">API em Spring Boot na AWS · Front em React na Vercel</p>
      </aside>
      <main className="publica-form">{children}</main>
    </div>
  )
}
