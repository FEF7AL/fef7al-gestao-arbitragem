import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function App() {
  const [sessao, setSessao] = useState(null)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [arbitros, setArbitros] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSessao(data.session)
      setCarregando(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_evento, session) => setSessao(session)
    )

    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (sessao) carregarArbitros()
  }, [sessao])

  async function entrar(e) {
    e.preventDefault()
    setMensagem('')

    const { error } = await supabase.auth.signInWithPassword({
      email,
      password: senha
    })

    if (error) setMensagem(error.message)
  }

  async function carregarArbitros() {
    const { data, error } = await supabase
      .from('arbitros')
      .select('*')
      .order('nome')

    if (error) setMensagem(error.message)
    else setArbitros(data || [])
  }

  async function cadastrarArbitro(e) {
    e.preventDefault()
    setMensagem('')

    const { error } = await supabase.from('arbitros').insert([{
      nome,
      telefone,
      ativo: true
    }])

    if (error) {
      setMensagem(error.message)
    } else {
      setNome('')
      setTelefone('')
      setMensagem('Árbitro cadastrado com sucesso!')
      carregarArbitros()
    }
  }

  async function sair() {
    await supabase.auth.signOut()
    setArbitros([])
  }

  if (carregando) return <main>Carregando...</main>

  if (!sessao) {
    return (
      <main className="login">
        <section className="painel">
          <h1>FEF7AL</h1>
          <h2>Gestão de Arbitragem</h2>
          <p>Acesse com seu e-mail e senha.</p>

          <form onSubmit={entrar}>
            <label>E-mail</label>
            <input
              type="email"
              value={email}
              onChange={e => setEmail(e.target.value)}
              required
            />

            <label>Senha</label>
            <input
              type="password"
              value={senha}
              onChange={e => setSenha(e.target.value)}
              required
            />

            <button type="submit">Entrar</button>
          </form>

          {mensagem && <p className="mensagem">{mensagem}</p>}
        </section>
      </main>
    )
  }

  return (
    <main className="app">
      <header>
        <div>
          <h1>FEF7AL</h1>
          <p>Gestão de Arbitragem</p>
        </div>
        <button className="sair" onClick={sair}>Sair</button>
      </header>

      <section className="painel">
        <h2>Cadastro de árbitros</h2>

        <form onSubmit={cadastrarArbitro}>
          <label>Nome do árbitro</label>
          <input
            value={nome}
            onChange={e => setNome(e.target.value)}
            placeholder="Digite o nome"
            required
          />

          <label>Telefone</label>
          <input
            value={telefone}
            onChange={e => setTelefone(e.target.value)}
            placeholder="Digite o telefone"
          />

          <button type="submit">Cadastrar árbitro</button>
        </form>

        {mensagem && <p className="mensagem">{mensagem}</p>}
      </section>

      <section className="painel">
        <h2>Árbitros cadastrados ({arbitros.length})</h2>

        {arbitros.length === 0 ? (
          <p>Nenhum árbitro cadastrado.</p>
        ) : (
          arbitros.map(arbitro => (
            <article className="arbitro" key={arbitro.id}>
              <strong>{arbitro.nome}</strong>
              <span>{arbitro.telefone || 'Sem telefone'}</span>
              <small>{arbitro.ativo ? 'Ativo' : 'Inativo'}</small>
            </article>
          ))
        )}

        <button className="atualizar" onClick={carregarArbitros}>
          Atualizar lista
        </button>
      </section>

      <footer>FEF7AL • Sistema de Gestão de Arbitragem</footer>
    </main>
  )
}
