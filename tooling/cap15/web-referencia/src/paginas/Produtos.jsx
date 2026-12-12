import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import api, { mensagemDeErro } from '../api.js'
import Aviso from '../componentes/Aviso.jsx'
import Gaveta from '../componentes/Gaveta.jsx'
import { IconeAlerta, IconeBusca, IconeCaixa, IconeLixeira, IconeMais, IconeMoeda } from '../componentes/Icones.jsx'

const FORMULARIO_VAZIO = { nome: '', preco: '', estoque: '', categoria: '', fornecedorId: '' }
const emReais = (valor) => Number(valor).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })

// Selo colorido conforme a quantidade em estoque
function SeloEstoque({ estoque }) {
  if (estoque === 0) return <span className="selo selo-vermelho">Sem estoque</span>
  if (estoque < 10) return <span className="selo selo-ambar">{estoque} · baixo</span>
  return <span className="selo selo-verde">{estoque} em estoque</span>
}

export default function Produtos() {
  const [produtos, setProdutos] = useState([])
  const [fornecedores, setFornecedores] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO)
  const [gavetaAberta, setGavetaAberta] = useState(false)
  const [busca, setBusca] = useState('')
  const [confirmando, setConfirmando] = useState(null)
  const [erro, setErro] = useState('')
  const [erroFormulario, setErroFormulario] = useState('')
  const [aviso, setAviso] = useState('')

  async function carregar() {
    try {
      const [respostaProdutos, respostaFornecedores] = await Promise.all([
        api.get('/produtos'),
        api.get('/fornecedores'),
      ])
      setProdutos(respostaProdutos.data)
      setFornecedores(respostaFornecedores.data)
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
      await api.post('/produtos', {
        nome: formulario.nome,
        preco: formulario.preco === '' ? null : Number(formulario.preco),
        estoque: formulario.estoque === '' ? null : Number(formulario.estoque),
        categoria: formulario.categoria,
        fornecedorId: formulario.fornecedorId === '' ? null : Number(formulario.fornecedorId),
      })
      setFormulario(FORMULARIO_VAZIO)
      setGavetaAberta(false)
      setAviso('Produto cadastrado')
      carregar()
    } catch (falha) {
      setErroFormulario(mensagemDeErro(falha))
    }
  }

  async function excluir(id) {
    setErro('')
    setConfirmando(null)
    try {
      await api.delete(`/produtos/${id}`)
      setAviso('Produto excluído')
      carregar()
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    }
  }

  const termo = busca.trim().toLowerCase()
  const visiveis = produtos.filter((produto) =>
    [produto.nome, produto.categoria, produto.fornecedorNome].some((texto) => (texto || '').toLowerCase().includes(termo)),
  )
  const valorEmEstoque = produtos.reduce((soma, produto) => soma + Number(produto.preco) * produto.estoque, 0)
  const semEstoque = produtos.filter((produto) => produto.estoque === 0).length

  return (
    <>
      <header className="topo">
        <div>
          <h1>Produtos</h1>
          <p>Tudo o que a sua empresa vende, com preço e estoque.</p>
        </div>
        <button type="button" className="botao" onClick={() => setGavetaAberta(true)}>
          <IconeMais tamanho={18} /> Novo produto
        </button>
      </header>

      {erro && <p className="erro">{erro}</p>}

      <section className="indicadores">
        <article><span className="indicador-icone azul"><IconeCaixa /></span><div><small>Produtos cadastrados</small><strong>{carregando ? '–' : produtos.length}</strong></div></article>
        <article><span className="indicador-icone verde"><IconeMoeda /></span><div><small>Valor em estoque</small><strong>{carregando ? '–' : emReais(valorEmEstoque)}</strong></div></article>
        <article><span className="indicador-icone ambar"><IconeAlerta /></span><div><small>Sem estoque</small><strong>{carregando ? '–' : semEstoque}</strong></div></article>
      </section>

      <section className="painel">
        <div className="painel-topo">
          <label className="busca">
            <IconeBusca tamanho={18} />
            <input type="search" value={busca} onChange={(e) => setBusca(e.target.value)} placeholder="Buscar por nome, categoria ou fornecedor" aria-label="Buscar produto" />
          </label>
          <span className="contagem">{visiveis.length} de {produtos.length}</span>
        </div>

        {carregando && <div className="esqueleto"><i /><i /><i /></div>}

        {!carregando && produtos.length === 0 && (
          <div className="vazio">
            <span className="indicador-icone azul"><IconeCaixa tamanho={26} /></span>
            <h3>Nenhum produto por aqui ainda</h3>
            {fornecedores.length === 0
              ? <p>Comece cadastrando um fornecedor. Todo produto precisa de um.</p>
              : <p>Cadastre o primeiro e ele aparece nesta lista.</p>}
            {fornecedores.length === 0
              ? <Link className="botao" to="/fornecedores">Ir para Fornecedores</Link>
              : <button type="button" className="botao" onClick={() => setGavetaAberta(true)}><IconeMais tamanho={18} /> Novo produto</button>}
          </div>
        )}

        {!carregando && produtos.length > 0 && visiveis.length === 0 && (
          <div className="vazio"><p>Nada encontrado para “{busca}”.</p></div>
        )}

        {visiveis.length > 0 && (
          <ul className="lista">
            {visiveis.map((produto) => (
              <li key={produto.id}>
                <span className="avatar quadrado">{produto.nome.slice(0, 1).toUpperCase()}</span>
                <div className="lista-principal">
                  <strong>{produto.nome}</strong>
                  <small>{produto.fornecedorNome}</small>
                </div>
                {produto.categoria ? <span className="selo">{produto.categoria}</span> : <span />}
                <SeloEstoque estoque={produto.estoque} />
                <span className="preco">{emReais(produto.preco)}</span>
                {confirmando === produto.id ? (
                  <span className="confirmar">
                    <button type="button" className="botao-perigo" onClick={() => excluir(produto.id)}>Excluir</button>
                    <button type="button" className="botao-claro" onClick={() => setConfirmando(null)}>Cancelar</button>
                  </span>
                ) : (
                  <button type="button" className="botao-icone" onClick={() => setConfirmando(produto.id)} aria-label={`Excluir ${produto.nome}`} title="Excluir">
                    <IconeLixeira />
                  </button>
                )}
              </li>
            ))}
          </ul>
        )}
      </section>

      <Gaveta titulo="Novo produto" aberta={gavetaAberta} aoFechar={fecharGaveta}>
        <form className="form-gaveta" onSubmit={cadastrar} noValidate>
          {erroFormulario && <p className="erro">{erroFormulario}</p>}
          <label>
            Nome
            <input name="nome" value={formulario.nome} onChange={mudarCampo} placeholder="Ex.: Água mineral 500 ml" autoFocus />
          </label>
          <div className="dois">
            <label>
              Preço (R$)
              <input name="preco" type="number" step="0.01" inputMode="decimal" value={formulario.preco} onChange={mudarCampo} placeholder="0,00" />
            </label>
            <label>
              Estoque
              <input name="estoque" type="number" step="1" inputMode="numeric" value={formulario.estoque} onChange={mudarCampo} placeholder="0" />
            </label>
          </div>
          <label>
            Categoria
            <input name="categoria" value={formulario.categoria} onChange={mudarCampo} placeholder="Ex.: Bebidas" />
          </label>
          <label>
            Fornecedor
            <select name="fornecedorId" value={formulario.fornecedorId} onChange={mudarCampo}>
              <option value="">Escolha um fornecedor</option>
              {fornecedores.map((fornecedor) => (
                <option key={fornecedor.id} value={fornecedor.id}>{fornecedor.nome}</option>
              ))}
            </select>
          </label>
          <div className="form-acoes">
            <button type="button" className="botao-claro" onClick={fecharGaveta}>Cancelar</button>
            <button type="submit" className="botao">Cadastrar produto</button>
          </div>
        </form>
      </Gaveta>

      <Aviso texto={aviso} aoSumir={limparAviso} />
    </>
  )
}
