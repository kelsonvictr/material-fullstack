import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { mensagemDeErro } from '../api.js'

export default function CriarConta() {
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')

  async function criarConta(evento) {
    evento.preventDefault()
    setErro('')
    try {
      await api.post('/auth/registrar', { nome, email, senha })
      navigate('/entrar')
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    }
  }

  return (
    <div className="tela-publica">
      <form className="cartao" onSubmit={criarConta}>
        <h1>Criar conta</h1>
        {erro && <p className="erro">{erro}</p>}
        <label>
          Nome
          <input value={nome} onChange={(e) => setNome(e.target.value)} required />
        </label>
        <label>
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Senha (mínimo de 6 caracteres)
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </label>
        <button type="submit">Criar conta</button>
        <p className="rodape">
          Já tem conta? <Link to="/entrar">Entrar</Link>
        </p>
      </form>
    </div>
  )
}
