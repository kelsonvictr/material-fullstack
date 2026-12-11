import { useEffect, useState } from 'react'
import api, { mensagemDeErro } from '../api.js'

const FORMULARIO_VAZIO = { nome: '', cnpj: '', categoria: '', telefone: '' }

export default function Fornecedores() {
  const [fornecedores, setFornecedores] = useState([])
  const [formulario, setFormulario] = useState(FORMULARIO_VAZIO)
  const [erro, setErro] = useState('')

  async function carregar() {
    try {
      const resposta = await api.get('/fornecedores')
      setFornecedores(resposta.data)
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
      await api.post('/fornecedores', formulario)
      setFormulario(FORMULARIO_VAZIO)
      carregar()
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    }
  }

  return (
    <>
      <h2>Fornecedores</h2>
      {erro && <p className="erro">{erro}</p>}

      <form className="cartao formulario" onSubmit={cadastrar}>
        <h3>Novo fornecedor</h3>
        <div className="campos">
          <label>
            Nome
            <input name="nome" value={formulario.nome} onChange={mudarCampo} required />
          </label>
          <label>
            CNPJ
            <input name="cnpj" value={formulario.cnpj} onChange={mudarCampo} required />
          </label>
          <label>
            Categoria
            <input name="categoria" value={formulario.categoria} onChange={mudarCampo} required />
          </label>
          <label>
            Telefone
            <input name="telefone" value={formulario.telefone} onChange={mudarCampo} />
          </label>
        </div>
        <button type="submit">Cadastrar</button>
      </form>

      <table className="cartao">
        <thead>
          <tr>
            <th>Nome</th>
            <th>CNPJ</th>
            <th>Categoria</th>
            <th>Telefone</th>
          </tr>
        </thead>
        <tbody>
          {fornecedores.map((fornecedor) => (
            <tr key={fornecedor.id}>
              <td>{fornecedor.nome}</td>
              <td>{fornecedor.cnpj}</td>
              <td>{fornecedor.categoria}</td>
              <td>{fornecedor.telefone}</td>
            </tr>
          ))}
          {fornecedores.length === 0 && (
            <tr>
              <td colSpan="4" className="vazio">Nenhum fornecedor cadastrado.</td>
            </tr>
          )}
        </tbody>
      </table>
    </>
  )
}
