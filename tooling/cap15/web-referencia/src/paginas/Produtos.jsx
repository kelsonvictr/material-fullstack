import { useEffect, useState } from 'react'
import api, { mensagemDeErro } from '../api.js'

const FORMULARIO_VAZIO = { nome: '', preco: '', estoque: '', categoria: '', fornecedorId: '' }

export default function Produtos() {
  const [produtos, setProdutos] = useState([])
  const [fornecedores, setFornecedores] = useState([])
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO)
  const [erro, setErro] = useState('')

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
    }
  }

  useEffect(() => {
    carregar()
  }, [])

  function mudarCampo(evento) {
    setFormulario({ ...formulario, [evento.target.name]: evento.target.value })
  }

  async function cadastrar(evento) {
    evento.preventDefault()
    setErro('')
    try {
      await api.post('/produtos', {
        nome: formulario.nome,
        preco: formulario.preco === '' ? null : Number(formulario.preco),
        estoque: formulario.estoque === '' ? null : Number(formulario.estoque),
        categoria: formulario.categoria,
        fornecedorId: formulario.fornecedorId === '' ? null : Number(formulario.fornecedorId),
      })
      setFormulario(FORMULARIO_VAZIO)
      carregar()
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    }
  }

  async function excluir(id) {
    setErro('')
    try {
      await api.delete(`/produtos/${id}`)
      carregar()
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    }
  }

  return (
    <>
      <h2>Produtos</h2>
      {erro && <p className="erro">{erro}</p>}

      <form className="cartao formulario" onSubmit={cadastrar} noValidate>
        <h3>Novo produto</h3>
        <div className="campos">
          <label>
            Nome
            <input name="nome" value={formulario.nome} onChange={mudarCampo} />
          </label>
          <label>
            Preço
            <input name="preco" type="number" step="0.01" value={formulario.preco} onChange={mudarCampo} />
          </label>
          <label>
            Estoque
            <input name="estoque" type="number" step="1" value={formulario.estoque} onChange={mudarCampo} />
          </label>
          <label>
            Categoria
            <input name="categoria" value={formulario.categoria} onChange={mudarCampo} />
          </label>
          <label>
            Fornecedor
            <select name="fornecedorId" value={formulario.fornecedorId} onChange={mudarCampo}>
              <option value="">Escolha um fornecedor</option>
              {fornecedores.map((fornecedor) => (
                <option key={fornecedor.id} value={fornecedor.id}>
                  {fornecedor.nome}
                </option>
              ))}
            </select>
          </label>
        </div>
        <button type="submit">Cadastrar</button>
      </form>

      <table className="cartao">
        <thead>
          <tr>
            <th>Nome</th>
            <th>Preço</th>
            <th>Estoque</th>
            <th>Categoria</th>
            <th>Fornecedor</th>
            <th></th>
          </tr>
        </thead>
        <tbody>
          {produtos.map((produto) => (
            <tr key={produto.id}>
              <td>{produto.nome}</td>
              <td>{Number(produto.preco).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })}</td>
              <td>{produto.estoque}</td>
              <td>{produto.categoria}</td>
              <td>{produto.fornecedorNome}</td>
              <td className="acoes">
                <button type="button" className="botao-excluir" onClick={() => excluir(produto.id)}>
                  Excluir
                </button>
              </td>
            </tr>
          ))}
          {produtos.length === 0 && (
            <tr>
              <td colSpan="6" className="vazio">Nenhum produto cadastrado.</td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  )
}
