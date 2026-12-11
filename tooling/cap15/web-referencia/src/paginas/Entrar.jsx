import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { mensagemDeErro } from '../api.js'

export default function Entrar() {
  const navigate = useNavigate()
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')

  async function entrar(evento) {
    evento.preventDefault()
    setErro('')
    try {
      const resposta = await api.post('/auth/login', { email, senha })
      localStorage.setItem('token', resposta.data.token)
      navigate('/produtos')
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    }
  }

  return (
    <div className="tela-publica">
      <form className="cartao" onSubmit={entrar}>
        <h1>Entrar</h1>
        {erro && <p className="erro">{erro}</p>}
        <label>
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
        </label>
        <label>
          Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} required />
        </label>
        <button type="submit">Entrar</button>
        <p className="rodape">
          Ainda não tem conta? <Link to="/criar-conta">Criar conta</Link>
        </p>
      </form>
    </div>
  )
}
