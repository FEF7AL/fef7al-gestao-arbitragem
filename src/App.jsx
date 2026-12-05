
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

export default function App() {
  const [sessao, setSessao] = useState(null)
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [novaSenha, setNovaSenha] = useState('')
  const [confirmarSenha, setConfirmarSenha] = useState('')
  const [nome, setNome] = useState('')
  const [telefone, setTelefone] = useState('')
  const [arbitros, setArbitros] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState('')
  const [modo, setModo] = useState('login')

  useEffect(() => {
    const { data: listener } = supabase.auth.onAuthStateChange(
      (evento, session) => {
        setSessao(session)

        if (evento === 'PASSWORD_RECOVERY') {
          setModo('novaSenha')
          setMensagem('Cadastre sua nova senha.')
        }
      }
    )

    supabase.auth.getSession().then(({ data, error }) => {
      if (error) setMensagem(error.message)
      setSessao(data.session)
      setCarregando(false)
    })

    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (sessao) carregarArbitros()
  }, [sessao])

  async function entrar(e) {
    e.preventDefault()
    setMensagem('')

    const { error } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password: senha
    })

    if (error) setMensagem('Erro no login: ' + error.message)
  }

  async function recuperarSenha(e) {
    e.preventDefault()
    setMensagem('')

    const { error } = await supabase.auth.resetPasswordForEmail(
      email.trim(),
      { redirectTo: window.location.origin }
    )

    if (error) {
      setMensagem(error.message)
    } else {
      setMensagem('E-mail de recuperação enviado. Verifique sua caixa de entrada.')
    }
  }

  async function salvarNovaSenha(e) {
    e.preventDefault()
    setMensagem('')

    if (novaSenha.length < 6) {
      setMensagem('A senha precisa ter pelo menos 6 caracteres.')
      return
    }

    if (novaSenha !== confirmarSenha) {
      setMensagem('As senhas não são iguais.')
      return
    }

    const { error } = await supabase.auth.updateUser({
      password: novaSenha
    })

    if (error) {
      setMensagem('Não foi possível alterar a senha: ' + error.message)
      return
    }

    await supabase.auth.signOut()

    setSessao(null)
    setSenha('')
    setNovaSenha('')
    setConfirmarSenha('')
    setModo('login')
    setMensagem('Senha alterada com sucesso! Entre com sua nova senha.')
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

  if (modo === 'novaSenha') {
    return (
      <main className="login">
        <section className="painel">
          <h1>FEF7AL</h1>
          <h2>Redefinir senha</h2>
          <p>Digite e confirme sua nova senha.</p>

          <form onSubmit={salvarNovaSenha}>
            <label>Nova senha</label>
            <input
              type="password"
              value={novaSenha}
              onChange={e => setNovaSenha(e.target.value)}
              minLength={6}
              required
            />

            <label>Confirmar nova senha</label>
            <input
              type="password"
              value={confirmarSenha}
              onChange={e => setConfirmarSenha(e.target.value)}
              minLength={6}
              required
            />

            <button type="submit">Salvar nova senha</button>
          </form>

          {mensagem && <p className="mensagem">{mensagem}</p>}
        </section>
      </main>
    )
  }

  if (!sessao) {
    return (
      <main className="login">
        <section className="painel">
          <h1>FEF7AL</h1>
          <h2>Gestão de Arbitragem</h2>

          {modo === 'recuperar' ? (
            <>
              <p>Informe seu e-mail para receber o link de recuperação.</p>

              <form onSubmit={recuperarSenha}>
                <label>E-mail cadastrado</label>
                <input
                  type="email"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />

                <button type="submit">Enviar recuperação</button>
              </form>

              <button
                type="button"
                className="atualizar"
                onClick={() => {
                  setModo('login')
                  setMensagem('')
                }}
              >
                Voltar ao login
              </button>
            </>
          ) : (
            <>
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

              <button
                type="button"
                className="atualizar"
                onClick={() => {
                  setModo('recuperar')
                  setMensagem('')
                }}
              >
                Esqueci minha senha
              </button>
            </>
          )}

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
