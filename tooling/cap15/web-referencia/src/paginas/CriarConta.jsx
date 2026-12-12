import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import api, { mensagemDeErro } from '../api.js'
import TelaPublica from '../componentes/TelaPublica.jsx'

export default function CriarConta() {
  const navigate = useNavigate()
  const [nome, setNome] = useState('')
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState('')
  const [enviando, setEnviando] = useState(false)

  async function criar(evento) {
    evento.preventDefault()
    setErro('')
    setEnviando(true)
    try {
      await api.post('/auth/registrar', { nome, email, senha })
      navigate('/entrar')
    } catch (falha) {
      setErro(mensagemDeErro(falha))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <TelaPublica>
      <form className="form-publico" onSubmit={criar}>
        <h1>Criar conta</h1>
        <p className="subtitulo">Leva menos de um minuto.</p>
        {erro && <p className="erro">{erro}</p>}
        <label>
          Nome
          <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Como podemos te chamar" autoComplete="name" required />
        </label>
        <label>
          E-mail
          <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="voce@empresa.com" autoComplete="email" required />
        </label>
        <label>
          Senha
          <input type="password" value={senha} onChange={(e) => setSenha(e.target.value)} placeholder="No mínimo 6 caracteres" autoComplete="new-password" minLength={6} required />
        </label>
        <button type="submit" className="botao" disabled={enviando}>{enviando ? 'Criando…' : 'Criar conta'}</button>
        <p className="rodape">
          Já tem conta? <Link to="/entrar">Entrar</Link>
        </p>
      </form>
    </TelaPublica>
  )
}
