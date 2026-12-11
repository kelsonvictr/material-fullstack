import axios from 'axios'

// Todas as chamadas começam com /api. Quem repassa para a API de verdade
// é o Vite (no desenvolvimento) ou a Vercel (em produção).
const api = axios.create({ baseURL: '/api' })

// Antes de cada chamada: coloca o token no cabeçalho Authorization
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

// Depois de cada resposta: se a API disser 401, o token não vale mais. Volta para Entrar.
// (As telas Entrar e Criar conta tratam o próprio 401, para mostrar "senha inválida".)
api.interceptors.response.use(
  (resposta) => resposta,
  (erro) => {
    const telaPublica = ['/entrar', '/criar-conta'].includes(window.location.pathname)
    if (erro.response && erro.response.status === 401 && !telaPublica) {
      localStorage.removeItem('token')
      window.location.href = '/entrar'
    }
    return Promise.reject(erro)
  },
)

// Transforma o erro da API em um texto para mostrar na tela
export function mensagemDeErro(erro) {
  if (!erro.response) {
    return 'Não foi possível falar com a API. Ela está no ar?'
  }
  const dados = erro.response.data
  if (dados && typeof dados === 'object') {
    // Erro de regra de negócio: { status, error, message, ... }
    if (dados.message) return dados.message
    if (dados.mensagem) return dados.mensagem
    // Erro de validação: { campo: "mensagem", ... }
    if (!dados.status) {
      const mensagens = Object.values(dados).filter((valor) => typeof valor === 'string')
      if (mensagens.length > 0) return mensagens.join(' · ')
    }
  }
  if (erro.response.status === 401) return 'E-mail ou senha inválidos'
  if (erro.response.status === 409) return 'Esse registro já existe'
  return `A API respondeu com erro ${erro.response.status}`
}

export default api
