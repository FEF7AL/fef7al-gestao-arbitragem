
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
  const [jogos, setJogos] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState('')
  const [modo, setModo] = useState('login')

  const [dataJogo, setDataJogo] = useState('')
  const [horario, setHorario] = useState('')
  const [competicao, setCompeticao] = useState('')
  const [equipeA, setEquipeA] = useState('')
  const [equipeB, setEquipeB] = useState('')
  const [localJogo, setLocalJogo] = useState('')
  const [observacoesJogo, setObservacoesJogo] = useState('')
  const [jogoEditando, setJogoEditando] = useState(null)
  const [salvandoJogo, setSalvandoJogo] = useState(false)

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
    if (sessao) {
      carregarArbitros()
      carregarJogos()
    }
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

  async function carregarJogos() {
    const { data, error } = await supabase
      .from('jogos')
      .select('*')
      .order('data_jogo', { ascending: false })
      .order('horario', { ascending: false })

    if (error) {
      setMensagem('Erro ao carregar jogos: ' + error.message)
    } else {
      setJogos(data || [])
    }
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

  function limparFormularioJogo() {
    setDataJogo('')
    setHorario('')
    setCompeticao('')
    setEquipeA('')
    setEquipeB('')
    setLocalJogo('')
    setObservacoesJogo('')
    setJogoEditando(null)
  }

  function prepararEdicaoJogo(jogo) {
    setJogoEditando(jogo)
    setDataJogo(jogo.data_jogo || '')
    setHorario(jogo.horario || '')
    setCompeticao(jogo['competição'] || '')
    setEquipeA(jogo.equipe_a || '')
    setEquipeB(jogo.equipe_b || '')
    setLocalJogo(jogo.local_do_jogo || '')
    setObservacoesJogo(jogo['observações'] || '')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function salvarJogo(e) {
    e.preventDefault()
    setMensagem('')
    setSalvandoJogo(true)

    const dadosJogo = {
      data_jogo: dataJogo,
      horario,
      'competição': competicao,
      equipe_a: equipeA.trim(),
      equipe_b: equipeB.trim(),
      local_do_jogo: localJogo.trim(),
      'observações': observacoesJogo.trim()
    }

    const resultado = jogoEditando
      ? await supabase
          .from('jogos')
          .update(dadosJogo)
          .eq('id', jogoEditando.id)
      : await supabase
          .from('jogos')
          .insert([dadosJogo])

    setSalvandoJogo(false)

    if (resultado.error) {
      setMensagem('Erro ao salvar jogo: ' + resultado.error.message)
      return
    }

    setMensagem(
      jogoEditando
        ? 'Jogo atualizado com sucesso!'
        : 'Jogo cadastrado com sucesso!'
    )

    limparFormularioJogo()
    carregarJogos()
  }

  async function excluirJogo(jogo) {
    const confirmado = window.confirm(
      `Tem certeza que deseja excluir o jogo ${jogo.equipe_a} x ${jogo.equipe_b}?`
    )

    if (!confirmado) return

    const { error } = await supabase
      .from('jogos')
      .delete()
      .eq('id', jogo.id)

    if (error) {
      setMensagem('Erro ao excluir jogo: ' + error.message)
    } else {
      setMensagem('Jogo excluído com sucesso.')

      if (jogoEditando?.id === jogo.id) {
        limparFormularioJogo()
      }

      carregarJogos()
    }
  }

  async function sair() {
    await supabase.auth.signOut()
    setArbitros([])
    setJogos([])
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

      {mensagem && <section className="painel"><p className="mensagem">{mensagem}</p></section>}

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

      <section className="painel">
        <h2>{jogoEditando ? 'Editar jogo' : 'Cadastro de jogos'}</h2>

        <form onSubmit={salvarJogo}>
          <label>Data do jogo</label>
          <input
            type="date"
            value={dataJogo}
            onChange={e => setDataJogo(e.target.value)}
            required
          />

          <label>Horário</label>
          <input
            type="time"
            value={horario}
            onChange={e => setHorario(e.target.value)}
            required
          />

          <label>Competição</label>
          <input
            value={competicao}
            onChange={e => setCompeticao(e.target.value)}
            placeholder="Nome da competição"
            required
          />

          <label>Equipe A</label>
          <input
            value={equipeA}
            onChange={e => setEquipeA(e.target.value)}
            placeholder="Nome da primeira equipe"
            required
          />

          <label>Equipe B</label>
          <input
            value={equipeB}
            onChange={e => setEquipeB(e.target.value)}
            placeholder="Nome da segunda equipe"
            required
          />

          <label>Local do jogo</label>
          <input
            value={localJogo}
            onChange={e => setLocalJogo(e.target.value)}
            placeholder="Arena / campo"
          />

          <label>Observações</label>
          <input
            value={observacoesJogo}
            onChange={e => setObservacoesJogo(e.target.value)}
            placeholder="Observações (opcional)"
          />

          <button type="submit" disabled={salvandoJogo}>
            {salvandoJogo
              ? 'Salvando...'
              : jogoEditando
                ? 'Salvar alterações'
                : 'Cadastrar jogo'}
          </button>

          {jogoEditando && (
            <button
              type="button"
              className="atualizar"
              onClick={limparFormularioJogo}
            >
              Cancelar edição
            </button>
          )}
        </form>
      </section>

      <section className="painel">
        <h2>Jogos cadastrados ({jogos.length})</h2>

        {jogos.length === 0 ? (
          <p>Nenhum jogo cadastrado.</p>
        ) : (
          jogos.map(jogo => (
            <article className="arbitro" key={jogo.id}>
              <strong>{jogo.equipe_a} x {jogo.equipe_b}</strong>
              <span>
                {jogo.data_jogo
                  ? new Date(`${jogo.data_jogo}T00:00:00`).toLocaleDateString('pt-BR')
                  : ''}
                {' • '}
                {jogo.horario || ''}
              </span>
              <span>{jogo['competição'] || ''}</span>
              <span>{jogo.local_do_jogo || 'Local não informado'}</span>

              {jogo['observações'] && (
                <small>{jogo['observações']}</small>
              )}

              <button
                type="button"
                className="atualizar"
                onClick={() => prepararEdicaoJogo(jogo)}
              >
                Editar
              </button>

              <button
                type="button"
                onClick={() => excluirJogo(jogo)}
              >
                Excluir
              </button>
            </article>
          ))
        )}

        <button
          type="button"
          className="atualizar"
          onClick={carregarJogos}
        >
          Atualizar jogos
        </button>
      </section>

      <footer>FEF7AL • Sistema de Gestão de Arbitragem</footer>
    </main>
  )
}
