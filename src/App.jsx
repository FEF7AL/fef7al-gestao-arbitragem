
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
  const [arbitragem, setArbitragem] = useState([])
  const [carregando, setCarregando] = useState(true)
  const [mensagem, setMensagem] = useState('')
  const [modo, setModo] = useState('login')
  const [abaAtiva, setAbaAtiva] = useState('inicio')

  const [dataJogo, setDataJogo] = useState('')
  const [horario, setHorario] = useState('')
  const [competicao, setCompeticao] = useState('')
  const [equipeA, setEquipeA] = useState('')
  const [equipeB, setEquipeB] = useState('')
  const [localJogo, setLocalJogo] = useState('')
  const [observacoesJogo, setObservacoesJogo] = useState('')
  const [jogoEditando, setJogoEditando] = useState(null)
  const [salvandoJogo, setSalvandoJogo] = useState(false)

  const [jogoEscala, setJogoEscala] = useState('')
  const [arbitrosSelecionados, setArbitrosSelecionados] = useState([])
  const [valoresEscala, setValoresEscala] = useState({})
  const [observacoesEscala, setObservacoesEscala] = useState('')
  const [salvandoEscala, setSalvandoEscala] = useState(false)

  const [arbitroHistorico, setArbitroHistorico] = useState('')
  const [dataInicio, setDataInicio] = useState('')
  const [dataFim, setDataFim] = useState('')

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
      carregarArbitragem()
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
    if (error) setMensagem(error.message)
    else setMensagem('E-mail de recuperação enviado. Verifique sua caixa de entrada.')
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

    const { error } = await supabase.auth.updateUser({ password: novaSenha })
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

    if (error) setMensagem('Erro ao carregar árbitros: ' + error.message)
    else setArbitros(data || [])
  }

  async function carregarJogos() {
    const { data, error } = await supabase
      .from('jogos')
      .select('*')
      .order('data_jogo', { ascending: false })
      .order('horario', { ascending: false })

    if (error) setMensagem('Erro ao carregar jogos: ' + error.message)
    else setJogos(data || [])
  }

  async function carregarArbitragem() {
    const { data, error } = await supabase
      .from('arbitragem_jogos')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setMensagem('Erro ao carregar escalas: ' + error.message)
    else setArbitragem(data || [])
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
      setMensagem('Erro ao cadastrar árbitro: ' + error.message)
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
    setCompeticao(jogo.competicao || '')
    setEquipeA(jogo.equipe_a || '')
    setEquipeB(jogo.equipe_b || '')
    setLocalJogo(jogo.local_jogo || '')
    setObservacoesJogo(jogo.observacoes || '')
    setAbaAtiva('jogos')
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  async function salvarJogo(e) {
    e.preventDefault()
    setMensagem('')
    setSalvandoJogo(true)

    const dadosJogo = {
      data_jogo: dataJogo,
      horario,
      competicao,
      equipe_a: equipeA.trim(),
      equipe_b: equipeB.trim(),
      local_jogo: localJogo.trim(),
      observacoes: observacoesJogo.trim()
    }

    const resultado = jogoEditando
      ? await supabase.from('jogos').update(dadosJogo).eq('id', jogoEditando.id)
      : await supabase.from('jogos').insert([dadosJogo])

    setSalvandoJogo(false)

    if (resultado.error) {
      setMensagem('Erro ao salvar jogo: ' + resultado.error.message)
      return
    }

    setMensagem(jogoEditando ? 'Jogo atualizado com sucesso!' : 'Jogo cadastrado com sucesso!')
    limparFormularioJogo()
    carregarJogos()
  }

  async function excluirJogo(jogo) {
    const confirmado = window.confirm(
      `Tem certeza que deseja excluir o jogo ${jogo.equipe_a} x ${jogo.equipe_b}?`
    )
    if (!confirmado) return

    const { error } = await supabase.from('jogos').delete().eq('id', jogo.id)

    if (error) {
      setMensagem('Erro ao excluir jogo: ' + error.message)
    } else {
      setMensagem('Jogo excluído com sucesso.')
      if (jogoEditando?.id === jogo.id) limparFormularioJogo()
      carregarJogos()
    }
  }

  function selecionarJogoParaEscala(id) {
    setJogoEscala(id)
    const existentes = arbitragem.filter(
      item => String(item.jogo_id) === String(id)
    )
    setArbitrosSelecionados(existentes.map(item => String(item.arbitro_id)))

    const valores = {}
    existentes.forEach(item => {
      valores[String(item.arbitro_id)] = item.valor_recebido ?? ''
    })
    setValoresEscala(valores)
    setObservacoesEscala('')
  }

  function alternarArbitro(id) {
    const chave = String(id)
    setArbitrosSelecionados(atual =>
      atual.includes(chave)
        ? atual.filter(item => item !== chave)
        : [...atual, chave]
    )
  }

  async function salvarEscala(e) {
    e.preventDefault()
    setMensagem('')

    if (!jogoEscala) {
      setMensagem('Selecione um jogo.')
      return
    }
    if (arbitrosSelecionados.length === 0) {
      setMensagem('Selecione pelo menos um árbitro.')
      return
    }

    for (const id of arbitrosSelecionados) {
      if (valoresEscala[id] === '' || valoresEscala[id] === undefined ||
          Number.isNaN(Number(valoresEscala[id])) || Number(valoresEscala[id]) < 0) {
        setMensagem('Informe um valor válido para cada árbitro selecionado.')
        return
      }
    }

    setSalvandoEscala(true)

    for (const id of arbitrosSelecionados) {
      const existente = arbitragem.find(
        item => String(item.jogo_id) === String(jogoEscala) &&
                String(item.arbitro_id) === String(id)
      )

      const dados = {
        jogo_id: jogoEscala,
        arbitro_id: id,
        valor_recebido: Number(valoresEscala[id]),
        observacoes: observacoesEscala.trim()
      }

      const resultado = existente
        ? await supabase.from('arbitragem_jogos').update(dados).eq('id', existente.id)
        : await supabase.from('arbitragem_jogos').insert([dados])

      if (resultado.error) {
        setSalvandoEscala(false)
        setMensagem('Erro ao salvar escala: ' + resultado.error.message)
        return
      }
    }

    setSalvandoEscala(false)
    setMensagem('Escala salva com sucesso!')
    await carregarArbitragem()
    selecionarJogoParaEscala(jogoEscala)
  }

  async function excluirEscala(item) {
    const arbitro = arbitros.find(a => String(a.id) === String(item.arbitro_id))
    const confirmado = window.confirm(
      `Deseja retirar ${arbitro?.nome || 'este árbitro'} da escala?`
    )
    if (!confirmado) return

    const { error } = await supabase
      .from('arbitragem_jogos')
      .delete()
      .eq('id', item.id)

    if (error) setMensagem('Erro ao retirar árbitro: ' + error.message)
    else {
      setMensagem('Árbitro retirado da escala.')
      await carregarArbitragem()
      selecionarJogoParaEscala(jogoEscala)
    }
  }

  function formatarData(data) {
    if (!data) return ''
    return new Date(`${data}T00:00:00`).toLocaleDateString('pt-BR')
  }

  function formatarDinheiro(valor) {
    return Number(valor || 0).toLocaleString('pt-BR', {
      style: 'currency',
      currency: 'BRL'
    })
  }

  const escalasDoHistorico = arbitragem
    .filter(item => !arbitroHistorico || String(item.arbitro_id) === String(arbitroHistorico))
    .map(item => {
      const jogo = jogos.find(j => String(j.id) === String(item.jogo_id))
      const arbitro = arbitros.find(a => String(a.id) === String(item.arbitro_id))
      return { ...item, jogo, arbitro }
    })
    .filter(item => item.jogo)
    .filter(item => !dataInicio || item.jogo.data_jogo >= dataInicio)
    .filter(item => !dataFim || item.jogo.data_jogo <= dataFim)
    .sort((a, b) => {
      const dataA = `${a.jogo.data_jogo || ''} ${a.jogo.horario || ''}`
      const dataB = `${b.jogo.data_jogo || ''} ${b.jogo.horario || ''}`
      return dataB.localeCompare(dataA)
    })

  const totalHistorico = escalasDoHistorico.reduce(
    (total, item) => total + Number(item.valor_recebido || 0), 0
  )

  async function sair() {
    await supabase.auth.signOut()
    setArbitros([])
    setJogos([])
    setArbitragem([])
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
            <input type="password" value={novaSenha} onChange={e => setNovaSenha(e.target.value)} minLength={6} required />
            <label>Confirmar nova senha</label>
            <input type="password" value={confirmarSenha} onChange={e => setConfirmarSenha(e.target.value)} minLength={6} required />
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
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                <button type="submit">Enviar recuperação</button>
              </form>
              <button type="button" className="atualizar" onClick={() => { setModo('login'); setMensagem('') }}>
                Voltar ao login
              </button>
            </>
          ) : (
            <>
              <p>Acesse com seu e-mail e senha.</p>
              <form onSubmit={entrar}>
                <label>E-mail</label>
                <input type="email" value={email} onChange={e => setEmail(e.target.value)} required />
                <label>Senha</label>
                <input type="password" value={senha} onChange={e => setSenha(e.target.value)} required />
                <button type="submit">Entrar</button>
              </form>
              <button type="button" className="atualizar" onClick={() => { setModo('recuperar'); setMensagem('') }}>
                Esqueci minha senha
              </button>
            </>
          )}
          {mensagem && <p className="mensagem">{mensagem}</p>}
        </section>
      </main>
    )
  }

  const menu = [
    { id: 'inicio', nome: 'Início', icone: '⌂' },
    { id: 'arbitros', nome: 'Árbitros', icone: '♟' },
    { id: 'jogos', nome: 'Jogos', icone: '⚽' },
    { id: 'escalas', nome: 'Escalas', icone: '☷' },
    { id: 'historico', nome: 'Histórico individual', icone: '◷' },
    { id: 'financeiro', nome: 'Financeiro', icone: 'R$' }
  ]

  return (
    <main className="app">
      <aside className="menu-lateral">
        <div className="marca">
          <h1>FEF7AL</h1>
          <p>Gestão de Arbitragem</p>
        </div>

        <nav>
          {menu.map(item => (
            <button
              key={item.id}
              type="button"
              className={`item-menu ${abaAtiva === item.id ? 'ativo' : ''}`}
              onClick={() => setAbaAtiva(item.id)}
            >
              <span>{item.icone}</span>
              {item.nome}
            </button>
          ))}
        </nav>

        <button className="sair menu-sair" onClick={sair}>Sair do sistema</button>
      </aside>

      <div className="conteudo-app">
        <header className="topo-app">
          <div>
            <h2>{menu.find(item => item.id === abaAtiva)?.nome || 'FEF7AL'}</h2>
            <p>Sistema de Gestão de Arbitragem</p>
          </div>
        </header>

        {mensagem && (
          <section className="painel">
            <p className="mensagem">{mensagem}</p>
          </section>
        )}

        {abaAtiva === 'inicio' && (
          <>
            <section className="painel">
              <h2>Bem-vindo à FEF7AL</h2>
              <p>Escolha uma seção no menu para acessar as funções do sistema.</p>
            </section>

            <div className="resumo-inicio">
              <article className="cartao-resumo">
                <span>Árbitros cadastrados</span>
                <strong>{arbitros.length}</strong>
              </article>
              <article className="cartao-resumo">
                <span>Jogos cadastrados</span>
                <strong>{jogos.length}</strong>
              </article>
              <article className="cartao-resumo">
                <span>Escalas registradas</span>
                <strong>{arbitragem.length}</strong>
              </article>
            </div>
          </>
        )}

        {abaAtiva === 'arbitros' && (
          <>
            <section className="painel">
              <h2>Cadastro de árbitros</h2>
              <form onSubmit={cadastrarArbitro}>
                <label>Nome do árbitro</label>
                <input value={nome} onChange={e => setNome(e.target.value)} placeholder="Digite o nome" required />
                <label>Telefone</label>
                <input value={telefone} onChange={e => setTelefone(e.target.value)} placeholder="Digite o telefone" />
                <button type="submit">Cadastrar árbitro</button>
              </form>
            </section>

            <section className="painel">
              <h2>Árbitros cadastrados ({arbitros.length})</h2>
              {arbitros.length === 0 ? <p>Nenhum árbitro cadastrado.</p> : arbitros.map(arbitro => (
                <article className="arbitro" key={arbitro.id}>
                  <strong>{arbitro.nome}</strong>
                  <span>{arbitro.telefone || 'Sem telefone'}</span>
                  <small>{arbitro.ativo ? 'Ativo' : 'Inativo'}</small>
                </article>
              ))}
              <button className="atualizar" onClick={carregarArbitros}>Atualizar lista</button>
            </section>
          </>
        )}

        {abaAtiva === 'escalas' && (
          <section className="painel">
            <h2>Escala de arbitragem</h2>
            <form onSubmit={salvarEscala}>
              <label>Selecione o jogo</label>
              <select value={jogoEscala} onChange={e => selecionarJogoParaEscala(e.target.value)} required>
                <option value="">Escolha um jogo</option>
                {jogos.map(jogo => (
                  <option key={jogo.id} value={jogo.id}>
                    {formatarData(jogo.data_jogo)} - {jogo.horario} - {jogo.equipe_a} x {jogo.equipe_b}
                  </option>
                ))}
              </select>

              <label>Selecione os árbitros e informe o valor de cada um</label>
              {arbitros.filter(a => a.ativo).map(arbitro => {
                const id = String(arbitro.id)
                return (
                  <article className="arbitro" key={id}>
                    <label>
                      <input
                        type="checkbox"
                        checked={arbitrosSelecionados.includes(id)}
                        onChange={() => alternarArbitro(id)}
                        style={{ width: 'auto', marginRight: 8 }}
                      />
                      {arbitro.nome}
                    </label>
                    {arbitrosSelecionados.includes(id) && (
                      <>
                        <label>Valor recebido (R$)</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          value={valoresEscala[id] ?? ''}
                          onChange={e => setValoresEscala(atual => ({ ...atual, [id]: e.target.value }))}
                          placeholder="Ex.: 70,00"
                          required
                        />
                      </>
                    )}
                  </article>
                )
              })}

              <label>Observações da escala</label>
              <input
                value={observacoesEscala}
                onChange={e => setObservacoesEscala(e.target.value)}
                placeholder="Observações (opcional)"
              />

              <button type="submit" disabled={salvandoEscala || !jogoEscala}>
                {salvandoEscala ? 'Salvando escala...' : 'Salvar escala'}
              </button>
            </form>

            {jogoEscala && (
              <>
                <h3>Árbitros já escalados neste jogo</h3>
                {arbitragem.filter(item => String(item.jogo_id) === String(jogoEscala)).length === 0 ? (
                  <p>Nenhum árbitro escalado ainda.</p>
                ) : arbitragem.filter(item => String(item.jogo_id) === String(jogoEscala)).map(item => {
                  const arbitro = arbitros.find(a => String(a.id) === String(item.arbitro_id))
                  return (
                    <article className="arbitro" key={item.id}>
                      <strong>{arbitro?.nome || 'Árbitro não encontrado'}</strong>
                      <span>Recebido: {formatarDinheiro(item.valor_recebido)}</span>
                      <button type="button" className="atualizar" onClick={() => excluirEscala(item)}>
                        Retirar da escala
                      </button>
                    </article>
                  )
                })}
              </>
            )}
          </section>
        )}

        {abaAtiva === 'historico' && (
          <section className="painel">
            <h2>Histórico individual de árbitros</h2>
            <label>Selecione o árbitro</label>
            <select value={arbitroHistorico} onChange={e => setArbitroHistorico(e.target.value)}>
              <option value="">Todos os árbitros</option>
              {arbitros.map(arbitro => (
                <option key={arbitro.id} value={arbitro.id}>{arbitro.nome}</option>
              ))}
            </select>

            <label>Data inicial</label>
            <input type="date" value={dataInicio} onChange={e => setDataInicio(e.target.value)} />

            <label>Data final</label>
            <input type="date" value={dataFim} onChange={e => setDataFim(e.target.value)} />

            <h3>Quantidade de jogos: {escalasDoHistorico.length}</h3>
            <h3>Total recebido: {formatarDinheiro(totalHistorico)}</h3>

            {escalasDoHistorico.length === 0 ? (
              <p>Nenhum registro encontrado para esse filtro.</p>
            ) : escalasDoHistorico.map(item => (
              <article className="arbitro" key={item.id}>
                <strong>{item.arbitro?.nome || 'Árbitro'}</strong>
                <span>Data: {formatarData(item.jogo.data_jogo)} • Horário: {item.jogo.horario || ''}</span>
                <span>{item.jogo.competicao || ''}</span>
                <span>{item.jogo.equipe_a} x {item.jogo.equipe_b}</span>
                <span>Local: {item.jogo.local_jogo || 'Não informado'}</span>
                <strong>Recebido: {formatarDinheiro(item.valor_recebido)}</strong>
                {item.observacoes && <small>Observação: {item.observacoes}</small>}
              </article>
            ))}

            <button type="button" className="atualizar" onClick={carregarArbitragem}>
              Atualizar histórico
            </button>
          </section>
        )}

        {abaAtiva === 'jogos' && (
          <>
            <section className="painel">
              <h2>{jogoEditando ? 'Editar jogo' : 'Cadastro de jogos'}</h2>
              <form onSubmit={salvarJogo}>
                <label>Data do jogo</label>
                <input type="date" value={dataJogo} onChange={e => setDataJogo(e.target.value)} required />
                <label>Horário</label>
                <input type="time" value={horario} onChange={e => setHorario(e.target.value)} required />
                <label>Competição</label>
                <input value={competicao} onChange={e => setCompeticao(e.target.value)} placeholder="Nome da competição" required />
                <label>Equipe A</label>
                <input value={equipeA} onChange={e => setEquipeA(e.target.value)} placeholder="Nome da primeira equipe" required />
                <label>Equipe B</label>
                <input value={equipeB} onChange={e => setEquipeB(e.target.value)} placeholder="Nome da segunda equipe" required />
                <label>Local do jogo</label>
                <input value={localJogo} onChange={e => setLocalJogo(e.target.value)} placeholder="Arena / campo" />
                <label>Observações</label>
                <input value={observacoesJogo} onChange={e => setObservacoesJogo(e.target.value)} placeholder="Observações (opcional)" />
                <button type="submit" disabled={salvandoJogo}>
                  {salvandoJogo ? 'Salvando...' : jogoEditando ? 'Salvar alterações' : 'Cadastrar jogo'}
                </button>
                {jogoEditando && (
                  <button type="button" className="atualizar" onClick={limparFormularioJogo}>
                    Cancelar edição
                  </button>
                )}
              </form>
            </section>

            <section className="painel">
              <h2>Jogos cadastrados ({jogos.length})</h2>
              {jogos.length === 0 ? <p>Nenhum jogo cadastrado.</p> : jogos.map(jogo => (
                <article className="arbitro" key={jogo.id}>
                  <strong>{jogo.equipe_a} x {jogo.equipe_b}</strong>
                  <span>{formatarData(jogo.data_jogo)} • {jogo.horario || ''}</span>
                  <span>{jogo.competicao || ''}</span>
                  <span>{jogo.local_jogo || 'Local não informado'}</span>
                  {jogo.observacoes && <small>{jogo.observacoes}</small>}
                  <button type="button" className="atualizar" onClick={() => prepararEdicaoJogo(jogo)}>Editar</button>
                  <button type="button" onClick={() => excluirJogo(jogo)}>Excluir</button>
                </article>
              ))}
              <button type="button" className="atualizar" onClick={carregarJogos}>Atualizar jogos</button>
            </section>
          </>
        )}

        {abaAtiva === 'financeiro' && (
          <section className="painel">
            <h2>Financeiro</h2>
            <p>Esta seção será usada para os fechamentos quinzenais dos árbitros.</p>
            <p>O cálculo seguirá as regras definidas: percentual de 10%, mensalidade de R$ 5 quando houver trabalho, mínimo de R$ 30 e máximo de R$ 75 por quinzena.</p>
            <p>O módulo financeiro será desenvolvido na próxima etapa.</p>
          </section>
        )}

        <footer>FEF7AL • Sistema de Gestão de Arbitragem</footer>
      </div>
    </main>
  )
}
