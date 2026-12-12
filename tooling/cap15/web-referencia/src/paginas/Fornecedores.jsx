import { useCallback, useEffect, useState } from 'react'
import api, { mensagemDeErro } from '../api.js'
import Aviso from '../componentes/Aviso.jsx'
import Gaveta from '../componentes/Gaveta.jsx'
import { IconeCaminhao, IconeMais, IconeTelefone } from '../componentes/Icones.jsx'

const FORMULARIO_VAZIO = { nome: '', cnpj: '', categoria: '', telefone: '' }

export default function Fornecedores() {
  const [fornecedores, setFornecedores] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO)
  const [gavetaAberta, setGavetaAberta] = useState(false)
  const [erro, setErro] = useState('')
  const [erroFormulario, setErroFormulario] = useState('')
  const [aviso, setAviso] = useState('')

  async function carregar() {
    try {
      const resposta = await api.get('/fornecedores')
      setFornecedores(resposta.data)
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    } finally {
      setCarregando(false)
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  const fecharGaveta = useCallback(() => setGavetaAberta(false), [])
  const limparAviso = useCallback(() => setAviso(''), [])

  function mudarCampo(evento) {
    setFormulario({ ...formulario, [evento.target.name]: evento.target.value })
  }

  async function cadastrar(evento) {
    evento.preventDefault()
    setErroFormulario('')
    try {
      await api.post('/fornecedores', formulario)
      setFormulario(FORMULARIO_VAZIO)
      setGavetaAberta(false)
      setAviso('Fornecedor cadastrado')
      carregar()
    } catch (falha) {
      setErroFormulario(mensagemDeErro(falha))
    }
  }

  return (
    <>
      <header className="topo">
        <div>
          <h1>Fornecedores</h1>
          <p>De quem a sua empresa compra.</p>
        </div>
        <button type="button" className="botao" onClick={() => setGavetaAberta(true)}>
          <IconeMais tamanho={18} /> Novo fornecedor
        </button>
      </header>

      {erro && <p className="erro">{erro}</p>}

      {carregando && <div className="painel"><div className="esqueleto"><i /><i /><i /></div></div>}

      {!carregando && fornecedores.length === 0 && (
        <section className="painel">
          <div className="vazio">
            <span className="indicador-icone azul"><IconeCaminhao tamanho={26} /></span>
            <h3>Nenhum fornecedor por aqui ainda</h3>
            <p>Cadastre o primeiro. Depois dele, dá para cadastrar produtos.</p>
            <button type="button" className="botao" onClick={() => setGavetaAberta(true)}><IconeMais tamanho={18} /> Novo fornecedor</button>
          </div>
        </section>
      )}

      {fornecedores.length > 0 && (
        <section className="cartoes">
          {fornecedores.map((fornecedor) => (
            <article key={fornecedor.id}>
              <header>
                <span className="avatar">{fornecedor.nome.slice(0, 2).toUpperCase()}</span>
                <div>
                  <strong>{fornecedor.nome}</strong>
                  <small>CNPJ {fornecedor.cnpj}</small>
                </div>
              </header>
              <footer>
                <span className="selo">{fornecedor.categoria}</span>
                {fornecedor.telefone && <span className="telefone"><IconeTelefone tamanho={16} /> {fornecedor.telefone}</span>}
              </footer>
            </article>
          ))}
        </section>
      )}

      <Gaveta titulo="Novo fornecedor" aberta={gavetaAberta} aoFechar={fecharGaveta}>
        <form className="form-gaveta" onSubmit={cadastrar}>
          {erroFormulario && <p className="erro">{erroFormulario}</p>}
          <label>
            Nome
            <input name="nome" value={formulario.nome} onChange={mudarCampo} placeholder="Ex.: Distribuidora Nordeste" required autoFocus />
          </label>
          <label>
            CNPJ
            <input name="cnpj" value={formulario.cnpj} onChange={mudarCampo} placeholder="00.000.000/0001-00" required />
          </label>
          <label>
            Categoria
            <input name="categoria" value={formulario.categoria} onChange={mudarCampo} placeholder="Ex.: Bebidas" required />
          </label>
          <label>
            Telefone
            <input name="telefone" type="tel" value={formulario.telefone} onChange={mudarCampo} placeholder="(83) 99999-0000" />
          </label>
          <div className="form-acoes">
            <button type="button" className="botao-claro" onClick={fecharGaveta}>Cancelar</button>
            <button type="submit" className="botao">Cadastrar fornecedor</button>
          </div>
        </form>
      </Gaveta>

      <Aviso texto={aviso} aoSumir={limparAviso} />
    </>
  )
}
